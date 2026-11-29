# Deploy NRP on Render + book.norsofficial.com

This is the shortest production path. It uses a **persistent disk**, so you do **not** need to create
or attach a separate database.

## What you need

- A GitHub account
- A Render account: https://render.com
- Access to the Cloudflare DNS for `norsofficial.com`

## 1. Put the code on GitHub

Create a new empty repository on GitHub, for example `nrp-reservation-portal`.

In the project folder:

```bash
git remote add origin https://github.com/YOUR-USER/nrp-reservation-portal.git
git push -u origin main
```

If Git asks for a password, use a GitHub personal access token, not your account password.

## 2. Create the Render service

1. Open https://dashboard.render.com/blueprints
2. Click **New Blueprint Instance**.
3. Connect GitHub and choose the repository.
4. Render reads `render.yaml` from the repository.
5. Enter the values it asks for:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://book.norsofficial.com` |
| `NRP_STAFF_ADMIN_PASSWORD` | a strong admin password |
| `NRP_STAFF_TTE_PASSWORD` | a strong TTE password |
| `NRP_STAFF_CLERK_PASSWORD` | a strong clerk password |

`STAFF_SESSION_SECRET` is generated automatically.

6. Click **Apply**.

Render will build with `npm ci && npm run build` and start with `npm run start -- -p $PORT`.

The first deploy takes a few minutes. When it finishes, open the `onrender.com` URL and check:

```text
https://YOUR-SERVICE.onrender.com/
https://YOUR-SERVICE.onrender.com/staff/login
```

The disk is mounted at `/var/data`, and `NRP_DATA_DIR=/var/data` makes bookings and staff accounts
survive restarts and redeploys.

## 3. Add the subdomain in Render

1. Open the Render service.
2. Go to **Settings → Custom Domains**.
3. Click **Add Custom Domain**.
4. Enter `book.norsofficial.com`.
5. Render shows a CNAME target such as `YOUR-SERVICE.onrender.com`.

Keep that target open for the next step.

## 4. Add the DNS record in Cloudflare

1. Open the Cloudflare dashboard for `norsofficial.com`.
2. Go to **DNS → Records**.
3. Click **Add record**.
4. Set:

| Field | Value |
| --- | --- |
| Type | `CNAME` |
| Name | `book` |
| Target | the Render target from step 3 |
| Proxy status | **DNS only** (grey cloud) for the first deploy |
| TTL | Auto |

5. Save.

Wait until Render says the certificate is active. Then open:

```text
https://book.norsofficial.com
https://book.norsofficial.com/staff/login
```

After HTTPS works, you can switch the Cloudflare proxy to **Proxied** (orange cloud) if you want
Cloudflare caching and protection. Keep SSL mode **Full (strict)**.

Do not point the root `norsofficial.com` record at Render. Keep the existing website where it is and
use the `book` subdomain.

## 5. Link it from the official website

Add a normal link, not an iframe:

```html
<a href="https://book.norsofficial.com/search">Book NRP Tickets</a>
```

Put it in the main navigation, hero and game page. The portal needs its own tab for staff cookies and
PDF downloads.

Useful links:

- Booking: `https://book.norsofficial.com/search`
- PNR: `https://book.norsofficial.com/pnr`
- Chart: `https://book.norsofficial.com/chart`
- Staff: `https://book.norsofficial.com/staff/login`

## 6. First-run checklist

1. Open `https://book.norsofficial.com/staff/login`.
2. Sign in as `simar` with the admin password you entered in Render.
3. Use **Reset** to replace the demo staff passwords, or create real staff accounts.
4. Create one TTE and one clerk account for the in-game team.
5. Make a test booking.
6. Open the ERS and scan the QR code on your phone.
7. Download the PDF.
8. Sign in as TTE, mark a passenger **Checked & Boarded**, and issue a test charge.
9. Sign in as clerk, allocate a berth, and approve a duty pass.
10. Check the chart shows the updated berth.

## 7. Backups

The data lives in two files on the Render disk:

```text
/var/data/bookings.json
/var/data/staff.json
```

Render disks are not a backup. Download or copy these files after event nights. If you later run more
than one server instance, move the two stores to Postgres or Firestore first.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Build fails | Check the Render log. Run `npm ci && npm run build` locally first. |
| Site loads but bookings reset | `NRP_DATA_DIR` is missing or the disk is not mounted at `/var/data`. |
| Staff login loops | Use HTTPS and keep `STAFF_SESSION_SECRET` unchanged. |
| Custom domain shows SSL error | Wait for Render to finish the certificate, and use DNS-only in Cloudflare until it does. |
| QR code opens localhost | Set `NEXT_PUBLIC_SITE_URL` to `https://book.norsofficial.com` and redeploy. |
| New staff passwords ignored | `staff.json` already exists. Reset through the admin console or delete the file. |
