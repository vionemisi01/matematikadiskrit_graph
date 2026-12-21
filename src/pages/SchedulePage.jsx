import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { formatDateIndo } from '../utils/timeUtils.js';

export default function SchedulePage({ simulationResult }) {
  const [activeTab, setActiveTab] = useState('Dokter');
  const [dateFilter, setDateFilter] = useState('ALL');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const allAssignments = simulationResult ? simulationResult.allAssignments : [];

  const dates = useMemo(
    () => Array.from(new Set(allAssignments.map((a) => a.date))).sort(),
    [allAssignments]
  );

  const filteredAssignments = useMemo(() => {
    if (activeTab === 'Rekap') return [];
    return allAssignments.filter((a) => {
      if (a.profession !== activeTab) return false;
      if (dateFilter !== 'ALL' && a.date !== dateFilter) return false;
      if (unitFilter !== 'ALL' && a.unit !== unitFilter) return false;
      if (shiftFilter !== 'ALL' && a.shift_id !== shiftFilter) return false;
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      return true;
    });
  }, [allAssignments, activeTab, dateFilter, unitFilter, shiftFilter, statusFilter]);

  const workloadList = useMemo(() => {
    if (!simulationResult) return [];
    return [
      ...simulationResult.doctorResult.staffWorkload,
      ...simulationResult.nurseResult.staffWorkload,
    ];
  }, [simulationResult]);

  const handleExportSchedule = () => {
    if (!simulationResult) return;
    const headers = [
      'kode_posisi',
      'tanggal',
      'unit',
      'shift',
      'jam_mulai',
      'jam_selesai',
      'profesi',
      'slot',
      'status',
      'id_staf',
      'nama_staf',
    ];

    const rows = allAssignments.map((a) => [
      a.id,
      a.date,
      a.unit,
      a.shift_name,
      a.start_time,
      a.end_time,
      a.profession,
      a.slot,
      a.status === 'FILLED' ? 'Terisi' : 'Belum Terisi',
      a.assignedStaffId || '',
      a.assignedStaffName || '',
    ]);

    const content = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jadwal_shift_rumah_sakit.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!simulationResult) {
    return (
      <div className="card">
        <div className="card-title">Hasil Penjadwalan</div>
        <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: '0.88rem' }}>
          Jadwal belum dibuat. Buka menu <strong>Buat Jadwal Otomatis</strong> untuk menyusun jadwal dokter dan perawat.
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Hasil Penjadwalan Shift</div>
          <div className="card-desc">
            {simulationResult.summary.totalFilled} Terisi • {simulationResult.summary.totalUnfilled} Belum Terisi ({simulationResult.summary.fillRate}%)
          </div>
        </div>
        <button type="button" className="btn btn-success btn-sm" onClick={handleExportSchedule}>
          <Download size={15} />
          Unduh Jadwal
        </button>
      </div>

      <div style={{ marginBottom: 16 }}>
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'Dokter' ? 'active' : ''}`}
            onClick={() => setActiveTab('Dokter')}
          >
            Jadwal Dokter ({simulationResult.doctorResult.vertices.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'Perawat' ? 'active' : ''}`}
            onClick={() => setActiveTab('Perawat')}
          >
            Jadwal Perawat ({simulationResult.nurseResult.vertices.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'Rekap' ? 'active' : ''}`}
            onClick={() => setActiveTab('Rekap')}
          >
            Rekap Shift per Staf ({workloadList.length})
          </button>
        </div>
      </div>

      {activeTab !== 'Rekap' ? (
        <>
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
              <label>Shift</label>
              <select
                className="select"
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
              >
                <option value="ALL">Semua Shift</option>
                <option value="PAGI">Pagi</option>
                <option value="SORE">Sore</option>
                <option value="MALAM">Malam</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Status</label>
              <select
                className="select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">Semua Status</option>
                <option value="FILLED">Terisi</option>
                <option value="UNFILLED">Belum Terisi</option>
              </select>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Unit</th>
                  <th>Shift</th>
                  <th>Slot</th>
                  <th>Staf Ditugaskan</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssignments.map((a) => (
                  <tr key={a.id}>
                    <td>{formatDateIndo(a.date)}</td>
                    <td>{a.unit}</td>
                    <td>
                      {a.shift_name} ({a.start_time}–{a.end_time})
                    </td>
                    <td>Slot {a.slot}</td>
                    <td>
                      {a.assignedStaffId ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <span className="color-dot" style={{ background: a.color }} />
                          <span className="mono">{a.assignedStaffId}</span> — {a.assignedStaffName}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--danger)' }}>Belum ada petugas sesuai</span>
                      )}
                    </td>
                    <td>
                      {a.status === 'FILLED' ? (
                        <span className="badge badge-green">Terisi</span>
                      ) : (
                        <span className="badge badge-red">Belum Terisi</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID Staf</th>
                <th>Nama Staf</th>
                <th>Profesi</th>
                <th>Unit Utama</th>
                <th>Jumlah Shift</th>
              </tr>
            </thead>
            <tbody>
              {workloadList.map((w) => (
                <tr key={w.staff_id}>
                  <td className="mono">{w.staff_id}</td>
                  <td style={{ fontWeight: 600 }}>{w.staff_name}</td>
                  <td>
                    <span
                      className={`badge ${w.profession === 'Dokter' ? 'badge-blue' : 'badge-green'}`}
                    >
                      {w.profession}
                    </span>
                  </td>
                  <td>{w.primary_unit}</td>
                  <td>
                    <strong>{w.assignedCount}</strong> shift
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
