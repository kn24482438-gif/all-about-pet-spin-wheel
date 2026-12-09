/* ---------- where the 12.12 wheel keeps its data ----------
   Leave `key` empty and everything stays in this browser (demo / one device per branch).
   Fill in the project's PUBLISHABLE key (Supabase → Project Settings → API Keys → "Publishable key", starts with
   sb_publishable_) after running supabase/migrations/…_spin1212.sql, and every page and desk shares one database.
   NEVER put the secret key (sb_secret_…) or the service_role key here: this file is sent to every visitor. */
export const SUPABASE = {
  url: 'https://axyvtwvoyhalgrjgasvp.supabase.co',
  key: 'sb_publishable_0FT1qMMcjS-iaMZG_JKUSA_V5cZCDZp',
};

/* LINE OA point cards for browser-only mode. With Supabase on, the links come from the spin_point_qr table instead,
   and staff only get one for a points spin that is still waiting. */
export const LOCAL_QR = {
  1: 'https://liff.line.me/1654883656-XqwKRkd4?aid=514zlsyy&cid=E044A6865F1176AB851F79489F0BD378',
  2: 'https://liff.line.me/1654883656-XqwKRkd4?aid=514zlsyy&cid=E044A6865F1176AB39754B4229451332',
  3: 'https://liff.line.me/1654883656-XqwKRkd4?aid=514zlsyy&cid=B2FE83FF5038A0099953B20AD2F253CE',
  4: 'https://liff.line.me/1654883656-XqwKRkd4?aid=514zlsyy&cid=B2FE83FF5038A0096B82B6B200DE04E9',
};
