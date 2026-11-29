import { NextRequest, NextResponse } from "next/server";
import { createJsonStorage, storageBackend } from "@/lib/jsonStorage";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const storage = createJsonStorage("health.json");
  const backend = storageBackend();
  const probe = req.nextUrl.searchParams.get("probe") === "1";
  const env = {
    vercel: process.env.VERCEL ?? null,
    vercelEnv: process.env.VERCEL_ENV ?? null,
    hasBlobToken: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    hasStoreId: Boolean(process.env.BLOB_STORE_ID),
    hasOidcToken: Boolean(process.env.VERCEL_OIDC_TOKEN),
    hasNetlifyContext: Boolean(process.env.NETLIFY_BLOBS_CONTEXT),
    storageMode: process.env.NRP_STORAGE ?? null,
  };

  try {
    let written = false;
    let beforeVersion: string | null = null;
    let afterVersion: string | null = null;
    if (probe) {
      const before = await storage.read();
      beforeVersion = before.version;
      const stamp = new Date().toISOString();
      afterVersion = await storage.write(JSON.stringify({ stamp, backend }), before.version);
      written = true;
    }
    const snapshot = await storage.read();
    return NextResponse.json({
      ok: true,
      backend,
      env,
      probe,
      written,
      beforeVersion,
      afterVersion,
      version: snapshot.version,
      hasText: Boolean(snapshot.text),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        backend,
        env,
        probe,
        error: error instanceof Error ? error.message : String(error),
        name: error instanceof Error ? error.name : null,
      },
      { status: 500 },
    );
  }
}
