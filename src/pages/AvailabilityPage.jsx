import { useMemo, useState } from 'react';
import { formatDateIndo } from '../utils/timeUtils.js';

const PAGE_SIZE = 30;

function cleanNote(note) {
  if (!note) return '-';
  const cleaned = note.replace(/\s*\((?:data\s+)?(?:sintetis|sintesis|synthetic)\)/gi, '').trim();
  return cleaned || '-';
}

export default function AvailabilityPage({ staff, availability }) {
  const [dateFilter, setDateFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');
  const [staffFilter, setStaffFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const staffMap = useMemo(() => new Map(staff.map((s) => [s.staff_id, s])), [staff]);
  const dates = useMemo(
    () => Array.from(new Set(availability.map((a) => a.date))).sort(),
    [availability]
  );

  const filtered = useMemo(() => {
    return availability.filter((a) => {
      if (dateFilter !== 'ALL' && a.date !== dateFilter) return false;
      if (shiftFilter !== 'ALL' && a.shift_id !== shiftFilter) return false;
      if (staffFilter !== 'ALL' && a.staff_id !== staffFilter) return false;
      if (statusFilter === 'AVAILABLE' && !a.is_available) return false;
      if (statusFilter === 'UNAVAILABLE' && a.is_available) return false;
      return true;
    });
  }, [availability, dateFilter, shiftFilter, staffFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Ketersediaan Staf</div>
          <div className="card-desc">
            Menampilkan {filtered.length} dari {availability.length} catatan ketersediaan staf
          </div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-group">
          <label>Tanggal</label>
          <select className="select" value={dateFilter} onChange={handleFilterChange(setDateFilter)}>
            <option value="ALL">Semua Tanggal</option>
            {dates.map((d) => (
              <option key={d} value={d}>
                {formatDateIndo(d)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Shift</label>
          <select
            className="select"
            value={shiftFilter}
            onChange={handleFilterChange(setShiftFilter)}
          >
            <option value="ALL">Semua Shift</option>
            <option value="PAGI">Pagi</option>
            <option value="SORE">Sore</option>
            <option value="MALAM">Malam</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Staf</label>
          <select
            className="select"
            value={staffFilter}
            onChange={handleFilterChange(setStaffFilter)}
          >
            <option value="ALL">Semua Staf</option>
            {staff.map((s) => (
              <option key={s.staff_id} value={s.staff_id}>
                {s.staff_name} ({s.staff_id})
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Status</label>
          <select
            className="select"
            value={statusFilter}
            onChange={handleFilterChange(setStatusFilter)}
          >
            <option value="ALL">Semua Status</option>
            <option value="AVAILABLE">Tersedia</option>
            <option value="UNAVAILABLE">Tidak Tersedia</option>
          </select>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>STAF</th>
              <th>TANGGAL</th>
              <th>SHIFT</th>
              <th>STATUS</th>
              <th>CATATAN</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((a, idx) => {
              const s = staffMap.get(a.staff_id);
              return (
                <tr key={`${a.staff_id}-${a.date}-${a.shift_id}-${idx}`}>
                  <td>
                    <div style={{ fontWeight: 600, lineHeight: 1.25 }}>
                      {s ? s.staff_name : a.staff_id}
                    </div>
                    <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {a.staff_id}
                    </div>
                  </td>
                  <td>{formatDateIndo(a.date)}</td>
                  <td>{a.shift_id}</td>
                  <td>
                    {a.is_available ? (
                      <span className="badge badge-green">Tersedia</span>
                    ) : (
                      <span className="badge badge-red">Tidak Tersedia</span>
                    )}
                  </td>
                  <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {cleanNote(a.note)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <span>
          Halaman {safePage} dari {totalPages} ({filtered.length} baris)
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Sebelumnya
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>
  );
}
