# Aman Kumar — 3D Portfolio
React + TypeScript + Vite + Tailwind v4 + React Three Fiber + Framer Motion.

## Run locally
    npm install
    npm run dev        # http://localhost:5173

## Before you publish (TODOs)
1. `src/data/content.ts` → add your `email`; add AI Digital Twin, PocketCode, GraphFall and Campus Placement Drive once their repos are public; write proper descriptions for repos that have none on GitHub.
2. Put your resume at `public/resume.pdf`.
3. Contact form: get a free key at https://web3forms.com, copy `.env.example` to `.env`, and set the same variable in Vercel → Settings → Environment Variables.
4. Replace `YOUR-DOMAIN` in `public/robots.txt` and `public/sitemap.xml`.

## Push to GitHub
    git init && git add . && git commit -m "Initial portfolio"
    git branch -M main
    git remote add origin https://github.com/armnkumar321-spec/portfolio.git   # create the empty repo on GitHub first
    git push -u origin main

## Deploy on Vercel
vercel.com → Add New → Project → import `portfolio` → Framework: Vite → Deploy. Every push to `main` will redeploy it.

## Custom domain
Buy a domain (Namecheap, GoDaddy, Cloudflare; e.g. amankumar.dev). In Vercel → Project → Settings → Domains, add it, then add the DNS records Vercel shows you (an A record `76.76.21.21` for the root and a CNAME `cname.vercel-dns.com` for `www`) at your registrar. HTTPS is set up automatically.

## Homepage: drive-around 3D world

`amankr.online/` opens a small 3D world (inspired by [Bruno Simon's portfolio](https://bruno-simon.com)): you drive a toy car,
knock over the big **AMAN KUMAR** letters, and park on glowing pads to open projects, pull requests and profile links.
The original scrolling portfolio lives at **`/classic`** (the "Classic site" button, the map, or the pad near the start).

| Control | Keyboard | Touch |
| --- | --- | --- |
| Drive / steer | W A S D or arrow keys | Left stick |
| Boost | Shift | Boost button |
| Drift | Space | — |
| Open the pad you're on | Enter or E | Tap the prompt |
| Reset the car | R | Reset button |
| Horn | H | Horn button |
| Map / fast travel | M | Map button |
| Zoom | Mouse wheel | — |

Zones: Start (title letters), About, Contact, Projects (one board + pad per project), Skills (a wall of skill cubes to crash),
Playground (bowling + jump ramp), Open Source (merged PRs), Achievements. A few hidden achievements pop up as toasts.

- Code: `src/world/` — `WorldPage.tsx` (start screen + HUD), `hud.tsx` (joystick, minimap, panels) and `engine/`:
  `layout.ts` (where everything sits), `build.ts` (meshes + physics bodies), `car.ts` (raycast-vehicle physics),
  `carVisual.ts`, `textures.ts` (all text is drawn on canvas), `audio.ts` (procedural sounds), `input.ts`, `Engine.ts` (loop, camera, events).
- **Content still comes from `src/data/content.ts`** — add a project there and it gets its own board and pad automatically.
- Physics: [cannon-es](https://github.com/pmndrs/cannon-es). 3D letters use Space Grotesk Bold (SIL Open Font License 1.1),
  converted to `public/world/space-grotesk-bold.typeface.json`.
- Three.js and the physics engine load only on the world page; devices without WebGL get the classic site automatically.
- Debugging: open `/?debug` to get `window.__engine` (`setManual(true)`, `advance(seconds, { throttle, steer, boost })`, `draw()`).

## Classic site (`/classic`)

The scrolling portfolio with the cinematic video-reel hero (six AI-generated clips in `public/assets/videos/`).
**Press Start** / **Drive** take you back to the 3D world.
