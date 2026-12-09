-- ---------- 3D pack photos: product photos in Supabase Storage, pack settings shared by every device ----------
-- Run AFTER 20261209000000_spin1212.sql (it reuses the staff PIN sessions from that file). Safe to run again.
--
-- How an upload works (no secret key in the browser, no Edge Function):
--   1. back office (manager PIN session) calls pack_ticket(token, product) → gets a one-off random file name, valid 10 min
--   2. the browser uploads the photo to bucket "pack-photos" under exactly that name with the publishable key;
--      the storage policy only lets a file in when its name has a live ticket, and nothing can be overwritten
--   3. pack_set(token, product, pack, color) saves the shape/weight/photo URL; the shop reads table shop_pack
-- Photos are public (anyone can view a product photo), writes need a manager PIN.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pack-photos', 'pack-photos', true, 600000, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.shop_pack (
  product_id text primary key check (product_id ~ '^[a-z0-9-]{1,60}$'),
  pack jsonb not null,
  color text check (color is null or color ~ '^#[0-9a-fA-F]{6}$'),
  updated_by text,
  updated_at timestamptz not null default now()
);
create table if not exists public.shop_pack_tickets (
  name text primary key,
  staff_id uuid references public.spin_staff(id) on delete cascade,
  expires_at timestamptz not null
);
alter table public.shop_pack enable row level security;
alter table public.shop_pack_tickets enable row level security;
revoke all on public.shop_pack, public.shop_pack_tickets from anon, authenticated;
grant select on public.shop_pack to anon, authenticated;
drop policy if exists shop_pack_read on public.shop_pack;
create policy shop_pack_read on public.shop_pack for select to anon, authenticated using (true);

-- used by the storage policies: is there a live ticket for this file name?
create or replace function public._pack_ticket_ok(p_name text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.shop_pack_tickets where name = p_name and expires_at > now());
$$;
revoke all on function public._pack_ticket_ok(text) from public;
grant execute on function public._pack_ticket_ok(text) to anon, authenticated;

-- insert = upload. select is needed too, because the upload reads back the row it wrote (INSERT … RETURNING).
-- No update/delete policy: an uploaded photo can't be replaced or removed from the browser.
drop policy if exists pack_photos_insert on storage.objects;
create policy pack_photos_insert on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'pack-photos' and public._pack_ticket_ok(name));
drop policy if exists pack_photos_select on storage.objects;
create policy pack_photos_select on storage.objects for select to anon, authenticated
  using (bucket_id = 'pack-photos' and public._pack_ticket_ok(name));

-- 1. a one-off file name for one photo (manager PIN)
create or replace function public.pack_ticket(p_token uuid, p_product text, p_ext text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token); n text;
begin
  perform _spin_manager(s);
  if coalesce(p_product, '') !~ '^[a-z0-9-]{1,60}$' then raise exception 'รหัสสินค้าไม่ถูกต้อง'; end if;
  if coalesce(p_ext, '') not in ('webp', 'png', 'jpg') then raise exception 'รองรับรูป webp png jpg เท่านั้น'; end if;
  if (select count(*) from shop_pack_tickets where staff_id = s.id and expires_at > now()) >= 30 then
    raise exception 'ขออัปโหลดรูปถี่เกินไป รอสักครู่แล้วลองใหม่'; end if;
  delete from shop_pack_tickets where expires_at < now() - interval '1 day';
  n := p_product || '/' || replace(gen_random_uuid()::text, '-', '') || '.' || p_ext;
  insert into shop_pack_tickets (name, staff_id, expires_at) values (n, s.id, now() + interval '10 minutes');
  return jsonb_build_object('name', n);
end $$;

-- 2. save (or with p_pack null, remove) a product's pack settings (manager PIN)
create or replace function public.pack_set(p_token uuid, p_product text, p_pack jsonb, p_color text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token); ph text; obj text; clean jsonb;
begin
  perform _spin_manager(s);
  if coalesce(p_product, '') !~ '^[a-z0-9-]{1,60}$' then raise exception 'รหัสสินค้าไม่ถูกต้อง'; end if;
  if p_pack is null or jsonb_typeof(p_pack) = 'null' then
    delete from shop_pack where product_id = p_product;
    insert into spin_audit (who, action, detail) values (s.label, 'pack-remove', p_product);
    return jsonb_build_object('removed', p_product);
  end if;
  if jsonb_typeof(p_pack) <> 'object' or coalesce(p_pack->>'shape', '') not in ('pouch', 'litter', 'can', 'stick', 'tissue') then
    raise exception 'ทรงแพ็กเกจไม่ถูกต้อง'; end if;
  if p_color is not null and p_color !~ '^#[0-9a-fA-F]{6}$' then raise exception 'สีไม่ถูกต้อง'; end if;
  ph := p_pack->>'photo';
  if ph is not null then
    obj := substring(ph from '/storage/v1/object/public/pack-photos/([a-z0-9-]+/[0-9a-f]{32}\.(?:webp|png|jpg))$');
    if obj is null or split_part(obj, '/', 1) <> p_product then raise exception 'ลิงก์รูปไม่ใช่รูปจากคลังรูปสินค้า'; end if;
    if not exists (select 1 from storage.objects where bucket_id = 'pack-photos' and name = obj) then raise exception 'ยังไม่พบรูปในคลัง ลองอัปโหลดใหม่'; end if;
  end if;
  -- keep only the known fields, as plain numbers / text
  clean := jsonb_strip_nulls(jsonb_build_object(
    'shape', p_pack->>'shape', 'photo', ph,
    'grams', case when (p_pack->>'grams') ~ '^\d{1,6}$' then (p_pack->>'grams')::int end,
    'count', case when (p_pack->>'count') ~ '^[1-8]$' then (p_pack->>'count')::int end,
    'sheets', case when (p_pack->>'sheets') ~ '^\d{1,5}$' then (p_pack->>'sheets')::int end,
    'cm', case when jsonb_typeof(p_pack->'cm') = 'object' then nullif(jsonb_strip_nulls(jsonb_build_object(
      'w', case when (p_pack->'cm'->>'w') ~ '^\d{1,3}(\.\d{1,2})?$' then (p_pack->'cm'->>'w')::numeric end,
      'h', case when (p_pack->'cm'->>'h') ~ '^\d{1,3}(\.\d{1,2})?$' then (p_pack->'cm'->>'h')::numeric end,
      'd', case when (p_pack->'cm'->>'d') ~ '^\d{1,3}(\.\d{1,2})?$' then (p_pack->'cm'->>'d')::numeric end)), '{}'::jsonb) end));
  insert into shop_pack (product_id, pack, color, updated_by, updated_at) values (p_product, clean, p_color, s.label, now())
  on conflict (product_id) do update set pack = excluded.pack, color = excluded.color, updated_by = excluded.updated_by, updated_at = now();
  insert into spin_audit (who, action, detail) values (s.label, 'pack-set', p_product || ' ' || (clean->>'shape'));
  return jsonb_build_object('product', p_product, 'pack', clean, 'color', p_color);
end $$;

revoke all on function public.pack_ticket(uuid, text, text) from public;
revoke all on function public.pack_set(uuid, text, jsonb, text) from public;
grant execute on function public.pack_ticket(uuid, text, text) to anon, authenticated;
grant execute on function public.pack_set(uuid, text, jsonb, text) to anon, authenticated;
