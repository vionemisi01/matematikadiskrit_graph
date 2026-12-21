import { CheckCircle2, XCircle } from 'lucide-react';

export default function ValidationPage({ validationResult }) {
  if (!validationResult) {
    return (
      <div className="card">
        <div className="card-title">Validasi Jadwal</div>
        <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: '0.88rem' }}>
          Simulasi belum dijalankan. Jalankan algoritma Graph Greedy terlebih dahulu untuk melihat laporan validasi seluruh aturan.
        </p>
      </div>
    );
  }

  const isPass = validationResult.overallStatus === 'PASS';

  return (
    <div>
      <div className={`alert ${isPass ? 'alert-success' : 'alert-danger'}`}>
        {isPass ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
        <div>
          <strong>Status Validasi Keseluruhan: {validationResult.overallStatus}</strong> —{' '}
          {isPass
            ? 'Seluruh penugasan memenuhi 100% aturan tanpa pelanggaran constraint.'
            : `Ditemukan ${validationResult.totalViolations} pelanggaran aturan pada jadwal.`}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Pemeriksaan Constraint Penjadwalan</div>
            <div className="card-desc">
              Audit independen terhadap 6 aturan utama dari dataset asli
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Pemeriksaan</th>
                <th>Deskripsi</th>
                <th>Pelanggaran</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {validationResult.checks.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600 }}>{c.title}</td>
                  <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {c.description}
                  </td>
                  <td>{c.violations.length}</td>
                  <td>
                    {c.status === 'PASS' ? (
                      <span className="badge badge-green">PASS</span>
                    ) : (
                      <span className="badge badge-red">FAIL</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {validationResult.checks.some((c) => c.violations.length > 0) && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Detail Pelanggaran</div>
            {validationResult.checks
              .filter((c) => c.violations.length > 0)
              .map((c) => (
                <div key={c.id} className="alert alert-danger" style={{ flexDirection: 'column', gap: 4 }}>
                  <strong>{c.title}</strong>
                  {c.violations.map((v, i) => (
                    <div key={i} style={{ fontSize: '0.82rem' }}>
                      • {v.staffId || v.vertexId}: {v.reason}
                    </div>
                  ))}
                </div>
              ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Posisi Belum Terisi (UNFILLED)</div>
            <div className="card-desc">
              Total {validationResult.unfilledPositions.length} posisi yang tidak memiliki kandidat layak
            </div>
          </div>
          <span
            className={`badge ${
              validationResult.unfilledPositions.length === 0 ? 'badge-green' : 'badge-amber'
            }`}
          >
            {validationResult.unfilledPositions.length} UNFILLED
          </span>
        </div>

        {validationResult.unfilledPositions.length === 0 ? (
          <p style={{ color: 'var(--accent-green)', fontSize: '0.86rem', fontWeight: 600 }}>
            Semua 189 posisi penugasan berhasil terisi tanpa pelanggaran constraint.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Vertex ID</th>
                  <th>Tanggal</th>
                  <th>Unit</th>
                  <th>Shift</th>
                  <th>Profesi</th>
                </tr>
              </thead>
              <tbody>
                {validationResult.unfilledPositions.map((u) => (
                  <tr key={u.vertexId}>
                    <td className="mono">{u.vertexId}</td>
                    <td>{u.date}</td>
                    <td>{u.unit}</td>
                    <td>{u.shift_name}</td>
                    <td>{u.profession}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
