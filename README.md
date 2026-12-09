# all-about-pet-spin-wheel

ALLABOUTPET website with the 12.12 Spin & Win built in. Static site: no build step, open `index.html` through any static server.

- `#1212`: customer page. A signed-in member spins once per account; a gift group opens a picker with prize photos, then a popup with a pickup code.
- Back office: tap the paw in the header logo 5 times, sign in (demo: `admin` / `246810`), tab "วงล้อ 12.12": receipt spins at the counter, gift picker, points queue, online pickups, stock per branch, history, Excel / JSON export, JSON import (reads the V6 file too), full-screen customer view.
- Prize photos: `img/prizes/<item id>.jpg` (list in `img/prizes/README.txt`); the emoji shows until a photo exists.
- `v6/index.html`: the approved standalone V6 wheel, kept for reference.

Front-end demo: accounts, spins and stock live in the browser's localStorage on each device; nothing syncs between devices or branches yet.

Run locally: `python3 -m http.server` in this folder, then open http://localhost:8000/#1212

## Supabase (12.12 wheel)
See `supabase/README.md`: run the SQL once in the Supabase SQL Editor, then put the **publishable** key in `js/spinConfig.js`. Empty key = data stays in the browser.
