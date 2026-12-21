import { getMaxConsecutiveDays, shiftsConflict } from '../utils/timeUtils.js';

/**
 * Palet warna deterministik yang kontras dan nyaman dibaca untuk membedakan staf pada graf.
 */
const STAFF_COLOR_PALETTE = [
  '#1d4ed8', // Cobalt Blue
  '#d97706', // Mustard Amber
  '#059669', // Emerald Green
  '#c026d3', // Magenta Fuchsia
  '#ea580c', // Vivid Orange
  '#7c3aed', // Eggplant Purple
  '#0891b2', // Deep Cyan
  '#92400e', // Sienna Brown
  '#65a30d', // Dark Lime
  '#db2777', // Deep Rose
  '#4338ca', // Indigo
  '#0f766e', // Dark Teal
  '#b45309', // Ochre
  '#be185d', // Berry
  '#0369a1', // Ocean Blue
  '#15803d', // Forest Green
  '#9333ea', // Violet
  '#c2410c', // Burnt Orange
  '#0d9488', // Teal
  '#a16207', // Olive Gold
  '#6d28d9', // Royal Purple
  '#2563eb', // Bright Blue
  '#4d7c0f', // Moss Green
  '#9f1239', // Burgundy
  '#0284c7', // Sky Cobalt
  '#7e22ce', // Plum
  '#881337', // Deep Wine
  '#047857', // Pine Green
  '#d946ef', // Orchid
  '#3730a3', // Deep Indigo
];

export function getStaffColor(staffId, staffIndexMap) {
  if (!staffId) return '#ef4444';
  const idx = staffIndexMap.get(staffId) ?? 0;
  return STAFF_COLOR_PALETTE[idx % STAFF_COLOR_PALETTE.length];
}

/**
 * Mengurutkan vertex menggunakan strategi Largest Degree First (Welsh-Powell).
 * Tie-breaker deterministik: waktu mulai, unit, slot, lalu id.
 */
