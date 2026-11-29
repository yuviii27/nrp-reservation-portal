# Put the NRP portal on norsofficial.com

This guide connects the reservation portal to the existing **norsofficial.com** site. The portal is a
separate Next.js app, so the safest setup is a subdomain such as **`book.norsofficial.com`** or
**`tickets.norsofficial.com`**. Keep the main `.com` site exactly where it is and link the new portal
from its navigation and booking buttons.

## What is included

| Area | Route | Who can use it |
| --- | --- | --- |
| Public booking, PNR, chart | `/`, `/search`, `/pnr`, `/chart` | Everyone |
| Electronic reservation slip | `/ticket/[pnr]` | Everyone with the link or QR |
| Staff sign-in | `/staff/login` | NORS staff |
| Staff operations desk | `/staff` | TTE, booking clerk, admin |
| TTE verification + charges | `/tte` | TTE and admin |
| Admin console | `/admin` | Admin |

Staff roles:

- **ADMIN** — everything: staff accounts, roles, password resets, charges, allocation, approvals.
- **TTE** — look up passengers, mark Checked & Boarded / NTU, issue and settle virtual penalties.
- **CLERK** — search a PNR, confirm a ticket, allocate any free berth, allow or reject staff duty passes.

All fares remain ₹0.00. TTE charges are **virtual roleplay penalties**, not real money.

---

## 1. Choose the public address

Recommended:

```text
https://book.norsofficial.com
```

or

```text
https://tickets.norsofficial.com
```

Why a subdomain instead of `norsofficial.com/book`:

- the portal keeps its own cookies, QR links and PDF downloads;
- the existing site's CMS, DNS and SSL are untouched;
- the staff session cookie cannot collide with the main site;
- if the main site is Wix, Squarespace or WordPress, a subdomain is a five-minute DNS change.

A path such as `norsofficial.com/book` is possible, but it needs a `basePath` rebuild plus a reverse
proxy rewrite. Use a subdomain unless the team specifically wants one domain.

---

## 2. Deploy the Next.js app

### Option A — Render, Railway, Fly.io or a VPS (recommended)

The current build stores reservations in JSON files under `data/`. That needs a **persistent disk**.
Render, Railway, Fly.io and normal VPS hosts provide one; Vercel does not.

Build and start commands:

```bash
npm ci
npm run build
npm start
```

`next start` reads the `PORT` environment variable, so the host can choose the port.

Mount a disk and point the portal at it:

```text
Mount path: /var/data
NRP_DATA_DIR=/var/data
```

The app will create `bookings.json` and `staff.json` inside that directory. Without a disk, every
redeploy starts from a fresh seed.

### Option B — Vercel

Vercel is fine for a preview, but its filesystem is ephemeral. A booking written by one serverless
instance is not guaranteed to be visible to the next request, and redeploys wipe `data/`.

For Vercel production you must move the two stores to a durable database:

- Firestore (the studio already uses Firebase);
- Vercel Postgres / Neon;
- Vercel KV / Upstash Redis;
- Supabase.

Only two files own persistence:

```text
src/lib/store.ts        reservations, occupancy, availability
src/lib/staffStore.ts   staff accounts, charges
```

Keep the exported functions (`loadStore`, `getBooking`, `addBooking`, `mutateBooking`, `loadStaff`,
`addCharge`, etc.) and swap their bodies for database calls. The API routes and UI do not need to
change.

### Option C — existing VPS / cPanel Node app

```bash
git clone <your-repo> /var/www/nrp
cd /var/www/nrp
npm ci
npm run build
NRP_DATA_DIR=/var/lib/nrp-data pm2 start npm --name nrp -- start
pm2 save
```

Then reverse-proxy port 3000 (or the port you set) through Nginx:

```nginx
server {
    listen 443 ssl http2;
    server_name book.norsofficial.com;

    ssl_certificate     /etc/letsencrypt/live/book.norsofficial.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/book.norsofficial.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

`X-Forwarded-Proto` matters: the staff cookie is marked `Secure` when the request arrives over HTTPS.

---

## 3. Point the domain at the host

At the DNS provider for `norsofficial.com` (Cloudflare, GoDaddy, Namecheap, Hostinger, etc.):

| Type | Name | Value | TTL |
| --- | --- | --- | --- |
| CNAME | `book` | the host's target, e.g. `cname.vercel-dns.com` or `your-app.onrender.com` | Auto / 300 |

Then add the custom domain in the hosting dashboard:

- **Vercel:** Project → Settings → Domains → add `book.norsofficial.com`.
- **Render:** Service → Settings → Custom Domains → add it.
- **Railway:** Service → Settings → Networking → Custom Domain.
- **VPS:** point the CNAME at the server, then issue a certificate with Certbot.

Wait for DNS propagation, enable **Force HTTPS**, and confirm both `https://book.norsofficial.com`
and `https://book.norsofficial.com/staff/login` load.

If the DNS provider does not allow CNAME on the root, keep the portal on the `book` subdomain rather
than flattening the apex record.

---

## 4. Set environment variables

