import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Play,
  Stethoscope,
  UserCheck,
  Users,
} from 'lucide-react';

export default function OverviewPage({
  dataset,
  graphs,
  simulationResult,
  onNavigate,
  onRunSimulation,
}) {
  const { staff, requirements, rules } = dataset;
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
      {!simulationResult && (
        <div className="alert alert-info" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <strong>Simulasi belum dijalankan.</strong> Dataset asli sudah dimuat (189 posisi penugasan). Jalankan algoritma Graph Greedy untuk mengisi jadwal dan mewarnai graf.
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onRunSimulation}>
            <Play size={15} />
            Jalankan Algoritma Greedy
          </button>
        </div>
      )}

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
            <div className="stat-label">Kebutuhan Posisi</div>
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
              {simulationResult ? 'Status Unfilled' : 'Menunggu simulasi'}
            </div>
          </div>
          <div className={`stat-icon ${unfilledPositions > 0 ? 'amber' : 'green'}`}>
            <AlertCircle size={20} />
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Ringkasan Kebutuhan & Keterisian per Unit</div>
              <div className="card-desc">Periode 4–10 Januari 2027 (3 Shift/Hari)</div>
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
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('graph')}
            >
              Lihat Visualisasi Graph
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('schedule')}
            >
              Lihat Hasil Penjadwalan
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Parameter & Aturan Penjadwalan</div>
              <div className="card-desc">Dibaca langsung dari scheduling_rules.csv</div>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Aturan</th>
                  <th>Nilai</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => (
                  <tr key={r.rule}>
                    <td className="mono" style={{ fontSize: '0.78rem' }}>
                      {r.rule}
                    </td>
                    <td>
                      <span className="badge badge-blue">{r.value}</span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {r.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Distribusi Penugasan Dokter (15 Staf)</div>
              <div className="card-desc">Jumlah shift per dokter (maks. 5 shift/minggu)</div>
            </div>
            <Stethoscope size={18} color="var(--primary)" />
          </div>
          {!simulationResult ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              Jalankan simulasi untuk melihat distribusi penugasan dokter.
            </p>
          ) : (
            doctorDistribution.map((d) => (
              <div key={d.staff_id} className="bar-row" style={{ marginBottom: 8 }}>
                <div className="bar-meta" style={{ fontSize: '0.8rem' }}>
                  <span>
                    <span className="mono">{d.staff_id}</span> — {d.staff_name} ({d.primary_unit})
                  </span>
                  <span>
                    {d.assignedCount} / {d.max_shifts_per_week} shift
                  </span>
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
              <div className="card-desc">Ringkasan beban shift perawat</div>
            </div>
            <UserCheck size={18} color="var(--accent-green)" />
          </div>
          {!simulationResult ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              Jalankan simulasi untuk melihat distribusi penugasan perawat.
            </p>
          ) : (
            <div style={{ maxHeight: 420, overflowY: 'auto', paddingRight: 6 }}>
              {nurseDistribution.map((n) => (
                <div key={n.staff_id} className="bar-row" style={{ marginBottom: 8 }}>
                  <div className="bar-meta" style={{ fontSize: '0.8rem' }}>
                    <span>
                      <span className="mono">{n.staff_id}</span> — {n.staff_name} ({n.primary_unit})
                    </span>
                    <span>
                      {n.assignedCount} / {n.max_shifts_per_week} shift
                    </span>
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
