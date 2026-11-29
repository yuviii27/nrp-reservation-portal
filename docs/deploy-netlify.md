# Deploy NRP on Netlify (free plan, no separate database)

Netlify can host the portal on its free plan. The app uses **Netlify Blobs** for bookings and staff
accounts, so there is no database to create or connect.

## What you need

- The GitHub repository: `https://github.com/yuviii27/nrp-reservation-portal`
- A Netlify account: https://app.netlify.com
- Access to Cloudflare DNS for `norsofficial.com`

## 1. Import the GitHub repository

1. Open https://app.netlify.com/start
2. Click **Import from Git**
3. Choose **GitHub**
4. Select `yuviii27/nrp-reservation-portal`
5. Netlify reads `netlify.toml` automatically.

Leave the build settings as they are:

```text
Build command: npm run build
Publish directory: .next
```

## 2. Add environment variables

Before the first deploy, open **Site configuration → Environment variables** and add:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://book.norsofficial.com` |
| `NRP_STORAGE` | `netlify` |
| `STAFF_SESSION_SECRET` | a long random string |
| `NRP_STAFF_ADMIN_PASSWORD` | strong admin password |
| `NRP_STAFF_TTE_PASSWORD` | strong TTE password |
| `NRP_STAFF_CLERK_PASSWORD` | strong clerk password |

Generate the session secret with:

```bash
openssl rand -hex 32
```

Do **not** set `NRP_DATA_DIR` on Netlify. `NRP_STORAGE=netlify` makes the app use Netlify Blobs.

## 3. Deploy

Click **Deploy site**.

Netlify builds the Next.js app and gives you a URL like:

```text
https://your-site-name.netlify.app
```

Test:

```text
https://your-site-name.netlify.app/
https://your-site-name.netlify.app/staff/login
```

The first request seeds demo bookings and the three staff accounts into Netlify Blobs.

## 4. Add book.norsofficial.com

1. Open the Netlify site.
2. Go to **Domain management → Add a domain**.
3. Enter `book.norsofficial.com`.
4. Netlify shows a CNAME target such as `your-site-name.netlify.app`.

In Cloudflare:

1. Open **DNS → Records** for `norsofficial.com`.
2. Click **Add record**.
3. Set:

| Field | Value |
| --- | --- |
| Type | `CNAME` |
| Name | `book` |
| Target | the Netlify target |
| Proxy status | **DNS only** (grey cloud) first |
| TTL | Auto |

Wait for Netlify to issue the HTTPS certificate.

Then open:

```text
https://book.norsofficial.com
https://book.norsofficial.com/staff/login
```

After HTTPS works, you can switch Cloudflare to **Proxied** (orange cloud) and keep SSL mode
**Full (strict)**.

## 5. Link it from the official site

Add a normal link:

```html
<a href="https://book.norsofficial.com/search">Book NRP Tickets</a>
```

Useful links:

- Booking: `https://book.norsofficial.com/search`
- PNR: `https://book.norsofficial.com/pnr`
- Chart: `https://book.norsofficial.com/chart`
- Staff: `https://book.norsofficial.com/staff/login`

## 6. First-run checklist

1. Open `https://book.norsofficial.com/staff/login`
2. Sign in as `simar` with the admin password from Netlify.
3. Reset the demo passwords or create real staff accounts.
4. Create one TTE and one clerk account.
5. Make a test booking.
6. Scan the QR code on your phone.
7. Download the PDF.
8. Test a TTE check, a charge, a berth allocation and a duty-pass approval.

## How storage works

On Netlify, the two JSON documents are stored in Netlify Blobs:

```text
nrp-data/bookings.json
nrp-data/staff.json
```

They survive redeploys and are shared by the serverless functions. Locally, the same code writes to
`data/bookings.json` and `data/staff.json`.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Build fails on Netlify | Check that `netlify.toml` and `package-lock.json` are in the repo root. |
| Bookings disappear | `NRP_STORAGE=netlify` is missing. Add it and redeploy. |
| Staff login loops | Use HTTPS and keep `STAFF_SESSION_SECRET` unchanged. |
| Custom domain SSL error | Wait for Netlify’s certificate and keep Cloudflare DNS-only until it is active. |
| QR opens localhost | Set `NEXT_PUBLIC_SITE_URL` to `https://book.norsofficial.com` and redeploy. |
| Old staff password still works | `staff.json` already exists. Reset through the admin console or delete the Blob key. |

## Free plan limits

Netlify’s free plan includes a monthly allowance for functions and Blobs. For a community railway
portal this is usually enough to start. If usage grows, upgrade the Netlify plan or move the two
JSON documents to Firestore/Postgres.
