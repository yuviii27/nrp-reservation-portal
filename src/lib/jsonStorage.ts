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

const BLOB_STORE = "nrp-data";

function usesNetlifyBlobs() {
  return (
    process.env.NRP_STORAGE === "netlify" ||
    process.env.NETLIFY === "true" ||
    Boolean(process.env.NETLIFY_BLOBS_CONTEXT)
  );
}

async function blobStore() {
  const { getStore } = await import("@netlify/blobs");
  return getStore({ name: BLOB_STORE, consistency: "strong" });
}

export function createJsonStorage(fileName: string): JsonStorage {
  if (usesNetlifyBlobs()) {
    return {
      async read() {
        const store = await blobStore();
        const entry = await store.getWithMetadata(fileName, { type: "text" });
        return { text: entry?.data ?? null, version: entry?.etag ?? null };
      },
      async write(text) {
        const store = await blobStore();
        const result = await store.set(fileName, text);
        return result.etag ?? null;
      },
    };
  }

  const dir = process.env.NRP_DATA_DIR || path.join(process.cwd(), "data");
  const file = path.join(dir, fileName);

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
