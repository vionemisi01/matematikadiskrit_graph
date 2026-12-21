import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { getStaffColor } from '../algorithms/greedyColoring.js';
import { formatDateIndo } from '../utils/timeUtils.js';

export default function QualificationsPage({
  staff,
  qualifications,
  availability = [],
  simulationResult = null,
}) {
  const [professionFilter, setProfessionFilter] = useState('ALL');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [expandedStaffId, setExpandedStaffId] = useState(null);

  const staffRows = useMemo(() => {
    const qualByStaff = new Map();
    for (const q of qualifications) {
      if (!qualByStaff.has(q.staff_id)) {
        qualByStaff.set(q.staff_id, []);
      }
      qualByStaff.get(q.staff_id).push(q);
    }

    const availByStaff = new Map();
    for (const a of availability) {
      if (!availByStaff.has(a.staff_id)) {
        availByStaff.set(a.staff_id, { available: 0, total: 0 });
      }
      const entry = availByStaff.get(a.staff_id);
      entry.total += 1;
      if (a.is_available) entry.available += 1;
    }

    const workloadByStaff = new Map();
    if (simulationResult) {
      for (const w of [
        ...simulationResult.doctorResult.staffWorkload,
        ...simulationResult.nurseResult.staffWorkload,
      ]) {
        workloadByStaff.set(w.staff_id, w);
      }
    }

    const doctorList = staff
      .filter((s) => s.profession === 'Dokter')
      .sort((a, b) => a.staff_id.localeCompare(b.staff_id));
    const nurseList = staff
      .filter((s) => s.profession === 'Perawat')
      .sort((a, b) => a.staff_id.localeCompare(b.staff_id));

    const doctorIndexMap = new Map(doctorList.map((s, idx) => [s.staff_id, idx]));
    const nurseIndexMap = new Map(nurseList.map((s, idx) => [s.staff_id, idx]));

    return staff.map((s) => {
      const units = (qualByStaff.get(s.staff_id) || []).sort((a, b) =>
        a.is_primary === b.is_primary ? a.unit.localeCompare(b.unit) : a.is_primary ? -1 : 1
      );
      const avail = availByStaff.get(s.staff_id) || { available: 0, total: 21 };
      const workload = workloadByStaff.get(s.staff_id);
      const idxMap = s.profession === 'Dokter' ? doctorIndexMap : nurseIndexMap;
      const color = workload ? workload.color : getStaffColor(s.staff_id, idxMap);

      return {
        ...s,
        units,
        availCount: avail.available,
        availTotal: avail.total,
        assignedCount: workload ? workload.assignedCount : 0,
        assignedShifts: workload ? workload.shifts : [],
        color,
      };
    });
  }, [staff, qualifications, availability, simulationResult]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staffRows.filter((item) => {
      if (professionFilter !== 'ALL' && item.profession !== professionFilter) return false;
      if (
        unitFilter !== 'ALL' &&
        !item.units.some((u) => u.unit === unitFilter)
      ) {
        return false;
      }
      if (
        q &&
        !item.staff_name.toLowerCase().includes(q) &&
        !item.staff_id.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [staffRows, professionFilter, unitFilter, search]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Kualifikasi &amp; Kesiapan Staf</div>
          <div className="card-desc">
            Menampilkan {filtered.length} dari {staffRows.length} staf medis beserta unit layanan, ketersediaan, dan penugasan
          </div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-group" style={{ flex: '1 1 220px' }}>
          <label>Cari Nama / Kode Staf</label>
          <input
            type="text"
            className="input"
            placeholder="Contoh: Dokter 01 atau D001..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>Profesi</label>
          <select
            className="select"
            value={professionFilter}
            onChange={(e) => setProfessionFilter(e.target.value)}
          >
            <option value="ALL">Semua Profesi</option>
            <option value="Dokter">Dokter</option>
            <option value="Perawat">Perawat</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Unit Layanan</label>
          <select
            className="select"
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
          >
            <option value="ALL">Semua Unit</option>
            <option value="IGD">IGD</option>
            <option value="ICU">ICU</option>
            <option value="Rawat Inap">Rawat Inap</option>
          </select>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>STAF</th>
              <th>PROFESI</th>
              <th>KUALIFIKASI UNIT</th>
              <th>MAKS SHIFT</th>
              <th>MAKS BERTURUT</th>
              <th>MIN ISTIRAHAT</th>
              <th>KETERSEDIAAN</th>
              <th>PENUGASAN</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const isExpanded = expandedStaffId === item.staff_id;
              return (
                <Fragment key={item.staff_id}>
                  <tr>
                    <td>
                      <div className="staff-cell">
                        <span className="color-dot" style={{ background: item.color }} />
                        <div>
                          <div style={{ fontWeight: 600, lineHeight: 1.25 }}>
                            {item.staff_name}
                          </div>
                          <div
                            className="mono"
                            style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}
                          >
                            {item.staff_id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          item.profession === 'Dokter' ? 'badge-blue' : 'badge-green'
                        }`}
                      >
                        {item.profession}
                      </span>
                    </td>
                    <td>
                      <div className="unit-badge-row">
                        {item.units.map((u) => (
                          <span
                            key={u.unit}
                            className={`badge ${u.is_primary ? 'badge-blue' : 'badge-slate'}`}
                          >
                            {u.unit}
                            {u.is_primary ? ' (Utama)' : ''}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{item.max_shifts_per_week} / mgg</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{item.max_consecutive_days} hari</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{item.min_rest_hours} jam</td>
                    <td>
                      <span
                        className={`badge ${
                          item.availCount > 0 ? 'badge-green' : 'badge-red'
                        }`}
                      >
                        {item.availCount}/{item.availTotal} tersedia
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="chevron-btn"
                        onClick={() =>
                          setExpandedStaffId(isExpanded ? null : item.staff_id)
                        }
                        title="Lihat detail penugasan"
                      >
                        <span style={{ fontWeight: 600 }}>
                          {item.assignedCount} / {item.max_shifts_per_week}
                        </span>
                        {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                      </button>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr className="detail-drawer-row">
                      <td colSpan={8}>
                        <div style={{ padding: '6px 4px' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: 6 }}>
                            Rincian Penugasan — {item.staff_name}
                          </div>
                          {item.assignedShifts.length === 0 ? (
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                              {simulationResult
                                ? 'Belum ada shift yang ditugaskan kepada staf ini.'
                                : 'Jadwal belum dibuat. Klik "Buat Jadwal Otomatis" untuk melihat rincian shift.'}
                            </div>
                          ) : (
                            <div className="unit-badge-row">
                              {item.assignedShifts
                                .slice()
                                .sort((a, b) => a.window.startMs - b.window.startMs)
                                .map((sh) => (
                                  <span key={sh.id} className="badge badge-slate">
                                    {formatDateIndo(sh.date)} • {sh.unit} • {sh.shift_name} ({sh.start_time}–{sh.end_time})
                                  </span>
                                ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  Tidak ada staf yang sesuai dengan filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
