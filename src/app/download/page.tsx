import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Download, FileArchive, ShieldCheck, XCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Download source · NRP Reservation Portal",
  description: "Download the complete Northern Railways of Punjab reservation portal source code.",
};

const INCLUDED = [
  "All pages, components and API routes",
  "Staff, TTE and admin portal",
  "About NORS page and credits",
  "README and norsofficial.com setup guide",
  "package.json and package-lock.json",
  "Environment example file",
];

const EXCLUDED = [
  "node_modules and .next build output",
  ".git history",
  "data/bookings.json and data/staff.json",
  "Local .env files",
];

export default function DownloadPage() {
  return (
    <div className="page-shell py-12 sm:py-16">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-navy-800 hover:text-gold-700">
        <ArrowLeft className="h-4 w-4" /> Back to the portal
      </Link>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_0.85fr] lg:items-start">
        <div>
          <p className="eyebrow text-gold-700">
            <FileArchive className="h-3.5 w-3.5" /> Source archive
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-navy-900 sm:text-4xl">
            Download the complete portal.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
            The ZIP contains the full Next.js source for the Northern Railways of Punjab reservation portal — public
            booking, staff desk, TTE tools, admin console, About NORS and the deployment guide.
          </p>

          <div className="mt-8 rounded-2xl border border-navy-900/10 bg-white p-6 shadow-card">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-950 text-gold-300">
                  <FileArchive className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-display text-base font-extrabold text-navy-900">nrp-portal-source.zip</p>
                  <p className="text-xs text-ink-soft">74 files · about 135 KB</p>
                </div>
              </div>
              <a href="/api/source-zip" download="nrp-portal-source.zip" className="btn-gold justify-center">
                <Download className="h-4 w-4" /> Download ZIP
              </a>
            </div>
            <p className="mt-5 rounded-lg bg-cream px-3 py-2 text-xs leading-relaxed text-ink-soft">
              If your browser opens the archive instead of saving it, use the download button above. On mobile, the
              file saves to your Downloads app.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <div className="rounded-xl border border-rail-green/20 bg-rail-green/5 p-5">
              <p className="flex items-center gap-2 font-display text-sm font-bold text-navy-900">
                <CheckCircle2 className="h-4 w-4 text-rail-green" /> Included
              </p>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-soft">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-rail-green" /> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-rail-red/15 bg-rail-red/5 p-5">
              <p className="flex items-center gap-2 font-display text-sm font-bold text-navy-900">
                <XCircle className="h-4 w-4 text-rail-red" /> Not included
              </p>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-soft">
                {EXCLUDED.map((item) => (
                  <li key={item} className="flex gap-2">
                    <XCircle className="mt-0.5 h-3 w-3 shrink-0 text-rail-red" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <aside className="card p-6">
          <p className="eyebrow text-gold-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Run it locally
          </p>
          <pre className="mt-4 overflow-x-auto rounded-xl bg-navy-950 p-4 text-[11px] leading-relaxed text-cream/85">
{`unzip nrp-portal-source.zip
cd nrp-portal-source
npm install
npm run dev`}
          </pre>
          <p className="mt-4 text-xs leading-relaxed text-ink-soft">
            The demo bookings and staff accounts are created on first run. Staff logins are shown on{" "}
            <Link href="/staff/login" className="font-semibold text-gold-700 hover:underline">
              /staff/login
            </Link>
            .
          </p>
          <div className="mt-5 rounded-xl border border-gold-500/20 bg-gold-500/10 p-4 text-xs leading-relaxed text-navy-800">
            The data files are deliberately left out. They contain staff password hashes and passenger records, so they
            are not published with the source.
          </div>
        </aside>
      </div>
    </div>
  );
}
