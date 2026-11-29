import { NextResponse } from "next/server";
import { createJsonStorage } from "@/lib/jsonStorage";

export async function GET() {
  const storage = createJsonStorage("health.json");
  const env = {
    vercel: process.env.VERCEL ?? null,
    hasBlobToken: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    hasStoreId: Boolean(process.env.BLOB_STORE_ID),
    hasOidcToken: Boolean(process.env.VERCEL_OIDC_TOKEN),
    hasNetlifyContext: Boolean(process.env.NETLIFY_BLOBS_CONTEXT),
    storageMode: process.env.NRP_STORAGE ?? null,
  };

  try {
    const snapshot = await storage.read();
    return NextResponse.json({ ok: true, env, version: snapshot.version, hasText: Boolean(snapshot.text) });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        env,
        error: error instanceof Error ? error.message : String(error),
        name: error instanceof Error ? error.name : null,
      },
      { status: 500 },
    );
  }
}
