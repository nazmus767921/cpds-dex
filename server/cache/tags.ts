import * as nextCache from "next/cache";

export const CACHE_TAGS = {
  people: "people",
  groups: "groups",
  group: (id: string) => `group:${id}`,
  designations: "designations",
  reportEvent: "report-event",
  reports: "reports",
  reportRuns: "report-runs",
  reportRun: (id: string) => `report-run:${id}`,
  imports: "imports",
  importBatch: (id: string) => `import-batch:${id}`,
} as const;

/**
 * Purges one or more cache tags immediately (read-your-own-writes in Server Actions).
 * Uses optional chaining so Vitest suites mocking only `revalidatePath` remain compatible.
 */
export function invalidateCacheTags(...tags: string[]): void {
  try {
    const update = (nextCache as { updateTag?: (tag: string) => void }).updateTag;
    if (typeof update !== "function") return;
    for (const tag of tags) {
      update(tag);
    }
  } catch {
    // Outside Server Action / request context or partially mocked next/cache in unit tests
  }
}
