import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET() {
  try {
    const file = await readFile(path.join(process.cwd(), "public", "nrp-portal-source.zip"));
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="nrp-portal-source.zip"',
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response("Source archive not found.", { status: 404 });
  }
}
