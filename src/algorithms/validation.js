import { getMaxConsecutiveDays, getRestGapHours } from '../utils/timeUtils.js';

/**
 * Memvalidasi seluruh hasil penjadwalan terhadap seluruh constraint dataset.
 * Mengembalikan status PASS / FAIL untuk setiap kategori pemeriksaan beserta detail pelanggaran.
 */
export function validateSchedule({
  assignments,
  staff,
  qualifications,
  availability,
  rulesMap = {},
}) {
  const globalMaxShifts = Number(rulesMap.max_shifts_per_week ?? 5);
  const globalMinRest = Number(rulesMap.min_rest_hours ?? 11);
  const globalMaxConsec = Number(rulesMap.max_consecutive_days ?? 5);

  const staffMap = new Map(staff.map((s) => [s.staff_id, s]));

  const qualMap = new Map();
  for (const q of qualifications) {
    if (!qualMap.has(q.staff_id)) {
      qualMap.set(q.staff_id, new Set());
    }
    qualMap.get(q.staff_id).add(q.unit);
  }

  const availMap = new Map();
  for (const a of availability) {
    availMap.set(`${a.staff_id}|${a.date}|${a.shift_id}`, a);
  }

  const overlapViolations = [];
  const restViolations = [];
  const availabilityViolations = [];
  const qualificationViolations = [];
  const maxShiftViolations = [];
  const maxConsecutiveViolations = [];
  const unfilledPositions = [];

  const byStaff = new Map();

  for (const item of assignments) {
    if (item.status !== 'FILLED' || !item.assignedStaffId) {
      unfilledPositions.push({
        vertexId: item.id,
        label: item.label,
        date: item.date,
        unit: item.unit,
        shift_name: item.shift_name,
        profession: item.profession,
      });
      continue;
    }

    const s = staffMap.get(item.assignedStaffId);
    if (!s) {
      qualificationViolations.push({
        vertexId: item.id,
        staffId: item.assignedStaffId,
        reason: 'ID staf tidak ditemukan pada staff.csv.',
      });
      continue;
    }

    if (s.profession !== item.profession) {
      qualificationViolations.push({
        vertexId: item.id,
        staffId: s.staff_id,
        staffName: s.staff_name,
        reason: `Profesi ${s.profession} tidak sesuai dengan kebutuhan ${item.profession}.`,
      });
    }

    const units = qualMap.get(s.staff_id);
    if (!units || !units.has(item.unit)) {
      qualificationViolations.push({
        vertexId: item.id,
        staffId: s.staff_id,
        staffName: s.staff_name,
        reason: `Staf tidak memiliki kualifikasi untuk unit ${item.unit}.`,
      });
    }

    const avail = availMap.get(`${s.staff_id}|${item.date}|${item.shift_id}`);
    if (!avail || !avail.is_available) {
      availabilityViolations.push({
        vertexId: item.id,
        staffId: s.staff_id,
        staffName: s.staff_name,
        date: item.date,
        shift_id: item.shift_id,
        reason: avail ? `Tidak tersedia (${avail.note || 'is_available=False'})` : 'Data availability tidak ditemukan.',
      });
    }

    if (!byStaff.has(s.staff_id)) {
      byStaff.set(s.staff_id, []);
    }
    byStaff.get(s.staff_id).push(item);
  }

  for (const [staffId, list] of byStaff.entries()) {
    const s = staffMap.get(staffId);
    const maxShifts = Math.min(s.max_shifts_per_week || globalMaxShifts, globalMaxShifts);
    const minRest = Math.max(s.min_rest_hours || globalMinRest, globalMinRest);
    const maxConsec = Math.min(s.max_consecutive_days || globalMaxConsec, globalMaxConsec);

    if (list.length > maxShifts) {
      maxShiftViolations.push({
        staffId,
        staffName: s.staff_name,
        assignedCount: list.length,
        limit: maxShifts,
        reason: `Ditugaskan ${list.length} shift, melebihi batas maksimal ${maxShifts} shift/minggu.`,
      });
    }

    const consecutive = getMaxConsecutiveDays(list.map((i) => i.date));
    if (consecutive > maxConsec) {
      maxConsecutiveViolations.push({
        staffId,
        staffName: s.staff_name,
        consecutiveDays: consecutive,
        limit: maxConsec,
        reason: `Bekerja ${consecutive} hari berturut-turut, melebihi batas maksimal ${maxConsec} hari.`,
      });
    }

    const sorted = [...list].sort((a, b) => a.window.startMs - b.window.startMs);
    for (let i = 0; i < sorted.length - 1; i += 1) {
      const curr = sorted[i];
      const next = sorted[i + 1];
      const gap = getRestGapHours(curr.window, next.window);
      if (gap < 0) {
        overlapViolations.push({
          staffId,
          staffName: s.staff_name,
          shiftA: curr.label,
          shiftB: next.label,
          gapHours: gap,
          reason: `Jadwal bertumpang tindih antara ${curr.shortLabel} (${curr.date}) dan ${next.shortLabel} (${next.date}).`,
        });
      } else if (gap < minRest) {
        restViolations.push({
          staffId,
          staffName: s.staff_name,
          shiftA: curr.label,
          shiftB: next.label,
          gapHours: gap,
          minRest,
          reason: `Jeda istirahat ${gap} jam (< ${minRest} jam) antara ${curr.shortLabel} dan ${next.shortLabel}.`,
        });
      }
    }
  }

  const checks = [
    {
      id: 'overlap',
      title: 'Konflik Jadwal (Overlap Shift)',
      status: overlapViolations.length === 0 ? 'PASS' : 'FAIL',
      violations: overlapViolations,
      description: 'Memastikan tidak ada staf yang ditugaskan pada dua shift yang waktunya bertabrakan.',
    },
    {
      id: 'availability',
      title: 'Ketersediaan Staf (Availability)',
      status: availabilityViolations.length === 0 ? 'PASS' : 'FAIL',
      violations: availabilityViolations,
      description: 'Memastikan seluruh penugasan sesuai dengan status is_available = True pada availability.csv.',
    },
    {
      id: 'qualification',
      title: 'Kualifikasi Unit & Profesi',
      status: qualificationViolations.length === 0 ? 'PASS' : 'FAIL',
      violations: qualificationViolations,
      description: 'Memastikan profesi dan unit tugas staf terdaftar pada staff_qualifications.csv.',
    },
    {
      id: 'min_rest',
      title: `Minimal Waktu Istirahat (${globalMinRest} Jam)`,
      status: restViolations.length === 0 ? 'PASS' : 'FAIL',
      violations: restViolations,
      description: 'Memastikan jeda antarshift setiap staf memenuhi batas minimal istirahat termasuk pergantian hari shift malam.',
    },
    {
      id: 'max_shifts',
      title: `Maksimal ${globalMaxShifts} Shift per Minggu`,
      status: maxShiftViolations.length === 0 ? 'PASS' : 'FAIL',
      violations: maxShiftViolations,
      description: 'Memastikan total shift setiap staf dalam periode 7 hari tidak melebihi batas maksimal.',
    },
    {
      id: 'max_consecutive',
      title: `Maksimal ${globalMaxConsec} Hari Kerja Berturut-turut`,
      status: maxConsecutiveViolations.length === 0 ? 'PASS' : 'FAIL',
      violations: maxConsecutiveViolations,
      description: 'Memastikan tidak ada staf yang bekerja lebih dari 5 hari berturut-turut tanpa hari libur.',
    },
  ];

  const totalViolations = checks.reduce((sum, c) => sum + c.violations.length, 0);

  return {
    overallStatus: totalViolations === 0 ? 'PASS' : 'FAIL',
    totalViolations,
    checks,
    unfilledPositions,
  };
}
