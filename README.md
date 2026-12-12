# Timberline Plow

A 3D isometric snow-plowing game set across a 380m Swiss alpine valley, built with React, TypeScript, Three.js, Tailwind CSS, and procedural Web Audio.

## Highlights
- **380m Three-Ring Valley**: Dense downtown chalets, **Alpine Winter Market**, **Central Alpine Park & Skating Pond**, **Grand Alpine Theater**, **Alpine Heritage Clocktower**, and dense outer destructible pine forests.
- **Lively Village & Uprising Risk**: 79 animated villagers, skaters, and huskies gathering at central landmarks — use your brass airhorn (`H`) to part crowds, or risk triggering a village uprising if you hit a townsfolk.
- **Instant Live Snow Coins + Drift Bonus**: Earn Snow Coins live on every road cell, snowdrift, golden star, felled pine, and village favor, plus extra Drift Combo Bonus payouts on bank.
- **10 Upgrades × 10 Levels**: Progressive rig hardware upgrades from Level 1 to Level 10 plus 6 enamel liveries.

## Controls
- `W A S D` / `Arrow Keys` — Drive & steer
- `Space` — Handbrake drift & release Mini-Turbo
- `Shift` — Cryo Nitro boost
- `H` — Alpine Brass Airhorn (part crowds / repel mobs)
- `B` — Open Timberline Garage Shop
- `Esc` / `P` — Pause · `M` — Mute audio

## Local Development
```bash
npm install
npm run dev
```

## Deploy to a New GitHub Repository (GitHub Pages + Actions)
This project includes `.github/workflows/deploy.yml` and relative Vite asset paths (`base: './'`).

```bash
git init -b main
git add .
git commit -m "Initial commit: Timberline Plow"
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_NEW_REPO>.git
git push -u origin main
```

Then open **Settings → Pages** in your new GitHub repository and set **Source** to **GitHub Actions**. Every push to `main` automatically runs typecheck + build and publishes your live game.
