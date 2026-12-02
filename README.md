# Northern Railways of Punjab (NRP) — Reservation & e-Ticketing Portal

Virtual railway reservation portal for **Northern Studios (NORS)** and the Roblox game
**Northern Railways of Punjab (NRP)**. Built with Next.js App Router, React 19, Tailwind CSS v4,
Lucide icons, `qrcode.react` and `html2canvas-pro` + `jspdf`.

> 100% Free & Virtual Booking Portal for Northern Railways of Punjab (Roblox). All Fares ₹0.00.
> Independent Roblox project by Northern Studios (NORS)—not affiliated with IRCTC or Indian Railways.

## Run

```bash
npm install
npm run dev            # http://localhost:3000
npm run build && npm start
```

The public work-host port is **12000**:

```bash
npx next start -p 12000
```

## Configuration

Everything the NORS team needs is in **`src/config/norsConfig.ts`**:

- `BRAND.LOGO_URL` — swap the crest for an uploaded logo (empty = built-in SVG crest).
- `BRAND.HERO_BANNER_URL` — swap the generated wheat-field hero for a photo.
- `BRAND.DISCORD_INVITE_URL`, `BRAND.ROBLOX_GAME_URL`, `BRAND.officialSite`.
- `STATIONS` — add or edit Punjab division halts.
- `TRAINS` — rolling stock, schedules, running days, coach composition and classes.
- `CLASSES`, `QUOTAS`, `MEALS`, `BERTH_PREFERENCES`, fare labels.

Theme colours live in the `@theme` block of `src/app/globals.css`.

## Features

| Area | What it does |
| --- | --- |
| Search | From/to/date/class/quota, swap, quick routes, live availability tiles |
| Train cards | Loco badge, running days, times, duration, engine-to-tail rake diagram |
| Seat map | 72-berth 3AC/3E/SL, 52-berth 2AC, 24-berth 1AC coupes, 78-seat CC, 56-seat EC/EA, 108-seat 2S |
| Booking | Flexible boarding station, up to 6 passengers, berth preferences, meals, auto-upgrade, VIKALP, lower-only, same-coach, staff duty pass |
| Inventory | CNF / RAC / GNWL with seat-level locking, instant cancellation and RAC promotion |
| ERS | IRCTC-style electronic reservation slip, QR code, mobile view, A4 PDF download |
| PNR | Lookup, recent PNRs (localStorage), PDF re-download, cancel |
| Chart | Berth-by-berth first/second chart with occupancy filters and username search |
| Tracking | Public `/track` page with live schedule status, stop timeline, platform/ETA and full timetable |
| TTE | Verify by PNR or Roblox username, mark Checked & Boarded / NTU |
| Staff | Login, role-based staff console, TTE charges, duty-pass approvals |
| Allocation | Booking clerk can confirm a ticket and lock any free berth |
| Admin | Create staff passes, change roles, reset passwords, suspend access |
| Train manager | Admin editor for train names, running days, locomotive/rake details and stop timings |

## Data & persistence

- `src/lib/store.ts` keeps the reservation register in `data/bookings.json`.
- `src/lib/staffStore.ts` keeps staff accounts and virtual charges in `data/staff.json`.
- `src/lib/trainStore.ts` keeps admin train name/timing overrides in `data/trains.json`; delete it to restore every default schedule.
- 15–20 berths per coach are pre-seeded for the next 7 days so charts and seat maps look live.
- The caches are shared through `globalThis` and validated by file mtime, so server components and
  route handlers always see the latest write.
- To reset the demo register, delete `data/bookings.json`; it re-seeds on the next request.
- To reset staff, delete `data/staff.json`; it reseeds from `NRP_STAFF_*_PASSWORD` on the next login.
- Set `NRP_DATA_DIR` to a mounted volume on Render/Railway/Fly/VPS. The JSON store is single-instance;
  move to Firestore/Postgres before running multiple replicas.
- Set `NEXT_PUBLIC_SITE_URL` to force an absolute origin inside QR codes (otherwise the request
  host is used).

## Staff & admin portal

| Route | Access | What it does |
| --- | --- | --- |
| `/staff/login` | Public | Staff sign-in with demo pass cards |
| `/staff` | TTE / Clerk / Admin | Role-aware operations desk |
| `/track` | Public | Track a train and view the full NRP timetable |
| `/tte` | TTE / Admin | Verify passengers, mark Checked & Boarded or NTU, issue charges |
| `/admin` | Admin | Staff accounts, roles, password resets, penalty register |
| `/admin/trains` | Admin | Edit train names, running days, loco/rake details and station timings |

Demo accounts (override with env before the first boot):

| Role | Username | Password |
| --- | --- | --- |
| Admin | `simar` | `nors123@` |
| TTE | `tte1` | `norsstaff12@` |
| Clerk | `clerk1` | `norsstaff12@` |

Staff sessions are HMAC-signed, `HttpOnly` cookies valid for 8 hours. Set
`STAFF_SESSION_SECRET` in production and change the three passwords.

## Deploy on norsofficial.com

See **[docs/norsofficial-setup.md](docs/norsofficial-setup.md)** for the full guide: recommended
`book.norsofficial.com` subdomain, DNS records, persistent disk setup, environment variables, staff
passwords, linking the portal from the main `.com` site, QR/PDF checks, backups and troubleshooting.

- **Render / Railway / VPS:** follow [docs/deploy-render.md](docs/deploy-render.md) and mount a disk at
  `/var/data`.
- **Vercel free:** follow [docs/deploy-vercel.md](docs/deploy-vercel.md). Connect a private Vercel Blob
  store and the app stores bookings there; no separate database is needed.
- **Netlify free:** follow [docs/deploy-netlify.md](docs/deploy-netlify.md). Set `NRP_STORAGE=netlify`
  and the app uses Netlify Blobs automatically; no separate database is needed.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/trains/search?from&to&date&class&quota` | Search services and availability |
| GET | `/api/availability?trainNo&class&date&quota&days` | 6-day availability |
| GET | `/api/seatmap?trainNo&class&date` | Coach blueprints + berth occupancy |
| POST | `/api/bookings` | Create a PNR |
| GET | `/api/pnr/:pnr` | Fetch a reservation |
| POST | `/api/pnr/:pnr/cancel` | Cancel and release berths |
| GET | `/api/chart?trainNo&date` | Full reservation chart |
| GET/POST | `/api/tte` | TTE lookup / mark passenger (POST is staff-only) |
| GET | `/api/stats` | Live portal counters |
| POST | `/api/staff/login` | Staff sign-in |
| POST | `/api/staff/logout` | Clear the staff session |
| GET | `/api/staff/me` | Current staff pass |
| GET | `/api/staff/overview` | Bookings, duty-pass and charge counters |
| GET/POST/PATCH | `/api/staff/users` | Admin staff-account management |
| GET/POST/PATCH | `/api/staff/charges` | TTE charge register |
| POST | `/api/staff/allocate` | Clerk confirms a berth |
| POST | `/api/staff/approve` | Clerk allows/rejects a duty pass |

## Layout

```
src/
  app/                 routes + API handlers
  components/          header, search, seat map, booking, ERS, chart, TTE
  config/norsConfig.ts stations, trains, branding, links
  lib/                 rail domain, seat layouts, store, booking service
```
