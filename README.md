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

## Cinematic game homepage (`feature/gaming-cinematics`)

The homepage hero is a game-style title screen over a reel of six AI-generated cinematics (Google Flow, Omni 1.2 Flash).
**Press Start** (or **Enter**, or the **Play** button in the nav) drops you onto an explorable 3D island built with React Three Fiber.

| Control | Desktop | Touch |
| --- | --- | --- |
| Move / sprint | WASD or arrows · Shift | Left joystick |
| Camera | Drag | Drag |
| Enter a location | E (or click its prompt) | Tap the prompt |
| Fast travel | M or click a beacon / minimap dot | Map button |
| Board / land the VTOL | F at the landing pad · L to land | Plane / Land buttons, climb ▲▼ |
| Exit to classic portfolio | Esc | Exit button |

Each location opens a panel with the matching portfolio content (About, AI/ML projects, Full Stack & Web, Open Source, Skills, Contact) and a link to the classic section. All content still comes from `src/data/content.ts`; the classic sections below the hero are unchanged.

- Game code: `src/game/` (`data.ts` locations and clips, `World.tsx` 3D scene, `Game.tsx` HUD and flow, `Cinematic.tsx` video transitions, `LocationPanel.tsx`, `CinematicHero.tsx`).
- Videos: `public/assets/videos/` with `cinematics/*.webm|mp4` (720p, desktop), `mobile/*.mp4` (360p, under 768px wide), `posters/*.jpg`, and `manifest.json` (prompts and metadata).
- Three.js is only downloaded after Press Start; no-WebGL devices get a video-only location tour, and reduced-motion users see a still poster.
