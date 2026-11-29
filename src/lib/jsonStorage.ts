import { promises as fs } from "node:fs";
import path from "node:path";

export interface JsonSnapshot {
  text: string | null;
  version: string | null;
}

export interface JsonStorage {
  read(): Promise<JsonSnapshot>;
  write(text: string, expectedVersion?: string | null): Promise<string | null>;
  withLock?<T>(fn: () => Promise<T>): Promise<T>;
}

export class StorageConflictError extends Error {
  constructor(cause?: unknown) {
    const reason = cause instanceof Error ? ` (${cause.name}: ${cause.message})` : "";
    super(`The reservation register changed while it was being saved.${reason}`);
    this.name = "StorageConflictError";
    if (cause) (this as Error & { cause?: unknown }).cause = cause;
  }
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

function isConflict(error: unknown): boolean {
  if (error instanceof StorageConflictError) return true;
  if (!error || typeof error !== "object") return false;
  const candidate = error as { name?: string; message?: string; status?: number; statusCode?: number };
  const text = `${candidate.name ?? ""} ${candidate.message ?? ""}`;
  return (
    /precondition|already exists|conflict/i.test(text) ||
    candidate.status === 409 ||
    candidate.status === 412 ||
    candidate.statusCode === 409 ||
    candidate.statusCode === 412
  );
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
      async withLock(fn) {
        const { put, head, del } = await import("@vercel/blob");
        const lockName = `${fileName}.lock`;
        const lockBody = JSON.stringify({ at: Date.now(), token: Math.random().toString(36).slice(2) });
        const deadline = Date.now() + 15_000;
        for (;;) {
          try {
            await put(lockName, lockBody, {
              access: "private",
              addRandomSuffix: false,
              allowOverwrite: false,
              contentType: "application/json",
              ...vercelBlobAuth(),
            });
            try {
              return await fn();
            } finally {
              await del(lockName, vercelBlobAuth()).catch(() => undefined);
            }
          } catch (error) {
            if (!isConflict(error)) throw error;
            try {
              const meta = await head(lockName, vercelBlobAuth());
              if (Date.now() - meta.uploadedAt.getTime() > 30_000) {
                await del(lockName, vercelBlobAuth()).catch(() => undefined);
                continue;
              }
            } catch {
              continue;
            }
            if (Date.now() > deadline) throw new StorageConflictError(error);
            await new Promise((resolve) => setTimeout(resolve, 50 + Math.random() * 100));
          }
        }
      },
      async write(text, expectedVersion) {
        const { put } = await import("@vercel/blob");
        const conditional = expectedVersion !== undefined;
        const options = {
          access: "private" as const,
          addRandomSuffix: false,
          allowOverwrite: conditional ? expectedVersion !== null : true,
          contentType: "application/json",
          ...vercelBlobAuth(),
          ...(conditional && expectedVersion ? { ifMatch: expectedVersion } : {}),
        };
        try {
          const result = conditional
            ? await put(fileName, text, options)
            : await withRetry(() => put(fileName, text, options));
          return result.etag ?? null;
        } catch (error) {
          if (isConflict(error)) throw new StorageConflictError(error);
          throw error;
        }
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
      async write(text, expectedVersion) {
        const { getStore } = await import("@netlify/blobs");
        const store = getStore({ name: "nrp-data", consistency: "strong" });
        if (expectedVersion !== undefined) {
          const current = await store.getWithMetadata(fileName, { type: "text" });
          if ((current?.etag ?? null) !== expectedVersion) throw new StorageConflictError();
        }
        const result = await store.set(fileName, text);
        return result.etag ?? null;
      },
    };
  }

  const dir = process.env.NRP_DATA_DIR || path.join(process.cwd(), "data");
  const file = path.join(dir, fileName);
  const lockFile = `${file}.lock`;
  let writeChain: Promise<unknown> = Promise.resolve();

  async function withFileLock<T>(fn: () => Promise<T>): Promise<T> {
    const deadline = Date.now() + 10_000;
    for (;;) {
      try {
        const handle = await fs.open(lockFile, "wx");
        try {
          return await fn();
        } finally {
          await handle.close().catch(() => undefined);
          await fs.unlink(lockFile).catch(() => undefined);
        }
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        try {
          const stat = await fs.stat(lockFile);
          if (Date.now() - stat.mtimeMs > 10_000) {
            await fs.unlink(lockFile).catch(() => undefined);
            continue;
          }
        } catch {
          continue;
        }
        if (Date.now() > deadline) throw new StorageConflictError();
        await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 40));
      }
    }
  }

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
        return { text, version: `${stat.mtimeMs}:${stat.size}` };
      } catch {
        return { text: null, version: null };
      }
    },
    withLock: withFileLock,
    async write(text, expectedVersion) {
      const run = writeChain.then(async () => {
        await fs.mkdir(dir, { recursive: true });
        if (expectedVersion !== undefined) {
          let current: string | null = null;
          try {
            const stat = await fs.stat(file);
            current = `${stat.mtimeMs}:${stat.size}`;
          } catch {
            current = null;
          }
          if (current !== expectedVersion) throw new StorageConflictError();
        }
        const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
        await fs.writeFile(tmp, text, "utf8");
        await fs.rename(tmp, file);
        const stat = await fs.stat(file);
        return `${stat.mtimeMs}:${stat.size}`;
      });
      writeChain = run.catch(() => undefined);
      return run;
    },
  };
}

export async function mutateJson<T>(
  storage: JsonStorage,
  parse: (text: string | null) => T,
  mutate: (data: T) => T | Promise<T>,
): Promise<{ data: T; version: string | null }> {
  const run = async () => {
    const snapshot = await storage.read();
    const data = parse(snapshot.text);
    const next = await mutate(data);
    const version = await storage.write(JSON.stringify(next, null, 2));
    return { data: next, version };
  };
  return storage.withLock ? storage.withLock(run) : run();
}
