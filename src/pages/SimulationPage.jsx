import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { formatDateShort } from '../utils/timeUtils.js';

const SCHEDULING_STAGES = [
  { num: 1, title: 'Kebutuhan Posisi', desc: 'Menyiapkan 189 posisi tugas di seluruh unit' },
  { num: 2, title: 'Deteksi Bentrok', desc: 'Memetakan shift yang berdekatan atau bertabrakan' },
  { num: 3, title: 'Prioritas Shift', desc: 'Mendahulukan posisi dengan potensi bentrok terbanyak' },
  { num: 4, title: 'Cek Kualifikasi', desc: 'Memastikan kesesuaian profesi & unit layanan' },
  { num: 5, title: 'Cek Ketersediaan', desc: 'Menyesuaikan dengan jadwal izin dan istirahat staf' },
  { num: 6, title: 'Pembagian Merata', desc: 'Memilih staf dengan beban shift paling ringan' },
  { num: 7, title: 'Jadwal Selesai', desc: 'Jadwal diperiksa ulang dan siap digunakan' },
];

export default function SimulationPage({
  graphs,
  graphGenerated,
  simulationResult,
  isSimulating,
  onRunGreedy,
  onResetSimulation,
}) {
  const [traceProfession, setTraceProfession] = useState('Dokter');
  const [stepCursor, setStepCursor] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);

  const activeTrace = simulationResult
    ? traceProfession === 'Dokter'
      ? simulationResult.doctorResult.traceSteps
      : simulationResult.nurseResult.traceSteps
    : [];

  useEffect(() => {
    if (activeTrace.length > 0) {
      setStepCursor(activeTrace.length);
      setIsPlaying(false);
    }
  }, [simulationResult, traceProfession, activeTrace.length]);

  useEffect(() => {
    if (!isPlaying || activeTrace.length === 0) return undefined;
    const timer = setInterval(() => {
      setStepCursor((prev) => {
        if (prev >= activeTrace.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 180);
    return () => clearInterval(timer);
  }, [isPlaying, activeTrace.length]);

  const currentStage = simulationResult ? 7 : graphGenerated ? 2 : 0;
  const currentStepObj = activeTrace[stepCursor - 1] || null;
  const visibleTraceRows = activeTrace.slice(0, stepCursor).slice(-15).reverse();

  return (
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Buat Jadwal Otomatis</div>
            <div className="card-desc">
              Susun jadwal Dokter dan Perawat secara otomatis dengan menjaga kesesuaian unit, ketersediaan, dan waktu istirahat.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onRunGreedy}
              disabled={isSimulating}
            >
              <Play size={16} />
              {isSimulating
                ? 'Menyusun Jadwal...'
                : simulationResult
                ? 'Susun Ulang Jadwal'
                : 'Buat Jadwal Otomatis'}
            </button>
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={onResetSimulation}
              disabled={isSimulating || !simulationResult}
            >
              <RotateCcw size={16} />
              Atur Ulang Jadwal
            </button>
          </div>
        </div>

        <div className="stepper">
          {SCHEDULING_STAGES.map((st) => {
            const isDone = currentStage >= st.num;
            const isActive = currentStage === st.num;
            return (
              <div
                key={st.num}
                className={`step-card ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`}
              >
                <div className="step-num">Tahap {st.num}</div>
                <div className="step-title">{st.title}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {st.desc}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid-2" style={{ marginBottom: 0 }}>
          <div style={{ background: 'var(--bg-subtle)', padding: 14, borderRadius: 8 }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>Kebutuhan Jadwal Dokter</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Total Posisi: <strong>{graphs.doctorGraph.stats.vertexCount}</strong> • Keterkaitan Jam:{' '}
              <strong>{graphs.doctorGraph.stats.edgeCount} pasang</strong>
            </div>
          </div>
          <div style={{ background: 'var(--bg-subtle)', padding: 14, borderRadius: 8 }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>Kebutuhan Jadwal Perawat</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Total Posisi: <strong>{graphs.nurseGraph.stats.vertexCount}</strong> • Keterkaitan Jam:{' '}
              <strong>{graphs.nurseGraph.stats.edgeCount} pasang</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Urutan Penentuan Petugas</div>
            <div className="card-desc">
              Pantau bagaimana sistem memilih staf yang paling sesuai untuk setiap posisi shift.
            </div>
          </div>

          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${traceProfession === 'Dokter' ? 'active' : ''}`}
              onClick={() => setTraceProfession('Dokter')}
            >
              Proses Dokter (63)
            </button>
            <button
              type="button"
              className={`tab-btn ${traceProfession === 'Perawat' ? 'active' : ''}`}
              onClick={() => setTraceProfession('Perawat')}
            >
              Proses Perawat (126)
            </button>
          </div>
        </div>

        {!simulationResult ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Klik <strong>Buat Jadwal Otomatis</strong> untuk memulai penyusunan jadwal dan melihat rincian pemilihan petugas.
          </p>
        ) : (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                marginBottom: 14,
                background: 'var(--bg-subtle)',
                padding: 12,
                borderRadius: 8,
              }}
            >
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setIsPlaying(false);
                  setStepCursor(1);
                }}
              >
                Awal
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={stepCursor <= 1}
                onClick={() => {
                  setIsPlaying(false);
                  setStepCursor((s) => Math.max(1, s - 1));
                }}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  if (stepCursor >= activeTrace.length) setStepCursor(1);
                  setIsPlaying((p) => !p);
                }}
              >
                {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                {isPlaying ? 'Jeda' : 'Putar Bertahap'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={stepCursor >= activeTrace.length}
                onClick={() => {
                  setIsPlaying(false);
                  setStepCursor((s) => Math.min(activeTrace.length, s + 1));
                }}
              >
                <ChevronRight size={15} />
              </button>
              <input
                type="range"
                min={1}
                max={activeTrace.length}
                value={stepCursor}
                onChange={(e) => {
                  setIsPlaying(false);
                  setStepCursor(Number(e.target.value));
                }}
                style={{ flex: 1, minWidth: 160 }}
              />
              <span className="mono" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Langkah {stepCursor} / {activeTrace.length}
              </span>
            </div>

            {currentStepObj && (
              <div className="alert alert-info" style={{ marginBottom: 14 }}>
                <div style={{ fontSize: '0.84rem' }}>
                  <strong>Langkah #{currentStepObj.step}:</strong>{' '}
                  {currentStepObj.unit} • {formatDateShort(currentStepObj.date)} •{' '}
                  {currentStepObj.shift_name} Slot {currentStepObj.slot} —{' '}
                  <strong>{currentStepObj.feasibleCount}</strong> kandidat memenuhi syarat → Ditugaskan:{' '}
                  <strong>
                    {currentStepObj.assignedStaffId
                      ? `${currentStepObj.assignedStaffId} (${currentStepObj.assignedStaffName})`
                      : 'Belum Terisi'}
                  </strong>
                </div>
              </div>
            )}

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Urutan</th>
                    <th>Kode Posisi</th>
                    <th>Posisi Shift</th>
                    <th>Keterkaitan Bentrok</th>
                    <th>Kandidat Layak</th>
                    <th>Petugas Ditugaskan</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleTraceRows.map((row) => (
                    <tr key={row.vertexId}>
                      <td className="mono">#{row.step}</td>
                      <td className="mono" style={{ fontSize: '0.78rem' }}>
                        {row.vertexId}
                      </td>
                      <td>
                        {row.unit} • {formatDateShort(row.date)} • {row.shift_name} S{row.slot}
                      </td>
                      <td>
                        <span className="badge badge-blue">{row.degree} jadwal</span>
                      </td>
                      <td>{row.feasibleCount} staf</td>
                      <td>
                        {row.assignedStaffId ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <span className="color-dot" style={{ background: row.color }} />
                            <span className="mono">{row.assignedStaffId}</span> — {row.assignedStaffName}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--danger)' }}>-</span>
                        )}
                      </td>
                      <td>
                        {row.status === 'FILLED' ? (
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
        )}
      </div>
    </div>
  );
}
