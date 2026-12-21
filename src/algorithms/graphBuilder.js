import { getRestGapHours, parseShiftWindow, shiftsConflict } from '../utils/timeUtils.js';

/**
 * Mengembangkan baris shift_requirements menjadi daftar vertex individual.
 * Setiap vertex merepresentasikan satu posisi penugasan (1 slot).
 */
export function expandRequirementsToVertices(requirements) {
  const vertices = [];

  for (const req of requirements) {
    const count = Math.max(1, Number(req.required_count) || 1);
    const window = parseShiftWindow(req.date, req.start_time, req.end_time);

    for (let slot = 1; slot <= count; slot += 1) {
      vertices.push({
        id: `${req.requirement_id}-S${slot}`,
        requirement_id: req.requirement_id,
        date: req.date,
        unit: req.unit,
        shift_id: req.shift_id,
        shift_name: req.shift_name,
        start_time: req.start_time,
        end_time: req.end_time,
        profession: req.profession,
        slot,
        required_count: count,
        window,
        label: `${req.profession} – ${req.unit} – ${req.date} – ${req.shift_name} – Slot ${slot}`,
        shortLabel: `${req.unit} • ${req.shift_name} • S${slot}`,
      });
    }
  }

  return vertices;
}

/**
 * Membentuk edge konflik untuk sekumpulan vertex dalam satu profesi.
 * Dua vertex terhubung jika waktunya bertumpang tindih atau jeda istirahat < minRestHours.
 */
export function buildEdgesForVertices(vertices, minRestHours = 11) {
  const edges = [];
  const adjacency = {};

  for (const v of vertices) {
    adjacency[v.id] = [];
  }

  for (let i = 0; i < vertices.length; i += 1) {
    const vA = vertices[i];
    for (let j = i + 1; j < vertices.length; j += 1) {
      const vB = vertices[j];
      if (shiftsConflict(vA.window, vB.window, minRestHours)) {
        const gapHours = getRestGapHours(vA.window, vB.window);
        const reason = gapHours < 0 ? 'overlap' : 'min_rest';
        edges.push({
          id: `${vA.id}__${vB.id}`,
          source: vA.id,
          target: vB.id,
          reason,
          gapHours,
        });
        adjacency[vA.id].push(vB.id);
        adjacency[vB.id].push(vA.id);
      }
    }
  }

  const enrichedVertices = vertices.map((v) => ({
    ...v,
    degree: adjacency[v.id].length,
  }));

  const degrees = enrichedVertices.map((v) => v.degree);
  const maxDegree = degrees.length ? Math.max(...degrees) : 0;
  const minDegree = degrees.length ? Math.min(...degrees) : 0;
  const avgDegree = degrees.length
    ? Number((degrees.reduce((sum, d) => sum + d, 0) / degrees.length).toFixed(2))
    : 0;

  return {
    vertices: enrichedVertices,
    edges,
    adjacency,
    minRestHours,
    stats: {
      vertexCount: enrichedVertices.length,
      edgeCount: edges.length,
      maxDegree,
      minDegree,
      avgDegree,
    },
  };
}

/**
 * Membangun dua conflict graph terpisah:
 * 1. Graf penugasan Dokter
 * 2. Graf penugasan Perawat
 */
export function buildConflictGraphs(requirements, minRestHours = 11) {
  const allVertices = expandRequirementsToVertices(requirements);
  const doctorVertices = allVertices.filter((v) => v.profession === 'Dokter');
  const nurseVertices = allVertices.filter((v) => v.profession === 'Perawat');

  const doctorGraph = {
    profession: 'Dokter',
    ...buildEdgesForVertices(doctorVertices, minRestHours),
  };

  const nurseGraph = {
    profession: 'Perawat',
    ...buildEdgesForVertices(nurseVertices, minRestHours),
  };

  return {
    doctorGraph,
    nurseGraph,
    totalVertices: allVertices.length,
  };
}
