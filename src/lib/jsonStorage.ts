import { promises as fs } from "node:fs";
import path from "node:path";

export interface JsonSnapshot {
  text: string | null;
  version: string | null;
}

export interface JsonStorage {
  read(): Promise<JsonSnapshot>;
  write(text: string): Promise<string | null>;
}

const RETRIES = 3;

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  let last: unknown;
  for (let attempt = 1; attempt <= RETRIES; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      last = error;
      if (attempt < RETRIES) await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
    }
  }
  throw last;
}

function vercelBlobAuth() {
  const storeId = process.env.BLOB_STORE_ID;
  const oidcToken = process.env.VERCEL_OIDC_TOKEN;
  return storeId && oidcToken ? { storeId, oidcToken } : {};
}

function usesVercelBlob() {
  return (
    process.env.NRP_STORAGE === "vercel" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.VERCEL_ENV) ||
    Boolean(process.env.VERCEL_URL) ||
    Boolean(process.env.BLOB_READ_WRITE_TOKEN)
  );
}

function usesNetlifyBlobs() {
  return (
    process.env.NRP_STORAGE === "netlify" ||
    process.env.NETLIFY === "true" ||
    Boolean(process.env.NETLIFY_BLOBS_CONTEXT)
  );
}

export type StorageBackend = "vercel" | "netlify" | "file";

export function storageBackend(): StorageBackend {
  if (usesVercelBlob()) return "vercel";
  if (usesNetlifyBlobs()) return "netlify";
  return "file";
}

function isServerlessRuntime() {
  return Boolean(
    process.env.VERCEL ||
    process.env.NETLIFY ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.CF_PAGES,
  );
}

export function createJsonStorage(fileName: string): JsonStorage {
  if (storageBackend() === "vercel") {
    return {
      async read() {
        const { get } = await import("@vercel/blob");
        const result = await withRetry(() => get(fileName, { access: "private", useCache: false, ...vercelBlobAuth() }));
        if (!result) return { text: null, version: null };
        return {
          text: await new Response(result.stream).text(),
          version: result.blob.etag ?? null,
        };
      },
      async write(text) {
        const { put, head } = await import("@vercel/blob");
        await withRetry(() => put(fileName, text, {
          access: "private",
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: "application/json",
          ...vercelBlobAuth(),
        }));
        const meta = await withRetry(() => head(fileName, vercelBlobAuth()));
        return meta.etag ?? null;
      },
    };
  }

  if (storageBackend() === "netlify") {
    return {
      async read() {
        const { getStore } = await import("@netlify/blobs");
        const store = getStore({ name: "nrp-data", consistency: "strong" });
        const entry = await store.getWithMetadata(fileName, { type: "text" });
        return { text: entry?.data ?? null, version: entry?.etag ?? null };
      },
      async write(text) {
        const { getStore } = await import("@netlify/blobs");
        const store = getStore({ name: "nrp-data", consistency: "strong" });
        const result = await store.set(fileName, text);
        return result.etag ?? null;
      },
    };
  }

  const dir = process.env.NRP_DATA_DIR || path.join(process.cwd(), "data");
  const file = path.join(dir, fileName);

  if (isServerlessRuntime()) {
    console.error(
      `[nrp] ${fileName}: no Blob storage detected on a serverless runtime; ` +
        "set BLOB_READ_WRITE_TOKEN (Vercel) or NRP_STORAGE=netlify. " +
        "Writes to the deployment filesystem are not persistent.",
    );
  }

  return {
    async read() {
      try {
        const [text, stat] = await Promise.all([fs.readFile(file, "utf8"), fs.stat(file)]);
        return { text, version: String(stat.mtimeMs) };
      } catch {
        return { text: null, version: null };
      }
    },
    async write(text) {
      await fs.mkdir(dir, { recursive: true });
      const tmp = `${file}.tmp`;
      await fs.writeFile(tmp, text, "utf8");
      await fs.rename(tmp, file);
      const stat = await fs.stat(file);
      return String(stat.mtimeMs);
    },
  };
}
