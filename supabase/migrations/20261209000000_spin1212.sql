-- =====================================================================================================
-- ALLABOUTPET · 12.12 SPIN & WIN · Supabase schema (run once in Supabase → SQL Editor → New query → Run)
--
-- Everything the wheel needs lives here: settings, branches, prizes + stock, customers, every spin,
-- the LINE OA point QR links, and staff PINs. Row Level Security is ON for every table. The website only
-- talks to the database through the functions below (security definer), so:
--   * the random pick happens on the server, not in the browser
--   * a phone number can spin online once, a receipt can be used once (unique indexes)
--   * stock is taken off in one statement, so two people can't get the last item
--   * the LINE QR links are never sent to customers; staff get one only for a points spin that is
--     still waiting, and every time it is opened is counted
--   * staff sign in with a PIN (stored as a salted hash); the session token lasts 14 hours
-- The page uses the project's PUBLISHABLE key only. Never put the secret key in website code.
-- Safe to run again: objects are created only when missing, seed rows only when missing.
-- =====================================================================================================

create table if not exists public.spin_settings (
  id int primary key default 1 check (id = 1),
  threshold int not null default 1212 check (threshold >= 0),
  event_date date not null default '2026-12-12',
  web_open boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.spin_branches (
  id text primary key check (id ~ '^[a-z0-9_]{2,32}$'),
  name text not null,
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists public.spin_prizes (
  branch_id text not null references public.spin_branches(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  name text not null,
  emoji text not null default '🎁',
  img text,
  tier text not null check (tier in ('basic','special','grand','duck','scoop')),
  original int not null default 0 check (original >= 0),
  remaining int not null default 0 check (remaining >= 0),
  active boolean not null default true,
  archived boolean not null default false,
  sort int not null default 0,
  primary key (branch_id, id)
);

create table if not exists public.spin_customers (
  phone text primary key check (phone ~ '^0[0-9]{8,9}$'),
  name text,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

create table if not exists public.spin_records (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  src text not null check (src in ('web','desk')),
  branch_id text not null references public.spin_branches(id),
  bill text not null,                       -- receipt number (desk) or pickup code W•••••• (web)
  amount numeric(12,2),                     -- receipt total, null for web
  staff text,                               -- who ran the counter, or 'ออนไลน์ · name'
  phone text,
  name text,
  slot text not null check (slot in ('p1','p2','p3','basic','special','grand','duck','scoop','extras')),
  pts int check (pts between 1 and 4),
  prize_id text,
  prize_name text,
  emoji text,
  st text not null check (st in ('choose','won','pts','pts-ok','done')),
  qr_views int not null default 0,
  qr_at timestamptz,
  ok_at timestamptz, ok_by text,
  given_at timestamptz, given_by text
);
create unique index if not exists spin_records_bill_uq on public.spin_records (src, upper(regexp_replace(bill, '\s+', '', 'g')));
create unique index if not exists spin_records_web_phone_uq on public.spin_records (phone) where src = 'web';
create index if not exists spin_records_at_idx on public.spin_records (at desc);
create index if not exists spin_records_phone_idx on public.spin_records (phone);

-- LINE OA point cards. One link per point value. Only staff functions ever read this table.
create table if not exists public.spin_point_qr (
  pts int primary key check (pts between 1 and 4),
  url text not null check (url ~ '^https://')
);

create table if not exists public.spin_staff (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  role text not null default 'staff' check (role in ('staff','manager')),
  branch_id text references public.spin_branches(id),   -- null = every branch
  salt text not null,
  pin_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.spin_sessions (
  token uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.spin_staff(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 hours'
);

create table if not exists public.spin_login_fails (at timestamptz not null default now());

create table if not exists public.spin_audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  who text,
  action text not null,
  detail text
);

-- ---------- Row Level Security: on everywhere. Only the public prize board is readable directly. ----------
alter table public.spin_settings    enable row level security;
alter table public.spin_branches    enable row level security;
alter table public.spin_prizes      enable row level security;
alter table public.spin_customers   enable row level security;
alter table public.spin_records     enable row level security;
alter table public.spin_point_qr    enable row level security;
alter table public.spin_staff       enable row level security;
alter table public.spin_sessions    enable row level security;
alter table public.spin_login_fails enable row level security;
alter table public.spin_audit       enable row level security;

revoke all on public.spin_customers, public.spin_records, public.spin_point_qr, public.spin_staff,
              public.spin_sessions, public.spin_login_fails, public.spin_audit from anon, authenticated;
revoke all on public.spin_settings, public.spin_branches, public.spin_prizes from anon, authenticated;
grant select on public.spin_settings, public.spin_branches, public.spin_prizes to anon, authenticated;

drop policy if exists spin_settings_read on public.spin_settings;
create policy spin_settings_read on public.spin_settings for select to anon, authenticated using (true);
drop policy if exists spin_branches_read on public.spin_branches;
create policy spin_branches_read on public.spin_branches for select to anon, authenticated using (active);
drop policy if exists spin_prizes_read on public.spin_prizes;
create policy spin_prizes_read on public.spin_prizes for select to anon, authenticated using (active and not archived);

-- =====================================================================================================
-- helpers (not callable from the website)
-- =====================================================================================================

-- fair pick 0..n-1 from the server's strong random source (uuid v4 bytes), with rejection sampling
create or replace function public._spin_pick(n int) returns int
language plpgsql volatile set search_path = public, pg_temp as $$
declare u bytea; v bigint; lim bigint;
begin
  if n < 1 then raise exception 'n must be positive'; end if;
  lim := (4294967296 / n) * n;
  loop
    u := uuid_send(gen_random_uuid());
    v := (get_byte(u, 0)::bigint << 24) | (get_byte(u, 1)::bigint << 16) | (get_byte(u, 2)::bigint << 8) | get_byte(u, 3)::bigint;
    exit when v < lim;
  end loop;
  return (v % n)::int;
end $$;

create or replace function public._spin_tiers(t text) returns text[]
language sql immutable set search_path = public, pg_temp as $$
  select case when t = 'extras' then array['basic','special','grand'] else array[t] end
$$;

create or replace function public._spin_instock(b text, t text) returns boolean
language sql stable set search_path = public, pg_temp as $$
  select exists (select 1 from spin_prizes p where p.branch_id = b and p.active and not p.archived and p.remaining > 0 and p.tier = any (_spin_tiers(t)))
$$;

-- the 12 slots of a branch's wheel: 9 point slots and 3 gift groups; a group with nothing left becomes 1 point
create or replace function public._spin_slots(b text) returns text[]
language plpgsql stable set search_path = public, pg_temp as $$
declare bonus text[]; out text[] := '{}'; t text;
begin
  if b = 'ekkamai' then bonus := array['basic','special','grand'];
  else bonus := array['duck','scoop', case when _spin_instock(b, 'extras') then 'extras' else 'p3' end];
  end if;
  foreach t in array array['p1','p2','p1','p2','p1','p3','p1','p2','p3'] || bonus loop
    out := out || case when t like 'p_' or _spin_instock(b, t) then t else 'p1' end;
  end loop;
  return out;
end $$;

create or replace function public._spin_code() returns text
language plpgsql volatile set search_path = public, pg_temp as $$
declare a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text; u bytea; i int;
begin
  loop
    u := uuid_send(gen_random_uuid()); c := 'W';
    for i in 0..5 loop c := c || substr(a, (get_byte(u, i) % 32) + 1, 1); end loop;
    exit when not exists (select 1 from spin_records where src = 'web' and bill = c);
  end loop;
  return c;
end $$;

create or replace function public._spin_phone(p text) returns text
language sql immutable set search_path = public, pg_temp as $$
  select nullif(regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g'), '')
$$;

create or replace function public._spin_json(r public.spin_records) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', r.id, 'at', (extract(epoch from r.at) * 1000)::bigint, 'src', r.src, 'real', true, 'b', r.branch_id,
    'bill', r.bill, 'amount', r.amount, 'staff', r.staff, 'acct', r.phone, 'name', r.name, 'slot', r.slot,
    'pts', r.pts, 'item', r.prize_id, 'itemName', r.prize_name, 'emoji', r.emoji, 'st', r.st, 'qrViews', r.qr_views,
    'okAt', (extract(epoch from r.ok_at) * 1000)::bigint, 'okBy', r.ok_by,
    'givenAt', (extract(epoch from r.given_at) * 1000)::bigint, 'givenBy', r.given_by))
$$;

-- prize board in the shape the website uses: { threshold, date, webOpen, branches: { id: { name, items: [...] } } }
create or replace function public._spin_board(with_hidden boolean) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'v', 1, 'threshold', s.threshold, 'date', to_char(s.event_date, 'YYYY-MM-DD'), 'webOpen', s.web_open,
    'branches', coalesce((select jsonb_object_agg(b.id, jsonb_build_object('name', b.name, 'items', coalesce((
        select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', p.id, 'name', p.name, 'emoji', p.emoji, 'img', p.img, 'tier', p.tier,
          'original', p.original, 'remaining', p.remaining, 'active', case when p.active then null else false end,
          'archived', case when p.archived then true else null end)) order by p.sort, p.id)
        from spin_prizes p where p.branch_id = b.id and (with_hidden or (p.active and not p.archived))), '[]'::jsonb)) order by b.sort)
      from spin_branches b where b.active), '{}'::jsonb))
  from spin_settings s where s.id = 1
