import { cacheLife, cacheTag } from "next/cache";
import type { AuthenticatedActor } from "@/server/authorization";
import {
  findPeople,
  getPeopleFilterCounts,
} from "@/features/people/services/people-service";
import {
  listGroups,
  getGroupById,
  listEligibleLeaders,
  countEligibleLeaders,
  listEligibleMembers,
  getActiveGroupsSummary,
} from "@/features/groups/services/group-service";
import {
  listDesignations,
  listDesignationsWithHolders,
} from "@/features/designations/services/designation-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import {
  getIssuesSummary,
  getIssuesWorkbenchData,
} from "@/features/issues/services/issues-service";
import { getAllGroupsReportData } from "@/features/reports/services/group-report-service";
import {
  listReportRuns,
  getReportRunById,
} from "@/features/reports/services/snapshot-service";
import {
  listImportBatches,
  getImportBatch,
} from "@/features/imports/services/import-service";
import { getPrefixMemberCount } from "@/features/settings/services/batch-prefix-sync-service";
import { CACHE_TAGS } from "./tags";

/**
 * Cached runtime queries for CPDS DEX (local-first PGlite + Next.js 16 Cache Components).
 *
 * All helpers use `"use cache: private"` with `stale: 300` (5 minutes):
 * - Excluded from `next build` static prerenders (prevents baking dev DB rows into Electron builds)
 * - Included in the runtime App Shell & client router cache for instant repeat navigations
 * - Request-deduplicated automatically (e.g. `generateMetadata` + page loader)
 * - Invalidated immediately on mutations via `invalidateCacheTags(...)` / `revalidatePath(...)`
 */

export async function getCachedPeoplePage(
  options: Parameters<typeof findPeople>[0]
) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.people, CACHE_TAGS.groups, CACHE_TAGS.designations);
  return findPeople(options);
}

export async function getCachedPeopleFilterCounts() {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.people, CACHE_TAGS.groups);
  return getPeopleFilterCounts();
}

export async function getCachedDesignations() {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.designations);
  return listDesignations();
}

export async function getCachedDesignationsWithHolders() {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.designations, CACHE_TAGS.people);
  return listDesignationsWithHolders();
}

export async function getCachedGroupsList() {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.groups, CACHE_TAGS.people);
  return listGroups();
}

export async function getCachedActiveGroupsSummary() {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.groups, CACHE_TAGS.people);
  return getActiveGroupsSummary();
}

export async function getCachedGroupById(id: string) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.groups, CACHE_TAGS.group(id), CACHE_TAGS.people);
  return getGroupById(id);
}

export async function getCachedEligibleLeaders(search?: string, limit = 30) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.groups, CACHE_TAGS.people);
  return listEligibleLeaders(search, limit);
}

export async function getCachedEligibleLeadersCount() {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.groups, CACHE_TAGS.people);
  return countEligibleLeaders();
}

export async function getCachedEligibleMembers(
  groupId: string,
  search?: string,
  limit = 10
) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.groups, CACHE_TAGS.group(groupId), CACHE_TAGS.people);
  return listEligibleMembers(groupId, search, limit);
}

export async function getCachedCurrentReportEvent(actor?: AuthenticatedActor) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.reportEvent);
  return getCurrentReportEvent(actor);
}

export async function getCachedCombinedReportData(
  actor: AuthenticatedActor,
  options?: { includeRows?: boolean }
) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(
    CACHE_TAGS.reports,
    CACHE_TAGS.people,
    CACHE_TAGS.groups,
    CACHE_TAGS.designations,
    CACHE_TAGS.reportEvent
  );
  return getCombinedReportData(actor, options);
}

export async function getCachedAllGroupsReportData(actor: AuthenticatedActor) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.reports, CACHE_TAGS.groups, CACHE_TAGS.people);
  return getAllGroupsReportData(actor);
}

export async function getCachedIssuesWorkbenchData(actor: AuthenticatedActor) {
  "use cache: private";
  cacheLife({ stale: 120 });
  cacheTag(
    CACHE_TAGS.reports,
    CACHE_TAGS.people,
    CACHE_TAGS.groups,
    CACHE_TAGS.designations,
    CACHE_TAGS.reportEvent
  );
  return getIssuesWorkbenchData(actor);
}

export async function getCachedIssuesSummary(actor: AuthenticatedActor) {
  "use cache: private";
  cacheLife({ stale: 120 });
  cacheTag(
    CACHE_TAGS.reports,
    CACHE_TAGS.people,
    CACHE_TAGS.groups,
    CACHE_TAGS.designations,
    CACHE_TAGS.reportEvent
  );
  return getIssuesSummary(actor);
}

export async function getCachedReportRuns(
  options: Parameters<typeof listReportRuns>[0],
  actor: AuthenticatedActor
) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.reportRuns, CACHE_TAGS.reports);
  return listReportRuns(options, actor);
}

export async function getCachedReportRunById(
  id: string,
  actor: AuthenticatedActor
) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.reportRuns, CACHE_TAGS.reportRun(id));
  return getReportRunById(id, actor);
}

export async function getCachedImportBatches(pageSize = 50) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.imports);
  return listImportBatches({ pageSize });
}

export async function getCachedImportBatchById(id: string) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.imports, CACHE_TAGS.importBatch(id));
  return getImportBatch(id);
}

export async function getCachedPrefixMemberCount(prefix: string) {
  "use cache: private";
  cacheLife({ stale: 300 });
  cacheTag(CACHE_TAGS.people, CACHE_TAGS.reportEvent);
  return getPrefixMemberCount(prefix);
}
