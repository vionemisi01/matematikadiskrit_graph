import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Play,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
} from 'lucide-react';

export default function OverviewPage({
  dataset,
  graphs,
  simulationResult,
  validationResult,
  isSimulating,
  onNavigate,
  onRunSimulation,
  onResetSimulation,
}) {
  const { staff, requirements } = dataset;
  const totalStaff = staff.length;
  const totalDoctors = staff.filter((s) => s.profession === 'Dokter').length;
  const totalNurses = staff.filter((s) => s.profession === 'Perawat').length;
  const totalPositions = requirements.reduce((sum, r) => sum + r.required_count, 0);

  const filledPositions = simulationResult ? simulationResult.summary.totalFilled : 0;
  const unfilledPositions = simulationResult
    ? simulationResult.summary.totalUnfilled
    : totalPositions;
  const fillRate = simulationResult ? simulationResult.summary.fillRate : 0;

  const units = ['IGD', 'ICU', 'Rawat Inap'];
  const unitSummary = units.map((unit) => {
    const unitReqs = requirements.filter((r) => r.unit === unit);
    const needed = unitReqs.reduce((sum, r) => sum + r.required_count, 0);
    const doctorNeeded = unitReqs
      .filter((r) => r.profession === 'Dokter')
      .reduce((sum, r) => sum + r.required_count, 0);
    const nurseNeeded = unitReqs
      .filter((r) => r.profession === 'Perawat')
      .reduce((sum, r) => sum + r.required_count, 0);

    const assignedInUnit = simulationResult
      ? simulationResult.allAssignments.filter(
          (a) => a.unit === unit && a.status === 'FILLED'
        ).length
      : 0;

    return { unit, needed, doctorNeeded, nurseNeeded, assignedInUnit };
  });

  const doctorDistribution = simulationResult
    ? simulationResult.doctorResult.staffWorkload
    : [];
  const nurseDistribution = simulationResult
    ? simulationResult.nurseResult.staffWorkload
    : [];

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Staf</div>
            <div className="stat-value">{totalStaff}</div>
            <div className="stat-sub">
              {totalDoctors} Dokter • {totalNurses} Perawat
            </div>
          </div>
          <div className="stat-icon blue">
            <Users size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Kebutuhan Shift</div>
            <div className="stat-value">{totalPositions}</div>
            <div className="stat-sub">
              {graphs.doctorGraph.stats.vertexCount} Dokter • {graphs.nurseGraph.stats.vertexCount} Perawat
            </div>
          </div>
          <div className="stat-icon blue">
            <ClipboardList size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Posisi Terisi</div>
            <div className="stat-value">{filledPositions}</div>
            <div className="stat-sub">Keterisian: {fillRate}%</div>
          </div>
          <div className="stat-icon green">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Belum Terisi</div>
            <div className="stat-value">{unfilledPositions}</div>
            <div className="stat-sub">
              {simulationResult
                ? unfilledPositions === 0
                  ? 'Semua posisi terpenuhi'
                  : 'Perlu penyesuaian manual'
                : 'Menunggu penyusunan jadwal'}
            </div>
          </div>
          <div className={`stat-icon ${unfilledPositions > 0 ? 'amber' : 'green'}`}>
            <AlertCircle size={20} />
          </div>
        </div>
      </div>

      <div
        className={`alert ${
          !simulationResult
            ? 'alert-info'
            : validationResult?.overallStatus === 'PASS'
            ? 'alert-success'
            : 'alert-danger'
        }`}
        style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}
      >
        <div>
          {!simulationResult ? (
            <>
              <strong>Jadwal belum disusun.</strong> Klik tombol di samping untuk menyusun jadwal otomatis sesuai ketersediaan, kualifikasi unit, dan waktu istirahat staf.
            </>
          ) : validationResult?.overallStatus === 'PASS' ? (
            <>
              <strong>Jadwal siap dipakai.</strong> {filledPositions} dari {totalPositions} posisi berhasil terisi tanpa bentrok jam kerja maupun pelanggaran istirahat.
            </>
          ) : (
            <>
              <strong>Perlu pemeriksaan.</strong> Ditemukan {validationResult?.totalViolations || 0} bentrok pada jadwal. Silakan periksa halaman Cek Aturan &amp; Bentrok.
            </>
          )}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onRunSimulation}
            disabled={isSimulating}
          >
            <Play size={15} />
            {isSimulating ? 'Menyusun...' : simulationResult ? 'Susun Ulang Jadwal' : 'Buat Jadwal Otomatis'}
          </button>
          {simulationResult && (
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={onResetSimulation}
              disabled={isSimulating}
            >
              <RotateCcw size={15} />
              Atur Ulang
            </button>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Ringkasan Kebutuhan &amp; Keterisian per Unit</div>
              <div className="card-desc">Periode 4–10 Januari 2027 (Pagi, Sore, Malam)</div>
            </div>
          </div>

          {unitSummary.map((u) => {
            const pct = u.needed > 0 ? Math.round((u.assignedInUnit / u.needed) * 100) : 0;
            return (
              <div key={u.unit} className="bar-row">
                <div className="bar-meta">
                  <span>
                    {u.unit}{' '}
                    <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                      ({u.doctorNeeded} Dokter + {u.nurseNeeded} Perawat)
                    </span>
                  </span>
                  <span>
                    {u.assignedInUnit} / {u.needed} ({pct}%)
                  </span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}

          <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onNavigate('schedule')}
            >
              Buka Tabel Jadwal
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('validation')}
            >
              <ShieldCheck size={15} />
              Cek Aturan &amp; Bentrok
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('graph')}
            >
              Lihat Peta Bentrok Shift
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Status Kesiapan Jadwal</div>
              <div className="card-desc">Ringkasan pemeriksaan kelayakan penugasan</div>
            </div>
            <ShieldCheck size={18} color="var(--accent-green)" />
          </div>
          {!validationResult ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              Buat jadwal otomatis terlebih dahulu untuk melihat status kesiapan dan hasil pengecekan bentrok jam kerja.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {validationResult.checks.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: 'var(--bg-subtle)',
                    fontSize: '0.84rem',
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{c.title}</span>
                  <span
                    className={`badge ${c.status === 'PASS' ? 'badge-green' : 'badge-red'}`}
                  >
                    {c.status === 'PASS' ? 'Aman' : `${c.violations.length} Temuan`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Distribusi Penugasan Dokter (15 Staf)</div>
              <div className="card-desc">Jumlah shift yang ditugaskan selama 7 hari</div>
            </div>
            <Stethoscope size={18} color="var(--primary)" />
          </div>
          {!simulationResult ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              Buat jadwal untuk melihat pembagian shift setiap dokter.
            </p>
          ) : (
            doctorDistribution.map((d) => (
              <div key={d.staff_id} className="bar-row" style={{ marginBottom: 8 }}>
                <div className="bar-meta" style={{ fontSize: '0.8rem' }}>
                  <span>
                    <span className="mono">{d.staff_id}</span> — {d.staff_name} ({d.primary_unit})
                  </span>
                  <span>{d.assignedCount} shift</span>
                </div>
                <div className="bar-track" style={{ height: 8 }}>
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.min(100, (d.assignedCount / d.max_shifts_per_week) * 100)}%`,
                      background: d.color,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Distribusi Penugasan Perawat (30 Staf)</div>
              <div className="card-desc">Jumlah shift yang ditugaskan selama 7 hari</div>
            </div>
            <UserCheck size={18} color="var(--accent-green)" />
          </div>
          {!simulationResult ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              Buat jadwal untuk melihat pembagian shift setiap perawat.
            </p>
          ) : (
            <div style={{ maxHeight: 420, overflowY: 'auto', paddingRight: 6 }}>
              {nurseDistribution.map((n) => (
                <div key={n.staff_id} className="bar-row" style={{ marginBottom: 8 }}>
                  <div className="bar-meta" style={{ fontSize: '0.8rem' }}>
                    <span>
                      <span className="mono">{n.staff_id}</span> — {n.staff_name} ({n.primary_unit})
                    </span>
                    <span>{n.assignedCount} shift</span>
                  </div>
                  <div className="bar-track" style={{ height: 8 }}>
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.min(100, (n.assignedCount / n.max_shifts_per_week) * 100)}%`,
                        background: n.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
