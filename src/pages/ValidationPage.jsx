import { CheckCircle2, XCircle } from 'lucide-react';

const CHECK_LABELS = {
  overlap: {
    title: 'Bentrok Jam Kerja',
    description: 'Memastikan tidak ada staf yang dijadwalkan pada dua shift dengan waktu bertabrakan.',
  },
  availability: {
    title: 'Kesesuaian Ketersediaan Staf',
    description: 'Memastikan staf hanya ditugaskan pada tanggal dan shift ketika mereka tersedia.',
  },
  qualification: {
    title: 'Kesesuaian Profesi & Unit',
    description: 'Memastikan setiap posisi diisi oleh dokter/perawat yang memiliki kualifikasi unit tersebut.',
  },
  min_rest: {
    title: 'Waktu Istirahat Antarshift',
    description: 'Memastikan jeda istirahat antarshift terpenuhi termasuk setelah shift malam.',
  },
  max_shifts: {
    title: 'Pemerataan Beban Shift Mingguan',
    description: 'Memastikan jumlah shift setiap staf dalam satu minggu tetap dalam batas aman.',
  },
  max_consecutive: {
    title: 'Batas Hari Kerja Berturut-turut',
    description: 'Memastikan setiap staf tetap mendapatkan hari libur dan tidak bekerja terus-menerus.',
  },
};

export default function ValidationPage({ validationResult }) {
  if (!validationResult) {
    return (
      <div className="card">
        <div className="card-title">Cek Aturan &amp; Bentrok</div>
        <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: '0.88rem' }}>
          Jadwal belum dibuat. Buka menu <strong>Buat Jadwal Otomatis</strong> terlebih dahulu untuk melihat hasil pemeriksaan bentrok dan kelayakan jadwal.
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
          <strong>
            {isPass ? 'Jadwal Siap Dipakai' : 'Perlu Penyesuaian Jadwal'}
          </strong>{' '}
          —{' '}
          {isPass
            ? 'Seluruh penugasan aman tanpa bentrok jam kerja maupun pelanggaran istirahat.'
            : `Ditemukan ${validationResult.totalViolations} bentrok atau pelanggaran aturan pada jadwal.`}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Ringkasan Pemeriksaan Jadwal</div>
            <div className="card-desc">
              Pemeriksaan otomatis untuk memastikan jadwal aman dan siap digunakan
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Aspek Pemeriksaan</th>
                <th>Keterangan</th>
                <th>Temuan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {validationResult.checks.map((c) => {
                const label = CHECK_LABELS[c.id] || {
                  title: c.title,
                  description: c.description,
                };
                return (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{label.title}</td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {label.description}
                    </td>
                    <td>{c.violations.length}</td>
                    <td>
                      {c.status === 'PASS' ? (
                        <span className="badge badge-green">Aman</span>
                      ) : (
                        <span className="badge badge-red">Perlu Cek</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {validationResult.checks.some((c) => c.violations.length > 0) && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Rincian Temuan</div>
            {validationResult.checks
              .filter((c) => c.violations.length > 0)
              .map((c) => {
                const label = CHECK_LABELS[c.id] || { title: c.title };
                return (
                  <div
                    key={c.id}
                    className="alert alert-danger"
                    style={{ flexDirection: 'column', gap: 4 }}
                  >
                    <strong>{label.title}</strong>
                    {c.violations.map((v, i) => (
                      <div key={i} style={{ fontSize: '0.82rem' }}>
                        • {v.staffId || v.vertexId}: {v.reason}
                      </div>
                    ))}
                  </div>
                );
              })}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Posisi Belum Terisi</div>
            <div className="card-desc">
              Total {validationResult.unfilledPositions.length} posisi yang masih kosong
            </div>
          </div>
          <span
            className={`badge ${
              validationResult.unfilledPositions.length === 0 ? 'badge-green' : 'badge-amber'
            }`}
          >
            {validationResult.unfilledPositions.length} Belum Terisi
          </span>
        </div>

        {validationResult.unfilledPositions.length === 0 ? (
          <p style={{ color: 'var(--accent-green)', fontSize: '0.86rem', fontWeight: 600 }}>
            Semua 189 posisi penugasan berhasil terisi dan siap dipakai.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kode Posisi</th>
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
