import { useMemo, useState } from 'react';

export default function QualificationsPage({ staff, qualifications }) {
  const [professionFilter, setProfessionFilter] = useState('ALL');
  const [unitFilter, setUnitFilter] = useState('ALL');

  const staffMap = useMemo(() => new Map(staff.map((s) => [s.staff_id, s])), [staff]);

  const enriched = useMemo(() => {
    return qualifications
      .map((q) => {
        const s = staffMap.get(q.staff_id);
        return {
          ...q,
          staff_name: s ? s.staff_name : q.staff_id,
          profession: s ? s.profession : '-',
        };
      })
      .filter((item) => {
        if (professionFilter !== 'ALL' && item.profession !== professionFilter) return false;
        if (unitFilter !== 'ALL' && item.unit !== unitFilter) return false;
        return true;
      });
  }, [qualifications, staffMap, professionFilter, unitFilter]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Kualifikasi Unit Staf (staff_qualifications.csv)</div>
          <div className="card-desc">
            Menampilkan {enriched.length} dari {qualifications.length} entri kualifikasi (utama &amp; tambahan)
          </div>
        </div>
      </div>

      <div className="filters-bar">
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
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Staff ID</th>
              <th>Nama Staf</th>
              <th>Profesi</th>
              <th>Unit Kualifikasi</th>
              <th>Jenis Kualifikasi</th>
            </tr>
          </thead>
          <tbody>
            {enriched.map((q, idx) => (
              <tr key={`${q.staff_id}-${q.unit}-${idx}`}>
                <td className="mono">{q.staff_id}</td>
                <td style={{ fontWeight: 600 }}>{q.staff_name}</td>
                <td>
                  <span
                    className={`badge ${q.profession === 'Dokter' ? 'badge-blue' : 'badge-green'}`}
                  >
                    {q.profession}
                  </span>
                </td>
                <td>{q.unit}</td>
                <td>
                  {q.is_primary ? (
                    <span className="badge badge-blue">Kualifikasi Utama</span>
                  ) : (
                    <span className="badge badge-slate">Kualifikasi Tambahan</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
