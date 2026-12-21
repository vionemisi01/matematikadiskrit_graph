import { useMemo, useState } from 'react';
import { formatDateIndo } from '../utils/timeUtils.js';

export default function RequirementsPage({ requirements }) {
  const [dateFilter, setDateFilter] = useState('ALL');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [professionFilter, setProfessionFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');

  const dates = useMemo(
    () => Array.from(new Set(requirements.map((r) => r.date))).sort(),
    [requirements]
  );

  const filtered = useMemo(() => {
    return requirements.filter((r) => {
      if (dateFilter !== 'ALL' && r.date !== dateFilter) return false;
      if (unitFilter !== 'ALL' && r.unit !== unitFilter) return false;
      if (professionFilter !== 'ALL' && r.profession !== professionFilter) return false;
      if (shiftFilter !== 'ALL' && r.shift_id !== shiftFilter) return false;
      return true;
    });
  }, [requirements, dateFilter, unitFilter, professionFilter, shiftFilter]);

  const totalSlots = filtered.reduce((sum, r) => sum + r.required_count, 0);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Kebutuhan Shift (shift_requirements.csv)</div>
          <div className="card-desc">
            {filtered.length} baris kebutuhan • Total {totalSlots} posisi penugasan
          </div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-group">
          <label>Tanggal</label>
          <select
            className="select"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="ALL">Semua Tanggal</option>
            {dates.map((d) => (
              <option key={d} value={d}>
                {formatDateIndo(d)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Unit</label>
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
          <label>Shift</label>
          <select
            className="select"
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value)}
          >
            <option value="ALL">Semua Shift</option>
            <option value="PAGI">Pagi (07:00–15:00)</option>
            <option value="SORE">Sore (15:00–23:00)</option>
            <option value="MALAM">Malam (23:00–07:00)</option>
          </select>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Requirement ID</th>
              <th>Tanggal</th>
              <th>Unit</th>
              <th>Shift</th>
              <th>Jam Kerja</th>
              <th>Profesi</th>
              <th>Kebutuhan</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.requirement_id}>
                <td className="mono" style={{ fontSize: '0.78rem' }}>
                  {r.requirement_id}
                </td>
                <td>{formatDateIndo(r.date)}</td>
                <td>{r.unit}</td>
                <td>{r.shift_name}</td>
                <td className="mono">
                  {r.start_time}–{r.end_time}
                  {r.shift_id === 'MALAM' ? ' (+1 hari)' : ''}
                </td>
                <td>
                  <span
                    className={`badge ${r.profession === 'Dokter' ? 'badge-blue' : 'badge-green'}`}
                  >
                    {r.profession}
                  </span>
                </td>
                <td>
                  <strong>{r.required_count}</strong> posisi
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
