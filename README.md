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

## Shop filter map (แผนที่ตัวกรอง) and smooth mode (โหมดลื่น)
- Shop → "แผนที่ตัวกรอง": a paper store map that unfolds panel by panel (quicker after the first open):
  - 1 pet faces (dog / cat)
  - 2 budget from a wallet: notes, coins and a black card for unlimited; steps only below the most expensive pack, plus a custom amount (กำหนดเอง)
  - 3 aisle floor plan
  The live count updates as you pick; pills under the bar show and clear each choice.
- Page wipes are full for the first three, then shorter, with a "แตะเพื่อข้าม" hint.
- Menu → "โหมดลื่น" (`js/perf.js`): turns on by itself on machines with ≤4 CPU cores or <4 GB memory, or after a heavy scene drops frames.
  - The map unfolds as one sheet instead of six 3D panels.
  - WebGL and canvases draw at 1x pixels, Lenis smooth scroll is off, and looping decorations stop.
  - The switch is remembered (`aap-lite`).