$$;

create or replace function public._spin_hash(salt text, pin text) returns text
language sql immutable set search_path = public, pg_temp as $$
  select encode(sha256(convert_to(salt || ':' || pin, 'UTF8')), 'hex')
$$;

-- who is calling: a valid, unexpired staff session, or an error
create or replace function public._spin_staff(p_token uuid) returns public.spin_staff
language plpgsql stable set search_path = public, pg_temp as $$
declare s spin_staff;
begin
  select st.* into s from spin_sessions se join spin_staff st on st.id = se.staff_id
   where se.token = p_token and se.expires_at > now() and st.active;
  if not found then raise exception 'เซสชันพนักงานหมดอายุ กรุณาใส่ PIN ใหม่' using errcode = '28000'; end if;
  return s;
end $$;

create or replace function public._spin_can_branch(s public.spin_staff, b text) returns void
language plpgsql stable set search_path = public, pg_temp as $$
begin
  if s.branch_id is not null and s.branch_id <> b then raise exception 'PIN นี้ใช้ได้เฉพาะสาขาของตัวเอง'; end if;
end $$;

create or replace function public._spin_manager(s public.spin_staff) returns void
language plpgsql stable set search_path = public, pg_temp as $$
begin
  if s.role <> 'manager' then raise exception 'ต้องใช้ PIN ผู้จัดการ'; end if;
