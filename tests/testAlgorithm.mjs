import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import Papa from 'papaparse';
import { buildConflictGraphs } from '../src/algorithms/graphBuilder.js';
import { runAllGreedyColoring } from '../src/algorithms/greedyColoring.js';
import { validateSchedule } from '../src/algorithms/validation.js';

function readCsv(fileName) {
  const filePath = path.resolve('public/data', fileName);
  const content = fs.readFileSync(filePath, 'utf-8');
  const parsed = Papa.parse(content, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  return parsed.data;
}

const staff = readCsv('staff.csv').map((r) => ({
  staff_id: r.staff_id.trim(),
  staff_name: r.staff_name.trim(),
  profession: r.profession.trim(),
  primary_unit: r.primary_unit.trim(),
  max_shifts_per_week: Number(r.max_shifts_per_week),
  max_consecutive_days: Number(r.max_consecutive_days),
  min_rest_hours: Number(r.min_rest_hours),
}));

const qualifications = readCsv('staff_qualifications.csv').map((r) => ({
  staff_id: r.staff_id.trim(),
  unit: r.unit.trim(),
  is_primary: r.is_primary.trim().toLowerCase() === 'true',
}));

const requirements = readCsv('shift_requirements.csv').map((r) => ({
  requirement_id: r.requirement_id.trim(),
  date: r.date.trim(),
  unit: r.unit.trim(),
  shift_id: r.shift_id.trim(),
  shift_name: r.shift_name.trim(),
  start_time: r.start_time.trim(),
  end_time: r.end_time.trim(),
  profession: r.profession.trim(),
  required_count: Number(r.required_count),
}));

const availability = readCsv('availability.csv').map((r) => ({
  staff_id: r.staff_id.trim(),
  date: r.date.trim(),
  shift_id: r.shift_id.trim(),
  is_available: r.is_available.trim().toLowerCase() === 'true',
  note: (r.note || '').trim(),
}));

const rules = readCsv('scheduling_rules.csv');
const rulesMap = rules.reduce((acc, r) => {
  const num = Number(r.value);
  acc[r.rule.trim()] = Number.isFinite(num) ? num : r.value.trim();
  return acc;
}, {});

const { doctorGraph, nurseGraph, totalVertices } = buildConflictGraphs(
  requirements,
  rulesMap.min_rest_hours
);

assert.equal(totalVertices, 189, 'Total vertices must be 189');
assert.equal(doctorGraph.vertices.length, 63, 'Doctor vertices must be 63');
assert.equal(nurseGraph.vertices.length, 126, 'Nurse vertices must be 126');

const coloringResult = runAllGreedyColoring({
  doctorGraph,
  nurseGraph,
  staff,
  qualifications,
  availability,
  rulesMap,
});

const validation = validateSchedule({
  assignments: coloringResult.allAssignments,
  staff,
  qualifications,
  availability,
  rulesMap,
});

console.log('Doctor Graph:', doctorGraph.stats);
console.log('Nurse Graph:', nurseGraph.stats);
console.log('Summary:', coloringResult.summary);
console.log('Validation:', validation.overallStatus, 'Violations:', validation.totalViolations);
for (const c of validation.checks) {
  console.log(` - ${c.title}: ${c.status} (${c.violations.length})`);
}

assert.equal(validation.overallStatus, 'PASS', 'All constraints must PASS');
assert.equal(validation.totalViolations, 0, 'Total constraint violations must be 0');
console.log('ALL ALGORITHM TESTS PASSED!');
