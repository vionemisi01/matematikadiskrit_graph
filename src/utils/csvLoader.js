import Papa from 'papaparse';

const CSV_FILES = {
  staff: '/data/staff.csv',
  qualifications: '/data/staff_qualifications.csv',
  requirements: '/data/shift_requirements.csv',
  availability: '/data/availability.csv',
  rules: '/data/scheduling_rules.csv',
};

function parseBoolean(val) {
  if (typeof val === 'boolean') return val;
  return String(val).trim().toLowerCase() === 'true';
}

function parseNumber(val, fallback = 0) {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
}

async function fetchAndParseCsv(url, label) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Gagal memuat ${label} (${url}): HTTP ${response.status}`);
  }
  const csvText = await response.text();
  if (!csvText.trim()) {
    throw new Error(`File ${label} (${url}) kosong.`);
  }

  return new Promise((resolve, reject) => {
    Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        if (results.errors && results.errors.length > 0) {
          const firstErr = results.errors[0];
          reject(
            new Error(`Error parsing ${label} di baris ${firstErr.row}: ${firstErr.message}`)
          );
          return;
        }
        resolve(results.data);
      },
      error: (err) => {
        reject(new Error(`Gagal mem-parsing ${label}: ${err.message}`));
      },
    });
  });
}

/**
 * Memuat dan menormalisasi seluruh 5 file CSV dataset asli dari /public/data/.
 */
export async function loadHospitalDataset() {
  const [rawStaff, rawQuals, rawReqs, rawAvail, rawRules] = await Promise.all([
    fetchAndParseCsv(CSV_FILES.staff, 'staff.csv'),
    fetchAndParseCsv(CSV_FILES.qualifications, 'staff_qualifications.csv'),
    fetchAndParseCsv(CSV_FILES.requirements, 'shift_requirements.csv'),
    fetchAndParseCsv(CSV_FILES.availability, 'availability.csv'),
    fetchAndParseCsv(CSV_FILES.rules, 'scheduling_rules.csv'),
  ]);

  const staff = rawStaff.map((row) => ({
    staff_id: String(row.staff_id).trim(),
    staff_name: String(row.staff_name).trim(),
    profession: String(row.profession).trim(),
    primary_unit: String(row.primary_unit).trim(),
    max_shifts_per_week: parseNumber(row.max_shifts_per_week, 5),
    max_consecutive_days: parseNumber(row.max_consecutive_days, 5),
    min_rest_hours: parseNumber(row.min_rest_hours, 11),
  }));

  const qualifications = rawQuals.map((row) => ({
    staff_id: String(row.staff_id).trim(),
    unit: String(row.unit).trim(),
    is_primary: parseBoolean(row.is_primary),
  }));

  const requirements = rawReqs.map((row) => ({
    requirement_id: String(row.requirement_id).trim(),
    date: String(row.date).trim(),
    unit: String(row.unit).trim(),
    shift_id: String(row.shift_id).trim(),
    shift_name: String(row.shift_name).trim(),
    start_time: String(row.start_time).trim(),
    end_time: String(row.end_time).trim(),
    profession: String(row.profession).trim(),
    required_count: parseNumber(row.required_count, 1),
  }));

  const availability = rawAvail.map((row) => ({
    staff_id: String(row.staff_id).trim(),
    date: String(row.date).trim(),
    shift_id: String(row.shift_id).trim(),
    is_available: parseBoolean(row.is_available),
    note: String(row.note || '').trim(),
  }));

  const rules = rawRules.map((row) => ({
    rule: String(row.rule).trim(),
    value: String(row.value).trim(),
    description: String(row.description || '').trim(),
  }));

  const rulesMap = rules.reduce((acc, item) => {
    const num = Number(item.value);
    acc[item.rule] = Number.isFinite(num) ? num : item.value;
    return acc;
  }, {});

  return {
    staff,
    qualifications,
    requirements,
    availability,
    rules,
    rulesMap,
  };
}
