# 12.12 SPIN & WIN · Supabase

The website works in two modes. `v5/js/spinConfig.js` chooses which one:

- **`key` is empty (the default):** the data stays in each browser. This is a demo, one device per branch.
- **`key` holds the publishable key:** every page and staff desk shares one database on Supabase.

## Setup (about 5 minutes)

1. Open the project at https://supabase.com/dashboard/project/axyvtwvoyhalgrjgasvp and go to **SQL Editor**, then **New query**.
2. Paste all of `migrations/20261209000000_spin1212.sql`, then click **Run**.
   - It is safe to run again: it only creates objects that are missing.
   - It creates the tables, the functions, the 4 branches and their prizes, the 4 LINE OA QR links (1–4 points), and a first manager PIN, `246810`.
3. Go to **Project Settings → API Keys**. Copy the **Publishable key** (`sb_publishable_…`) and put it in `key` in `v5/js/spinConfig.js`.
4. Change the starting PIN in the SQL Editor:
   ```sql
   select spin_admin_add_staff('ผู้จัดการ', 'manager', null, '<PIN ใหม่ 4-12 หลัก>');
   select spin_admin_add_staff('พนักงานเอกมัย', 'staff', 'ekkamai', '<PIN>');   -- usable at Ekkamai only
   update spin_staff set active = false where label = 'ผู้จัดการ (ตั้งต้น)';
   ```

> **Do not put the secret key (`sb_secret_…`) or the `service_role` key in the website, ever.** `spinConfig.js` is downloaded by every visitor. If a secret key has been pasted anywhere else, such as a chat or a file, rotate it: **Project Settings → API Keys**, then revoke it and create a new one.

## Tables

| Table | Contents | Who can read it |
|---|---|---|
| `spin_settings` | Minimum spend, event date, online spin on/off | everyone (read only) |
| `spin_branches`, `spin_prizes` | Branches, prizes, stock left | everyone (read only, shown items only) |
| `spin_records` | Every spin: receipt or online code, phone, result, status, how many times the QR was opened | staff, through the functions |
| `spin_customers` | Phone, name, first and last time seen | staff, through the functions |
| `spin_point_qr` | LINE OA link for each points value | staff, for one waiting points spin at a time only |
| `spin_staff`, `spin_sessions` | PINs (salted hashes) and 14-hour sessions | nobody from the website |
| `spin_audit` | Who did what and when (login, spin, QR, give, stock edits) | nobody from the website (SQL Editor only) |

Row Level Security is on for every table. The website uses the publishable key and calls only the `spin_*` functions:

- **The pick happens on the server**, using a strong random source, and all 12 slots have equal odds.
- **One online spin per phone number** and **one spin per receipt**, enforced by unique indexes.
- **Stock goes down in a single statement**, so two people cannot both get the last item.
- **LINE QR:**
  - `spin_points_qr` returns a link only for a points record that is still waiting.
  - Every opening increments `qr_views`.
  - After `spin_points_done`, the QR can't be opened again.
  - The customer page never receives a QR link.
- **Wrong PINs:** after 10 in 10 minutes, PIN entry is locked for 10 minutes.

## Known limits

- **Online spins trust the phone number:** customer accounts still live in the browser (`auth.js`), so the database can't confirm that the phone belongs to the visitor. The fix is Supabase Auth with SMS OTP.
- **LINE can't verify a scan:** the QR card is a LINE OA link, so the database can't tell whether the customer actually scanned it. Staff press "สแกนแล้ว" by hand.

## 3D pack photos (Storage)

Run `migrations/20261210000000_pack_photos.sql` in the SQL Editor, after the 12.12 file. It is safe to run again. It creates:

- **Bucket `pack-photos`:** public read; webp, png or jpg, at most 600 KB each.
- **Table `shop_pack`:** one row per product (shape, weight or cm, photo URL, colour). Anyone can read it, and every device shows the same pack.
- **`pack_ticket(token, product, ext)`:** gives a one-off file name, valid for 10 minutes. Needs a manager PIN session.
- **Storage policy:** an upload is accepted only under a file name that has a live ticket. Nothing can be overwritten or deleted from the browser.
- **`pack_set(token, product, pack, color)`:** checks that the photo really is in the bucket, keeps only the known fields, and logs the change to `spin_audit`.

How it works in the back office: Products → edit → **แพ็กเกจ 3D** → pick the shape and upload a photo → บันทึก. The site asks once for the manager PIN (the same one as the 12.12 desk), then uploads the photo, which the browser has already shrunk to at most 640 px webp, about 10–60 KB.

Limits:

- Old photos stay in the bucket when you replace them. Clean them up in Storage if you need to.
- "คืนค่าเดิม" in the editor does not remove the cloud pack. Choose "ซองวาดเดิม" and save to remove it.
