# Deploy NRP on Vercel (free, no card)

Vercel is the native host for Next.js and has a free Hobby plan. The app stores bookings and staff
accounts in **Vercel Blob**, so there is no separate database and no persistent-disk payment.

## What you need

- The GitHub repository: `https://github.com/yuviii27/nrp-reservation-portal`
- A Vercel account: `https://vercel.com`
- Access to Cloudflare DNS for `norsofficial.com`

## 1. Import the project

1. Open `https://vercel.com/new`
2. Choose **Project**
3. Import `yuviii27/nrp-reservation-portal`
4. Vercel detects Next.js automatically.

Use these settings:

```text
Framework Preset: Next.js
Root Directory: ./
Build Command: npm run build
Output Directory: .next
Install Command: npm ci
```

## 2. Add environment variables

Open **Settings → Environment Variables** and add:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://book.norsofficial.com` |
| `STAFF_SESSION_SECRET` | a long random string |
| `NRP_STAFF_ADMIN_PASSWORD` | strong admin password |
| `NRP_STAFF_TTE_PASSWORD` | strong TTE password |
| `NRP_STAFF_CLERK_PASSWORD` | strong clerk password |

Do **not** add `NRP_DATA_DIR`.

You do **not** need to add `NRP_STORAGE`; Vercel sets `VERCEL=1` automatically.

## 3. Create the Vercel Blob store

1. Open the project in Vercel.
2. Go to **Storage**.
3. Click **Create Database**.
4. Choose **Blob**.
5. Name it `nrp-data`.
6. Choose **Private** access.
7. Click **Connect to Project**.

Vercel adds `BLOB_READ_WRITE_TOKEN` to the project automatically.

## 4. Deploy

Click **Deploy**.

Vercel gives you a URL like:

```text
https://nrp-reservation-portal.vercel.app
```

Test:

```text
https://nrp-reservation-portal.vercel.app/
https://nrp-reservation-portal.vercel.app/staff/login
```

The first request seeds demo bookings and staff accounts into Vercel Blob.

## 5. Add book.norsofficial.com

1. Open the Vercel project.
2. Go to **Settings → Domains**.
3. Add `book.norsofficial.com`.
4. Vercel shows a CNAME target, usually `cname.vercel-dns.com`.

In Cloudflare:

| Field | Value |
| --- | --- |
| Type | `CNAME` |
| Name | `book` |
| Target | the Vercel target |
| Proxy status | **DNS only** (grey cloud) first |
| TTL | Auto |

Wait for the HTTPS certificate, then open:

```text
https://book.norsofficial.com
https://book.norsofficial.com/staff/login
```

After HTTPS works, you can switch Cloudflare to **Proxied** (orange cloud) and keep SSL mode
**Full (strict)**.

## 6. First-run checklist

1. Open `https://book.norsofficial.com/staff/login`
2. Sign in as `simar` with the admin password from Vercel.
3. Reset the demo passwords or create real staff accounts.
4. Create one TTE and one clerk account.
5. Make a test booking.
6. Scan the QR code on your phone.
7. Download the PDF.
8. Test a TTE check, a charge, a berth allocation and a duty-pass approval.

## How storage works

On Vercel, the two JSON documents live in Vercel Blob:

```text
bookings.json
staff.json
```

They survive redeploys and are shared by the serverless functions. Locally, the same code writes to
`data/bookings.json` and `data/staff.json`.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Build fails | Check that `package-lock.json` and `next.config.ts` are in the repo root. |
| Bookings disappear | The Blob store is not connected. Check that `BLOB_READ_WRITE_TOKEN` exists in project variables. |
| `access: private` error | Recreate the Blob store with **Private** access. |
| Staff login loops | Use HTTPS and keep `STAFF_SESSION_SECRET` unchanged. |
| QR opens localhost | Set `NEXT_PUBLIC_SITE_URL` to `https://book.norsofficial.com` and redeploy. |
| Old staff password still works | `staff.json` already exists. Reset through the admin console or delete the Blob key. |

## Free plan limits

Vercel Hobby includes a monthly allowance for functions and Blob. For a community railway portal
this is usually enough to start.
