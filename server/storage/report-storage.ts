import fs from "node:fs/promises";
import path from "node:path";

export type ReportArtifactFormat = "pdf" | "xlsx" | "zip";

export function getStorageRoot(): string {
  if (process.env.REPORT_STORAGE_DIR) {
    return path.resolve(process.env.REPORT_STORAGE_DIR);
  }
  return path.resolve(process.cwd(), "storage", "reports");
}

function resolveSecurePath(storageKey: string): string | null {
  const root = getStorageRoot();
  // Normalize and resolve path
  const targetPath = path.isAbsolute(storageKey)
    ? path.resolve(storageKey)
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), storageKey);

  // Security check: Must reside within root directory or within storage folder
  const allowedStorageBase = path.resolve(process.cwd(), "storage");
  const isWithin = (target: string, base: string) =>
    target === base || target.startsWith(base + path.sep);
  const isWithinRoot = isWithin(targetPath, root);
  const isWithinAllowedBase = isWithin(targetPath, allowedStorageBase);

  if (!isWithinRoot && !isWithinAllowedBase) {
    return null;
  }

  return targetPath;
}

export async function saveReportArtifact(
  runId: string,
  format: ReportArtifactFormat,
  buffer: Buffer
): Promise<string> {
  const root = getStorageRoot();
  await fs.mkdir(root, { recursive: true });

  const sanitizedRunId = runId.replace(/[^a-zA-Z0-9_-]/g, "");
  const filename = `${sanitizedRunId}.${format}`;
  const absolutePath = path.join(/*turbopackIgnore: true*/ root, filename);

  await fs.writeFile(absolutePath, buffer);

  // Return portable storage key relative to project root
  const relativeKey = path.relative(process.cwd(), absolutePath).replace(/\\/g, "/");
  return relativeKey;
}

export async function readReportArtifact(
  storageKey: string
): Promise<Buffer | null> {
  const securePath = resolveSecurePath(storageKey);
  if (!securePath) {
    return null;
  }

  try {
    const data = await fs.readFile(/*turbopackIgnore: true*/ securePath);
    return data;
  } catch (err: unknown) {
    const error = err as NodeJS.ErrnoException;
    if (error.code === "ENOENT") {
      return null;
    }
    throw err;
  }
}

export async function deleteReportArtifact(
  storageKey: string
): Promise<boolean> {
  const securePath = resolveSecurePath(storageKey);
  if (!securePath) {
    return false;
  }

  try {
    await fs.unlink(securePath);
    return true;
  } catch (err: unknown) {
    const error = err as NodeJS.ErrnoException;
    if (error.code === "ENOENT") {
      return false;
    }
    throw err;
  }
}