end $$;

create or replace function public._spin_customer(p_phone text, p_name text) returns void
language plpgsql volatile set search_path = public, pg_temp as $$
begin
  if p_phone is null then return; end if;
  insert into spin_customers (phone, name) values (p_phone, nullif(trim(p_name), ''))
  on conflict (phone) do update set last_seen = now(), name = coalesce(nullif(trim(excluded.name), ''), spin_customers.name);
end $$;

-- =====================================================================================================
-- website: customers (anon)
-- =====================================================================================================

create or replace function public.spin_public() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$ select _spin_board(false) $$;

create or replace function public.spin_web_mine(p_phone text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select _spin_json(r) from spin_records r where r.src = 'web' and r.phone = _spin_phone(p_phone)
$$;

create or replace function public.spin_web_spin(p_phone text, p_name text, p_branch text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare ph text := _spin_phone(p_phone); sl text[]; i int; t text; r spin_records;
begin
  if not (select web_open from spin_settings where id = 1) then raise exception 'ปิดรับการหมุนออนไลน์แล้ว'; end if;
  if ph is null or ph !~ '^0[0-9]{8,9}$' then raise exception 'เบอร์มือถือไม่ถูกต้อง'; end if;
  if not exists (select 1 from spin_branches where id = p_branch and active) then raise exception 'ไม่พบสาขานี้'; end if;
  perform pg_advisory_xact_lock(hashtext('spin-web:' || ph));
  if exists (select 1 from spin_records where src = 'web' and phone = ph) then raise exception 'บัญชีนี้ใช้สิทธิ์หมุนแล้ว'; end if;
  perform _spin_customer(ph, p_name);
  sl := _spin_slots(p_branch); i := _spin_pick(array_length(sl, 1)); t := sl[i + 1];
  insert into spin_records (src, branch_id, bill, staff, phone, name, slot, pts, st)
  values ('web', p_branch, _spin_code(), 'ออนไลน์ · ' || coalesce(nullif(trim(p_name), ''), ph), ph, nullif(trim(p_name), ''), t,
          case when t like 'p_' then substr(t, 2)::int end, case when t like 'p_' then 'pts' else 'choose' end)
  returning * into r;
  return jsonb_build_object('record', _spin_json(r), 'slots', to_jsonb(sl), 'index', i);
end $$;

-- pick one gift from the group the spin hit. If the group ran out meanwhile, the spin becomes 1 point.
create or replace function public._spin_choose(r public.spin_records, p_item text, st_after text) returns public.spin_records
language plpgsql volatile set search_path = public, pg_temp as $$
declare p spin_prizes;
begin
  if r.st <> 'choose' then raise exception 'สิทธิ์นี้เลือกของไปแล้ว'; end if;
  if not _spin_instock(r.branch_id, r.slot) then
    update spin_records set slot = 'p1', pts = 1, st = 'pts' where id = r.id returning * into r;
    return r;
  end if;
  update spin_prizes set remaining = remaining - 1
   where branch_id = r.branch_id and id = p_item and active and not archived and remaining > 0 and tier = any (_spin_tiers(r.slot))
  returning * into p;
  if not found then raise exception 'ของชิ้นนี้เพิ่งหมด เลือกชิ้นอื่นนะ'; end if;
  update spin_records set prize_id = p.id, prize_name = p.name, emoji = p.emoji, st = st_after where id = r.id returning * into r;
  return r;
end $$;

create or replace function public.spin_web_choose(p_phone text, p_code text, p_item text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r spin_records;
begin
  select * into r from spin_records where src = 'web' and phone = _spin_phone(p_phone) and bill = upper(trim(p_code)) for update;
  if not found then raise exception 'ไม่พบสิทธิ์ของบัญชีนี้'; end if;
  return _spin_json(_spin_choose(r, p_item, 'won'));
end $$;

-- =====================================================================================================
-- back office: staff (PIN session)
-- =====================================================================================================

create or replace function public.spin_staff_login(p_pin text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff; t uuid;
begin
  delete from spin_login_fails where at < now() - interval '1 day';
  if (select count(*) from spin_login_fails where at > now() - interval '10 minutes') >= 10 then
    raise exception 'ใส่ PIN ผิดหลายครั้ง รอ 10 นาทีแล้วลองใหม่';
  end if;
  -- a wrong PIN returns an error object instead of raising, so the failed attempt is kept (a raise would roll it back)
  if coalesce(p_pin, '') ~ '^[0-9]{4,12}$' then
    select * into s from spin_staff where active and pin_hash = _spin_hash(salt, p_pin) limit 1;
  end if;
  if s.id is null then insert into spin_login_fails default values; return jsonb_build_object('error', 'PIN ไม่ถูกต้อง'); end if;
  delete from spin_sessions where expires_at < now();
  insert into spin_sessions (staff_id) values (s.id) returning token into t;
  insert into spin_audit (who, action) values (s.label, 'login');
  return jsonb_build_object('token', t, 'name', s.label, 'role', s.role, 'branch', s.branch_id);
end $$;

create or replace function public.spin_staff_logout(p_token uuid) returns void
language sql volatile security definer set search_path = public, pg_temp as $$ delete from spin_sessions where token = p_token $$;

-- everything the desk shows: board (with hidden items), every spin, every customer
create or replace function public.spin_desk_state(p_token uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token);
begin
  return _spin_board(true) || jsonb_build_object(
    'me', jsonb_build_object('name', s.label, 'role', s.role, 'branch', s.branch_id),
    'records', coalesce((select jsonb_agg(_spin_json(r) order by r.at) from spin_records r), '[]'::jsonb),
    'customers', coalesce((select jsonb_agg(jsonb_build_object('phone', c.phone, 'name', c.name,
        'first', (extract(epoch from c.created_at) * 1000)::bigint, 'last', (extract(epoch from c.last_seen) * 1000)::bigint)) from spin_customers c), '[]'::jsonb));
end $$;

create or replace function public.spin_desk_spin(p_token uuid, p_branch text, p_bill text, p_amount numeric, p_staff text, p_phone text, p_name text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token); ph text := _spin_phone(p_phone); v_bill text := upper(regexp_replace(coalesce(p_bill, ''), '\s+', '', 'g'));
        th int; sl text[]; i int; t text; r spin_records;
begin
  perform _spin_can_branch(s, p_branch);
  if not exists (select 1 from spin_branches where id = p_branch and active) then raise exception 'ไม่พบสาขานี้'; end if;
  if v_bill = '' then raise exception 'กรอกเลขที่ใบเสร็จ'; end if;
  if ph is not null and ph !~ '^0[0-9]{8,9}$' then raise exception 'เบอร์ลูกค้าไม่ถูกต้อง'; end if;
  select threshold into th from spin_settings where id = 1;
  if p_amount is null or p_amount < th then raise exception 'ยอดซื้อยังไม่ถึงขั้นต่ำ ฿%', th; end if;
  perform pg_advisory_xact_lock(hashtext('spin-bill:' || v_bill));
  select * into r from spin_records where src = 'desk' and upper(regexp_replace(spin_records.bill, '\s+', '', 'g')) = v_bill;
  if found then raise exception 'ใบเสร็จ % ใช้สิทธิ์แล้วเมื่อ %', v_bill, to_char(r.at at time zone 'Asia/Bangkok', 'DD/MM HH24:MI'); end if;
  if exists (select 1 from spin_records where src = 'desk' and branch_id = p_branch and st = 'choose') then
    raise exception 'มีรางวัลรอลูกค้าเลือกอยู่ เลือกให้เสร็จก่อน';
  end if;
  perform _spin_customer(ph, p_name);
  sl := _spin_slots(p_branch); i := _spin_pick(array_length(sl, 1)); t := sl[i + 1];
  insert into spin_records (src, branch_id, bill, amount, staff, phone, name, slot, pts, st)
  values ('desk', p_branch, v_bill, p_amount, coalesce(nullif(trim(p_staff), ''), s.label), ph, nullif(trim(p_name), ''), t,
          case when t like 'p_' then substr(t, 2)::int end, case when t like 'p_' then 'pts' else 'choose' end)
  returning * into r;
  insert into spin_audit (who, action, detail) values (s.label, 'spin', v_bill || ' → ' || t);
  return jsonb_build_object('record', _spin_json(r), 'slots', to_jsonb(sl), 'index', i);
end $$;

create or replace function public.spin_desk_choose(p_token uuid, p_id uuid, p_item text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token); r spin_records;
begin
  select * into r from spin_records where id = p_id and src = 'desk' for update;
  if not found then raise exception 'ไม่พบรายการนี้'; end if;
  perform _spin_can_branch(s, r.branch_id);
  r := _spin_choose(r, p_item, 'done');
  update spin_records set given_at = now(), given_by = s.label where id = r.id and st = 'done' returning * into r;
  if r.id is null then select * into r from spin_records where id = p_id; end if;
  insert into spin_audit (who, action, detail) values (s.label, 'choose', r.bill || ' → ' || coalesce(r.prize_name, r.slot));
  return _spin_json(r);
end $$;

-- the LINE QR for a points spin that is still waiting. Counted every time it is opened.
create or replace function public.spin_points_qr(p_token uuid, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token); r spin_records; u text;
begin
  select * into r from spin_records where id = p_id for update;
  if not found then raise exception 'ไม่พบรายการนี้'; end if;
  if r.st <> 'pts' or r.pts is null then raise exception 'รายการนี้ให้แต้มไปแล้ว หรือไม่ใช่รางวัลแต้ม'; end if;
  select url into u from spin_point_qr where pts = r.pts;
  if u is null then raise exception 'ยังไม่ได้ตั้งค่า QR สำหรับ % แต้ม', r.pts; end if;
  update spin_records set qr_views = qr_views + 1, qr_at = now() where id = r.id returning * into r;
  insert into spin_audit (who, action, detail) values (s.label, 'qr', r.bill || ' +' || r.pts || ' (ครั้งที่ ' || r.qr_views || ')');
  return jsonb_build_object('url', u, 'pts', r.pts, 'views', r.qr_views, 'record', _spin_json(r));
end $$;

create or replace function public.spin_points_done(p_token uuid, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token); r spin_records;
begin
  update spin_records set st = 'pts-ok', ok_at = now(), ok_by = s.label where id = p_id and st = 'pts' returning * into r;
  if not found then raise exception 'รายการนี้ให้แต้มไปแล้ว'; end if;
  insert into spin_audit (who, action, detail) values (s.label, 'points', r.bill || ' +' || r.pts);
  return _spin_json(r);
end $$;

create or replace function public.spin_give(p_token uuid, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token); r spin_records;
begin
  select * into r from spin_records where id = p_id and st = 'won' for update;
  if not found then raise exception 'รายการนี้มอบของไปแล้ว'; end if;
  perform _spin_can_branch(s, r.branch_id);
  update spin_records set st = 'done', given_at = now(), given_by = s.label where id = p_id returning * into r;
  insert into spin_audit (who, action, detail) values (s.label, 'give', r.bill || ' → ' || r.prize_name);
  return _spin_json(r);
end $$;

-- managers: stock, prizes, settings
create or replace function public.spin_set_stock(p_token uuid, p_branch text, p_changes jsonb) returns int
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token); c jsonb; n int := 0; k int;
begin
  perform _spin_manager(s); perform _spin_can_branch(s, p_branch);
  for c in select * from jsonb_array_elements(coalesce(p_changes, '[]'::jsonb)) loop
    update spin_prizes set remaining = greatest(0, (c->>'remaining')::int), original = greatest(original, (c->>'remaining')::int)
     where branch_id = p_branch and id = c->>'id';
    get diagnostics k = row_count; n := n + k;
  end loop;
  insert into spin_audit (who, action, detail) values (s.label, 'stock', p_branch || ' ' || n);
  return n;
end $$;

create or replace function public.spin_hide_prize(p_token uuid, p_branch text, p_id text) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token);
begin
  perform _spin_manager(s); perform _spin_can_branch(s, p_branch);
  update spin_prizes set archived = true where branch_id = p_branch and id = p_id;
  insert into spin_audit (who, action, detail) values (s.label, 'hide', p_branch || '/' || p_id);
end $$;

create or replace function public.spin_add_prize(p_token uuid, p_branch text, p_name text, p_emoji text, p_tier text, p_qty int) returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token); nid text := 'x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
begin
  perform _spin_manager(s); perform _spin_can_branch(s, p_branch);
  if coalesce(trim(p_name), '') = '' then raise exception 'ใส่ชื่อของรางวัลก่อน'; end if;
  if coalesce(p_qty, 0) < 1 then raise exception 'จำนวนต้องมากกว่า 0'; end if;
  insert into spin_prizes (branch_id, id, name, emoji, tier, original, remaining, sort)
  values (p_branch, nid, left(trim(p_name), 80), coalesce(nullif(trim(p_emoji), ''), '🎁'), p_tier, p_qty, p_qty,
          coalesce((select max(sort) + 1 from spin_prizes where branch_id = p_branch), 0));
  insert into spin_audit (who, action, detail) values (s.label, 'add', p_branch || ' ' || p_name || ' ×' || p_qty);
  return nid;
end $$;

create or replace function public.spin_set_settings(p_token uuid, p_threshold int, p_date date, p_web_open boolean) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s spin_staff := _spin_staff(p_token);
begin
  perform _spin_manager(s);
  if p_threshold is null or p_threshold < 0 then raise exception 'ยอดขั้นต่ำไม่ถูกต้อง'; end if;
  update spin_settings set threshold = p_threshold, event_date = coalesce(p_date, event_date), web_open = coalesce(p_web_open, web_open), updated_at = now() where id = 1;
  insert into spin_audit (who, action, detail) values (s.label, 'settings', p_threshold || ' ' || p_date);
end $$;

-- run from the SQL editor only (not callable from the website):
--   select spin_admin_add_staff('พนักงานเอกมัย', 'staff', 'ekkamai', '135790');
--   select spin_admin_add_staff('ผู้จัดการ', 'manager', null, '864213');
create or replace function public.spin_admin_add_staff(p_label text, p_role text, p_branch text, p_pin text) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare sa text := replace(gen_random_uuid()::text, '-', ''); nid uuid;
begin
  if coalesce(p_pin, '') !~ '^[0-9]{4,12}$' then raise exception 'PIN ต้องเป็นตัวเลข 4-12 หลัก'; end if;
  if exists (select 1 from spin_staff where active and pin_hash = _spin_hash(salt, p_pin)) then raise exception 'PIN นี้มีคนใช้แล้ว'; end if;
  insert into spin_staff (label, role, branch_id, salt, pin_hash) values (p_label, p_role, p_branch, sa, _spin_hash(sa, p_pin)) returning id into nid;
  return nid;
end $$;

-- ---------- who may call what ----------
do $$
declare f text;
begin
  foreach f in array array[
    '_spin_pick(int)', '_spin_tiers(text)', '_spin_instock(text,text)', '_spin_slots(text)', '_spin_code()', '_spin_phone(text)',
    '_spin_json(public.spin_records)', '_spin_board(boolean)', '_spin_hash(text,text)', '_spin_staff(uuid)',
    '_spin_can_branch(public.spin_staff,text)', '_spin_manager(public.spin_staff)', '_spin_customer(text,text)',
    '_spin_choose(public.spin_records,text,text)', 'spin_admin_add_staff(text,text,text,text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'spin_public()', 'spin_web_mine(text)', 'spin_web_spin(text,text,text)', 'spin_web_choose(text,text,text)',
    'spin_staff_login(text)', 'spin_staff_logout(uuid)', 'spin_desk_state(uuid)',
    'spin_desk_spin(uuid,text,text,numeric,text,text,text)', 'spin_desk_choose(uuid,uuid,text)',
    'spin_points_qr(uuid,uuid)', 'spin_points_done(uuid,uuid)', 'spin_give(uuid,uuid)',
    'spin_set_stock(uuid,text,jsonb)', 'spin_hide_prize(uuid,text,text)', 'spin_add_prize(uuid,text,text,text,text,int)',
    'spin_set_settings(uuid,int,date,boolean)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- =====================================================================================================
-- seed (only rows that are missing)
-- =====================================================================================================
insert into public.spin_settings (id) values (1) on conflict do nothing;

insert into public.spin_branches (id, name, sort) values
  ('ekkamai', 'เอกมัย', 1), ('chula', 'จุฬา', 2), ('ramintra', 'รามอินทรา กม.9', 3), ('fashion', 'แฟชั่นไอส์แลนด์', 4)
on conflict do nothing;

insert into public.spin_prizes (branch_id, id, name, original, remaining, tier, emoji, sort) values
  ('ekkamai', 'garfield_tray', 'ถาด Garfield × Nekko', 3, 1, 'special', '🎁', 1),
  ('ekkamai', 'garfield_cup', 'แก้ว Garfield × Nekko', 3, 1, 'special', '🥤', 2),
  ('ekkamai', 'toro_bag', 'กระเป๋าผ้า TORO', 4, 2, 'special', '👜', 3),
  ('ekkamai', 'nekko_neck', 'หมอนรองคอ Nekko', 3, 1, 'special', '💗', 4),
  ('ekkamai', 'garfield_orange', 'ของพรีเมียมผ้าสีส้ม Garfield', 12, 3, 'basic', '🧡', 5),
  ('ekkamai', 'rc_bucket', 'ถัง Royal Canin', 2, 1, 'grand', '🏆', 6),
  ('ekkamai', 'felix_blue', 'ของพรีเมียมผ้า Felix สีน้ำเงิน', 7, 2, 'basic', '💙', 7),
  ('ekkamai', 'felix_pillow', 'หมอนแมว Felix', 3, 1, 'special', '🐱', 8),
  ('ekkamai', 'purina_pinkbag', 'กระเป๋าชมพู Purina ONE', 36, 10, 'basic', '🛍️', 9),
  ('ekkamai', 'proplan_bucket', 'ถัง Pro Plan', 15, 4, 'grand', '🏆', 10),
  ('ekkamai', 'friskies_cushion', 'เบาะ/หมอน Friskies', 5, 2, 'special', '🛏️', 11),
  ('ekkamai', 'purina_bed', 'เบาะนอน Purina ONE', 5, 2, 'grand', '🛏️', 12),
  ('chula', 'duck', 'เป็ดยาง', 15, 15, 'duck', '🦆', 1), ('chula', 'scoop', 'ที่ตักอาหาร', 15, 15, 'scoop', '🥄', 2),
  ('ramintra', 'duck', 'เป็ดยาง', 10, 10, 'duck', '🦆', 1), ('ramintra', 'scoop', 'ที่ตักอาหาร', 10, 10, 'scoop', '🥄', 2),
  ('fashion', 'duck', 'เป็ดยาง', 15, 15, 'duck', '🦆', 1), ('fashion', 'scoop', 'ที่ตักอาหาร', 15, 15, 'scoop', '🥄', 2)
on conflict do nothing;

insert into public.spin_point_qr (pts, url) values
  (1, 'https://liff.line.me/1654883656-XqwKRkd4?aid=514zlsyy&cid=E044A6865F1176AB851F79489F0BD378'),
  (2, 'https://liff.line.me/1654883656-XqwKRkd4?aid=514zlsyy&cid=E044A6865F1176AB39754B4229451332'),
  (3, 'https://liff.line.me/1654883656-XqwKRkd4?aid=514zlsyy&cid=B2FE83FF5038A0099953B20AD2F253CE'),
  (4, 'https://liff.line.me/1654883656-XqwKRkd4?aid=514zlsyy&cid=B2FE83FF5038A0096B82B6B200DE04E9')
on conflict (pts) do update set url = excluded.url;

-- first manager PIN 246810 (same as the demo back office). Change it right after setup:
--   update spin_staff set active = false where label = 'ผู้จัดการ (ตั้งต้น)';
--   select spin_admin_add_staff('ผู้จัดการ', 'manager', null, '<PIN ใหม่>');
do $$ begin
  if not exists (select 1 from public.spin_staff) then
    perform public.spin_admin_add_staff('ผู้จัดการ (ตั้งต้น)', 'manager', null, '246810');
  end if;
end $$;
