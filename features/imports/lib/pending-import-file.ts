export const PENDING_IMPORT_FILE_EVENT = "cpds:import-file-dropped";

let pendingImportFile: File | null = null;

export function setPendingImportFile(file: File): void {
  pendingImportFile = file;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(PENDING_IMPORT_FILE_EVENT));
  }
}

export function consumePendingImportFile(): File | null {
  const file = pendingImportFile;
  pendingImportFile = null;
  return file;
}
