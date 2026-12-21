import { useMemo, useState } from 'react';

export default function StaffPage({ staff }) {
  const [professionFilter, setProfessionFilter] = useState('ALL');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((s) => {
      if (professionFilter !== 'ALL' && s.profession !== professionFilter) return false;
      if (unitFilter !== 'ALL' && s.primary_unit !== unitFilter) return false;
      if (
        q &&
        !s.staff_id.toLowerCase().includes(q) &&
        !s.staff_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [staff, professionFilter, unitFilter, search]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Data Tenaga Medis</div>
          <div className="card-desc">
            Menampilkan {filteredStaff.length} dari {staff.length} staf terdaftar
          </div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-group" style={{ flex: '1 1 220px' }}>
          <label>Cari Nama / ID Staf</label>
          <input
            type="text"
            className="input"
            placeholder="Contoh: D001 atau Perawat 05..."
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
          <label>Unit Utama</label>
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
              <th>ID Staf</th>
              <th>Nama Staf</th>
              <th>Profesi</th>
              <th>Unit Utama</th>
            </tr>
          </thead>
          <tbody>
            {filteredStaff.map((s) => (
              <tr key={s.staff_id}>
                <td className="mono">{s.staff_id}</td>
                <td style={{ fontWeight: 600 }}>{s.staff_name}</td>
                <td>
                  <span
                    className={`badge ${s.profession === 'Dokter' ? 'badge-blue' : 'badge-green'}`}
                  >
                    {s.profession}
                  </span>
                </td>
                <td>{s.primary_unit}</td>
              </tr>
            ))}
            {filteredStaff.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  Tidak ada data staf yang cocok dengan filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