export function sortVerticesLargestDegreeFirst(vertices) {
  return [...vertices].sort((a, b) => {
    if (b.degree !== a.degree) return b.degree - a.degree;
    if (a.window.startMs !== b.window.startMs) return a.window.startMs - b.window.startMs;
    if (a.unit !== b.unit) return a.unit.localeCompare(b.unit);
    if (a.slot !== b.slot) return a.slot - b.slot;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Menjalankan algoritma Greedy Graph Coloring (Largest Degree First / Welsh-Powell)
 * pada satu conflict graph (khusus Dokter ATAU khusus Perawat).
 */
export function runGreedyColoringForGraph({
  graph,
  staff,
  qualifications,
  availability,
  rulesMap = {},
}) {
  const globalMaxShifts = Number(rulesMap.max_shifts_per_week ?? 5);
  const globalMinRest = Number(rulesMap.min_rest_hours ?? 11);
  const globalMaxConsec = Number(rulesMap.max_consecutive_days ?? 5);

  // Filter kandidat hanya untuk profesi yang sesuai dengan graf
  const eligiblePool = staff
    .filter((s) => s.profession === graph.profession)
    .sort((a, b) => a.staff_id.localeCompare(b.staff_id));

  const staffIndexMap = new Map();
  eligiblePool.forEach((s, idx) => {
    staffIndexMap.set(s.staff_id, idx);
  });

  // Lookup kualifikasi: staff_id -> Map<unit, is_primary>
  const qualMap = new Map();
  for (const q of qualifications) {
    if (!qualMap.has(q.staff_id)) {
      qualMap.set(q.staff_id, new Map());
    }
    qualMap.get(q.staff_id).set(q.unit, Boolean(q.is_primary));
  }

  // Lookup ketersediaan: `${staff_id}|${date}|${shift_id}` -> availability row
  const availMap = new Map();
  for (const a of availability) {
    availMap.set(`${a.staff_id}|${a.date}|${a.shift_id}`, a);
  }

  // Tahap 6: Urutkan vertex dari degree tertinggi ke terendah
  const sortedVertices = sortVerticesLargestDegreeFirst(graph.vertices);

  // Penugasan per staf: staff_id -> array of assigned vertices
  const staffAssignments = new Map();
  for (const s of eligiblePool) {
    staffAssignments.set(s.staff_id, []);
  }

  const coloredVerticesMap = new Map();
  const traceSteps = [];

  for (let stepIdx = 0; stepIdx < sortedVertices.length; stepIdx += 1) {
    const vertex = sortedVertices[stepIdx];
    const feasibleCandidates = [];
    const rejectionSummary = {
      notQualified: 0,
      unavailable: 0,
      conflictOrRest: 0,
      maxShiftsReached: 0,
      maxConsecutiveReached: 0,
    };

    for (const candidate of eligiblePool) {
      const unitQuals = qualMap.get(candidate.staff_id);
      if (!unitQuals || !unitQuals.has(vertex.unit)) {
        rejectionSummary.notQualified += 1;
        continue;
      }

      const availRecord = availMap.get(`${candidate.staff_id}|${vertex.date}|${vertex.shift_id}`);
      if (!availRecord || !availRecord.is_available) {
        rejectionSummary.unavailable += 1;
        continue;
      }

      const assignedList = staffAssignments.get(candidate.staff_id) || [];
      const maxShifts = Math.min(candidate.max_shifts_per_week || globalMaxShifts, globalMaxShifts);
      if (assignedList.length >= maxShifts) {
        rejectionSummary.maxShiftsReached += 1;
        continue;
      }

      const minRest = Math.max(candidate.min_rest_hours || globalMinRest, globalMinRest);
      const hasTimeConflict = assignedList.some((assigned) =>
        shiftsConflict(vertex.window, assigned.window, minRest)
      );
      if (hasTimeConflict) {
        rejectionSummary.conflictOrRest += 1;
        continue;
      }

      const maxConsec = Math.min(
        candidate.max_consecutive_days || globalMaxConsec,
        globalMaxConsec
      );
      const nextDates = [...assignedList.map((a) => a.date), vertex.date];
      if (getMaxConsecutiveDays(nextDates) > maxConsec) {
        rejectionSummary.maxConsecutiveReached += 1;
        continue;
      }

      feasibleCandidates.push({
        staff: candidate,
        assignedCount: assignedList.length,
        isPrimaryUnit: Boolean(unitQuals.get(vertex.unit)),
      });
    }

    // Prioritaskan staf dengan jumlah penugasan paling sedikit agar pembagian merata,
    // lalu kualifikasi unit utama, lalu staff_id secara deterministik.
    feasibleCandidates.sort((a, b) => {
      if (a.assignedCount !== b.assignedCount) return a.assignedCount - b.assignedCount;
      if (a.isPrimaryUnit !== b.isPrimaryUnit) return a.isPrimaryUnit ? -1 : 1;
      return a.staff.staff_id.localeCompare(b.staff.staff_id);
    });

    const chosen = feasibleCandidates[0] || null;
    const status = chosen ? 'FILLED' : 'UNFILLED';
    const assignedStaffId = chosen ? chosen.staff.staff_id : null;
    const assignedStaffName = chosen ? chosen.staff.staff_name : null;
    const color = getStaffColor(assignedStaffId, staffIndexMap);

    if (chosen) {
      staffAssignments.get(assignedStaffId).push(vertex);
    }

    const coloredVertex = {
      ...vertex,
      orderIndex: stepIdx + 1,
      status,
      assignedStaffId,
      assignedStaffName,
      isPrimaryUnit: chosen ? chosen.isPrimaryUnit : false,
      color,
    };

    coloredVerticesMap.set(vertex.id, coloredVertex);

    traceSteps.push({
      step: stepIdx + 1,
      vertexId: vertex.id,
      vertexLabel: vertex.label,
      degree: vertex.degree,
      date: vertex.date,
      unit: vertex.unit,
      shift_name: vertex.shift_name,
      slot: vertex.slot,
      feasibleCount: feasibleCandidates.length,
      feasibleIds: feasibleCandidates.map((c) => c.staff.staff_id),
      rejectionSummary,
      status,
      assignedStaffId,
      assignedStaffName,
      color,
    });
  }

  // Kembalikan vertex dalam urutan asli maupun terurut
  const coloredVertices = graph.vertices.map((v) => coloredVerticesMap.get(v.id));
  const filledCount = coloredVertices.filter((v) => v.status === 'FILLED').length;
  const unfilledCount = coloredVertices.length - filledCount;

  const staffWorkload = eligiblePool.map((s) => {
    const list = staffAssignments.get(s.staff_id) || [];
    return {
      ...s,
      assignedCount: list.length,
      color: getStaffColor(s.staff_id, staffIndexMap),
      shifts: list,
    };
  });

  return {
    profession: graph.profession,
    vertices: coloredVertices,
    sortedVertices: sortedVertices.map((v) => coloredVerticesMap.get(v.id)),
    edges: graph.edges,
    adjacency: graph.adjacency,
    stats: {
      ...graph.stats,
      filledCount,
      unfilledCount,
      fillRate:
        coloredVertices.length > 0
          ? Number(((filledCount / coloredVertices.length) * 100).toFixed(1))
          : 0,
    },
    staffWorkload,
    traceSteps,
  };
}

/**
 * Menjalankan Greedy Coloring untuk kedua graf (Dokter dan Perawat) secara terpisah.
 */
export function runAllGreedyColoring({
  doctorGraph,
  nurseGraph,
  staff,
  qualifications,
  availability,
  rulesMap,
}) {
  const doctorResult = runGreedyColoringForGraph({
    graph: doctorGraph,
    staff,
    qualifications,
    availability,
    rulesMap,
  });

  const nurseResult = runGreedyColoringForGraph({
    graph: nurseGraph,
    staff,
    qualifications,
    availability,
    rulesMap,
  });

  const totalSlots = doctorResult.vertices.length + nurseResult.vertices.length;
  const totalFilled = doctorResult.stats.filledCount + nurseResult.stats.filledCount;
  const totalUnfilled = doctorResult.stats.unfilledCount + nurseResult.stats.unfilledCount;

  return {
    doctorResult,
    nurseResult,
    allAssignments: [...doctorResult.vertices, ...nurseResult.vertices],
    summary: {
      totalSlots,
      totalFilled,
      totalUnfilled,
      fillRate: totalSlots > 0 ? Number(((totalFilled / totalSlots) * 100).toFixed(1)) : 0,
    },
  };
}
