import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { computeBadgeSortKey } from "../domain/people/badge-sorter.ts";
import { formatBangladeshiPhone } from "../domain/people/phone.ts";

const CSV_PATH = path.resolve("scripts/seed-data-v2.csv");
const WITH_GROUPS_OUT = path.resolve("scripts/cpds-backup-with-groups.cpds-backup.json");
const WITHOUT_GROUPS_OUT = path.resolve("scripts/cpds-backup-without-groups.cpds-backup.json");

const nowIso = new Date().toISOString();

// Fixed UUIDs for default designations so they stay consistent
const DESIGNATION_IDS = {
  deputy_head: crypto.randomUUID(),
  assistant_deputy_head_1: crypto.randomUUID(),
  assistant_deputy_head_2: crypto.randomUUID(),
  group_leader: crypto.randomUUID(),
  assistant_group_leader: crypto.randomUUID(),
};

const designations = [
  {
    id: DESIGNATION_IDS.deputy_head,
    code: "deputy_head",
    nameBn: "উপ-প্রধান",
    category: "deputy_head",
    badgeTypeLabel: "সবুজ",
    reportPriority: 1,
    positionOrder: 1,
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: DESIGNATION_IDS.assistant_deputy_head_1,
    code: "assistant_deputy_head_1",
    nameBn: "সহকারী উপ-প্রধান - ১",
    category: "assistant_deputy_head",
    badgeTypeLabel: "হলুদ",
    reportPriority: 2,
    positionOrder: 1,
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: DESIGNATION_IDS.assistant_deputy_head_2,
    code: "assistant_deputy_head_2",
    nameBn: "সহকারী উপ-প্রধান - ২",
    category: "assistant_deputy_head",
    badgeTypeLabel: "হলুদ",
    reportPriority: 2,
    positionOrder: 2,
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: DESIGNATION_IDS.group_leader,
    code: "group_leader",
    nameBn: "গ্রুপ লিডার",
    category: "group_leader",
    badgeTypeLabel: "কমলা",
    reportPriority: 3,
    positionOrder: null,
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: DESIGNATION_IDS.assistant_group_leader,
    code: "assistant_group_leader",
    nameBn: "সহকারী গ্রুপ লিডার",
    category: "assistant_group_leader",
    badgeTypeLabel: "লাল",
    reportPriority: 4,
    positionOrder: null,
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

const users = [
  {
    id: "local-owner",
    name: "অ্যাডমিন (লোকাল)",
    email: "admin@cpds.local",
    emailVerified: true,
    role: "admin",
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

const reportEventSettings = [
  {
    id: "current",
    reportTitle: "বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা",
    eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
    divisionName: "বিভাগীয় আনসার ডিভিশন",
    locationName: "খানায়ে তাবারক পরিবেশন মাঠ",
    reportDate: "২০২৬",
    departmentBadgePrefix: "১৬/",
    notes: null,
    updatedById: "local-owner",
    updatedAt: nowIso,
  },
];

function parseCsvRecords(filePath) {
  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.split(/\r?\n/);
  const records = [];

  const seenAnsarIds = new Set();

  for (let i = 5; i < lines.length; i += 2) {
    const line1 = lines[i];
    const line2 = lines[i + 1] || "";
    if (!line1 || !line1.trim()) continue;

    const c1 = line1.split(",");
    const c2 = line2.split(",");

    const name = c1[3]?.trim();
    if (!name) continue;

    const serialStr = c1[0]?.trim();
    const serial = serialStr ? parseInt(serialStr, 10) : records.length + 1;
    const badgeNo = c1[1]?.trim() || null;
    let ansarId = c1[2]?.trim().toUpperCase() || null;
    const motherName = c1[4]?.trim() || null;

    const type = c2[1]?.trim();
    const codeNo = c2[2]?.trim().toUpperCase() || null;
    const rawPhone = c2[3]?.trim() || null;
    const fatherName = c2[4]?.trim() || null;

    const phone = rawPhone ? formatBangladeshiPhone(rawPhone) : null;
    const badgeSortKey = badgeNo ? computeBadgeSortKey(badgeNo) : null;

    // Handle accidental duplicate ansarId in raw source (serial 178)
    if (ansarId) {
      if (seenAnsarIds.has(ansarId)) {
        console.warn(`Duplicate ansarId detected: ${ansarId} for "${name}" (serial ${serial}). Appending -DUP suffix to satisfy unique constraint.`);
        ansarId = `${ansarId}-DUP`;
      }
      seenAnsarIds.add(ansarId);
    }

    records.push({
      serial,
      badgeNo,
      ansarId,
      name,
      motherName,
      type,
      codeNo,
      phone,
      fatherName,
      badgeSortKey,
    });
  }

  return records;
}

function buildBackups() {
  const parsedRecords = parseCsvRecords(CSV_PATH);
  console.log(`Parsed ${parsedRecords.length} people from ${CSV_PATH}`);

  // Create person map and records
  const peopleWithGroups = [];
  const peopleWithoutGroups = [];

  // Group leaders and members tracking
  const groupLeaders = [];
  const members = [];
  let deputyHead = null;
  const assistantDeputies = [];

  for (const rec of parsedRecords) {
    const personId = crypto.randomUUID();

    let designationId = null;
    if (rec.type === "সবুজ" || rec.badgeNo === "১৬") {
      designationId = DESIGNATION_IDS.deputy_head;
      deputyHead = { id: personId, ...rec };
    } else if (rec.type === "হলুদ" || rec.badgeNo === "১৬-১") {
      designationId = DESIGNATION_IDS.assistant_deputy_head_1;
      assistantDeputies.push({ id: personId, ...rec });
    } else if (rec.type === "হলুদ" || rec.badgeNo === "১৬-২") {
      designationId = DESIGNATION_IDS.assistant_deputy_head_2;
      assistantDeputies.push({ id: personId, ...rec });
    } else if (rec.type === "কমলা") {
      designationId = DESIGNATION_IDS.group_leader;
      groupLeaders.push({ id: personId, ...rec });
    } else {
      // Members (লাল)
      members.push({ id: personId, ...rec });
    }

    const basePerson = {
      id: personId,
      fullName: rec.name,
      ansarId: rec.ansarId,
      codeNo: rec.codeNo,
      phone: rec.phone,
      badgeNoOriginal: rec.badgeNo,
      badgeSortKey: rec.badgeSortKey,
      fatherName: rec.fatherName,
      motherName: rec.motherName,
      designationId,
      status: "active",
      createdById: "local-owner",
      updatedById: "local-owner",
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    peopleWithoutGroups.push({ ...basePerson });
    peopleWithGroups.push({ ...basePerson });
  }

  console.log(`Classification:`);
  console.log(`- Deputy Head: ${deputyHead ? deputyHead.name : "None"}`);
  console.log(`- Assistant Deputies: ${assistantDeputies.length}`);
  console.log(`- Group Leaders: ${groupLeaders.length}`);
  console.log(`- Members: ${members.length}`);

  // Sort group leaders by badge number
  groupLeaders.sort((a, b) => (a.badgeSortKey || "").localeCompare(b.badgeSortKey || ""));

  // Create 36 Groups
  const groups = [];
  const groupMemberships = [];

  const groupPersonMap = new Map(peopleWithGroups.map(p => [p.id, p]));

  // Distribute 509 members into 36 groups:
  // First 5 groups get 15 members (75)
  // Remaining 31 groups get 14 members (434)
  // Total = 509
  let memberIdx = 0;

  for (let gIdx = 0; gIdx < groupLeaders.length; gIdx++) {
    const leader = groupLeaders[gIdx];
    const groupId = crypto.randomUUID();
    const groupSortOrder = gIdx + 1;

    groups.push({
      id: groupId,
      leaderPersonId: leader.id,
      exportSlugOverride: null,
      sortOrder: groupSortOrder,
      status: "active",
      createdById: "local-owner",
      updatedById: "local-owner",
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const membersInThisGroup = gIdx < 5 ? 15 : 14;

    for (let m = 0; m < membersInThisGroup && memberIdx < members.length; m++) {
      const member = members[memberIdx];
      memberIdx++;

      const isAssistant = m === 0;
      const membershipRole = isAssistant ? "assistant_group_leader" : "regular_member";

      if (isAssistant) {
        // Update person's designationId to assistant_group_leader
        const personRow = groupPersonMap.get(member.id);
        if (personRow) {
          personRow.designationId = DESIGNATION_IDS.assistant_group_leader;
        }
      }

      groupMemberships.push({
        id: crypto.randomUUID(),
        groupId,
        personId: member.id,
        membershipRole,
        sortOrder: m + 1,
        status: "active",
        joinedAt: nowIso,
        leftAt: null,
        updatedAt: nowIso,
      });
    }
  }

  console.log(`Groups created: ${groups.length}`);
  console.log(`Group memberships created: ${groupMemberships.length}`);

  // Construct Payload With Groups
  const payloadWithGroups = {
    format: "cpds-backup-v1",
    exportedAt: nowIso,
    counts: {
      people: peopleWithGroups.length,
      groups: groups.length,
      groupMemberships: groupMemberships.length,
      reportRuns: 0,
    },
    data: {
      users,
      designations,
      people: peopleWithGroups,
      groups,
      groupMemberships,
      importBatches: [],
      importRows: [],
      reportEventSettings,
      reportRuns: [],
      reportSnapshots: [],
    },
  };

  // Construct Payload Without Groups
  const payloadWithoutGroups = {
    format: "cpds-backup-v1",
    exportedAt: nowIso,
    counts: {
      people: peopleWithoutGroups.length,
      groups: 0,
      groupMemberships: 0,
      reportRuns: 0,
    },
    data: {
      users,
      designations,
      people: peopleWithoutGroups,
      groups: [],
      groupMemberships: [],
      importBatches: [],
      importRows: [],
      reportEventSettings,
      reportRuns: [],
      reportSnapshots: [],
    },
  };

  fs.writeFileSync(WITH_GROUPS_OUT, JSON.stringify(payloadWithGroups, null, 2), "utf-8");
  fs.writeFileSync(WITHOUT_GROUPS_OUT, JSON.stringify(payloadWithoutGroups, null, 2), "utf-8");

  console.log(`Successfully generated:\n- ${WITH_GROUPS_OUT}\n- ${WITHOUT_GROUPS_OUT}`);
}

buildBackups();