Copy `.env.example` to `.env` on the server (or paste the values into the host's dashboard):

```bash
NEXT_PUBLIC_SITE_URL=https://book.norsofficial.com
NRP_DATA_DIR=/var/data
STAFF_SESSION_SECRET=<output of: openssl rand -hex 32>
NRP_STAFF_ADMIN_PASSWORD=<strong admin password>
NRP_STAFF_TTE_PASSWORD=<strong TTE password>
NRP_STAFF_CLERK_PASSWORD=<strong clerk password>
```

| Variable | Why it matters |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The QR code and share link use this exact origin. No trailing slash. |
| `NRP_DATA_DIR` | Persistent disk path. Defaults to `./data`. |
| `STAFF_SESSION_SECRET` | Signs the 8-hour staff cookie. Changing it signs everyone out. |
| `NRP_STAFF_*_PASSWORD` | Seeds the first admin, TTE and clerk accounts. |

The three `NRP_STAFF_*_PASSWORD` values are only used when `data/staff.json` is created for the first
time. If the portal has already booted, either:

1. sign in as admin and use **Reset** on each staff row, or
2. delete `data/staff.json` and restart to reseed from the environment (this also deletes charges).

Demo defaults, if the variables are blank:

| Role | Username | Password |
| --- | --- | --- |
| Admin | `simar` | `nors123@` |
| TTE | `tte1` | `norsstaff12@` |
| Clerk | `clerk1` | `norsstaff12@` |

Change or suspend all three before the public launch.

---

## 5. First-run checklist

1. Open `https://book.norsofficial.com/staff/login`.
2. Sign in as the admin.
3. Change the demo passwords with **Reset**, or create real staff accounts and suspend the demos.
4. Create one TTE and one booking-clerk account for the in-game team.
5. Make a test booking on `/search`, then open `/ticket/<pnr>`.
6. Scan the QR code with a phone and download the PDF.
7. Sign in as the TTE and mark a passenger **Checked & Boarded**.
8. Issue a ₹250 virtual penalty, then mark it paid.
9. Sign in as the clerk, find a waitlisted PNR, pick a free berth and confirm it.
10. Approve one **NORS Staff Duty Pass** and reject another.
11. Confirm the chart at `/chart` shows the new berth and status.
12. Back up `data/bookings.json` and `data/staff.json`.

---

## 6. Link the portal from the main site

Add a **Book Tickets** button in the main navigation, hero and game page. Use a normal link, not an
iframe: the portal needs cookies for staff login and the PDF download works best in its own tab.

Plain HTML:

```html
<a class="nrp-book-button" href="https://book.norsofficial.com/search">
  Book NRP Tickets
</a>
```

WordPress:

- Appearance → Menus → Custom Link → `https://book.norsofficial.com/search` → label **Book Tickets**.
- Or add the HTML above to a Custom HTML block in the hero.

Wix:

- Add a **Button** → Link → Web Address → `https://book.norsofficial.com/search`.
- Add a **Book Tickets** item to the site menu.

Squarespace:

- Pages → Main Navigation → Add Link → `https://book.norsofficial.com/search`.

Suggested link labels:

- `Book NRP Tickets`
- `Reservation Portal`
- `Check PNR`
- `Staff Portal` (footer only, for the team)

You can add campaign tags without breaking the QR origin:

```text
https://book.norsofficial.com/search?utm_source=norsofficial&utm_medium=nav
```

---

## 7. Operations and backups

- **Back up** `data/bookings.json` and `data/staff.json` after every event night. They are plain JSON.
- **Reset the demo register:** stop the app, delete `data/bookings.json`, restart. It reseeds the next
  seven days.
- **Reset staff:** delete `data/staff.json` only if you accept losing the charge register.
- **Single instance:** the JSON store is designed for one Node process. Do not run multiple replicas
  against the same file. Move to Postgres/Firestore before horizontal scaling.
- **Disk:** keep at least 1 GB free; the seeded register is a few megabytes and grows with bookings.
- **Security:** use HTTPS, a long `STAFF_SESSION_SECRET`, strong staff passwords, and suspend staff who
  leave the team. Staff cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` on HTTPS.
- **No payments:** every fare is ₹0.00. TTE penalties are virtual roleplay amounts and never collect
  real money.

---

## 8. Troubleshooting

| Symptom | Fix |
| --- | --- |
| QR opens `localhost` | Set `NEXT_PUBLIC_SITE_URL` to the public HTTPS origin and rebuild. |
| Staff login loops back to `/staff/login` | The site must be HTTPS, or the proxy must send `X-Forwarded-Proto: https`. |
| 502 from the domain | The app is not listening on the host's `PORT`, or the proxy target is wrong. |
| Bookings disappear after deploy | No persistent disk. Set `NRP_DATA_DIR` to a mounted volume. |
| New staff passwords are ignored | `data/staff.json` already exists. Reset through the admin console or delete the file. |
| Admin locked out | Restore a `staff.json` backup, or delete it and reseed from env (charges are lost). |
| PDF does nothing on iPhone | Use Safari's share sheet if the automatic download is blocked; the **Print** button also opens the iOS print-to-PDF sheet. |
| Chart shows old data | The register is shared through `globalThis`; restart the single Node process after manual file edits. |

---

## 9. Launch order

1. Deploy to the host with a persistent disk.
2. Add `book.norsofficial.com` in the host and DNS.
3. Set environment variables and rebuild.
4. Sign in as admin, change the three demo passwords.
5. Create real TTE and clerk passes.
6. Test one booking, one QR scan, one PDF, one TTE check, one charge, one allocation, one duty-pass
   approval.
7. Add the **Book Tickets** button to norsofficial.com.
8. Announce the portal in Discord and the Roblox game page.
