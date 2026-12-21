import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { formatDateShort } from '../utils/timeUtils.js';

const ALGORITHM_STAGES = [
  { num: 1, title: 'Pembentukan Vertex', desc: 'Ekspansi 126 baris kebutuhan menjadi 189 posisi' },
  { num: 2, title: 'Pembentukan Edge', desc: 'Deteksi overlap & jeda istirahat < 11 jam' },
  { num: 3, title: 'Perhitungan Degree', desc: 'Hitung jumlah tetangga konflik tiap vertex' },
  { num: 4, title: 'Pengurutan Vertex', desc: 'Urutkan Largest Degree First (Welsh-Powell)' },
  { num: 5, title: 'Pemilihan Staf', desc: 'Filter profesi, kualifikasi, availability, & batas kerja' },
  { num: 6, title: 'Pewarnaan Vertex', desc: 'Tetapkan staff_id dengan beban shift paling sedikit' },
  { num: 7, title: 'Hasil Akhir', desc: 'Validasi jadwal & tandai UNFILLED jika buntu' },
];

export default function SimulationPage({
  graphs,
  graphGenerated,
  simulationResult,
  isSimulating,
  onGenerateGraph,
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

  const currentStage = simulationResult ? 7 : graphGenerated ? 3 : 0;
  const currentStepObj = activeTrace[stepCursor - 1] || null;
  const visibleTraceRows = activeTrace.slice(0, stepCursor).slice(-15).reverse();

  return (
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Kontrol Simulasi Graph Greedy (Welsh–Powell)</div>
            <div className="card-desc">
              Bangun conflict graph Dokter &amp; Perawat secara terpisah lalu jalankan pewarnaan Largest Degree First.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onGenerateGraph}
              disabled={isSimulating}
            >
              <Sparkles size={16} />
              Generate Graph
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onRunGreedy}
              disabled={isSimulating}
            >
              <Play size={16} />
              {isSimulating ? 'Memproses...' : 'Jalankan Algoritma Greedy'}
            </button>
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={onResetSimulation}
              disabled={isSimulating}
            >
              <RotateCcw size={16} />
              Reset Simulasi
            </button>
          </div>
        </div>

        <div className="stepper">
          {ALGORITHM_STAGES.map((st) => {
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
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>Graf Penugasan Dokter</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Vertex: <strong>{graphs.doctorGraph.stats.vertexCount}</strong> • Edge:{' '}
              <strong>{graphs.doctorGraph.stats.edgeCount}</strong> • Degree:{' '}
              <strong>
                {graphs.doctorGraph.stats.minDegree}–{graphs.doctorGraph.stats.maxDegree}
              </strong>{' '}
              (rata-rata {graphs.doctorGraph.stats.avgDegree})
            </div>
          </div>
          <div style={{ background: 'var(--bg-subtle)', padding: 14, borderRadius: 8 }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>Graf Penugasan Perawat</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Vertex: <strong>{graphs.nurseGraph.stats.vertexCount}</strong> • Edge:{' '}
              <strong>{graphs.nurseGraph.stats.edgeCount}</strong> • Degree:{' '}
              <strong>
                {graphs.nurseGraph.stats.minDegree}–{graphs.nurseGraph.stats.maxDegree}
              </strong>{' '}
              (rata-rata {graphs.nurseGraph.stats.avgDegree})
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Jejak Langkah Pewarnaan Vertex (Trace)</div>
            <div className="card-desc">
              Amati urutan vertex dari degree tertinggi ke terendah beserta proses pemilihan kandidat staf.
            </div>
          </div>

          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${traceProfession === 'Dokter' ? 'active' : ''}`}
              onClick={() => setTraceProfession('Dokter')}
            >
              Trace Dokter (63)
            </button>
            <button
              type="button"
              className={`tab-btn ${traceProfession === 'Perawat' ? 'active' : ''}`}
              onClick={() => setTraceProfession('Perawat')}
            >
              Trace Perawat (126)
            </button>
          </div>
        </div>

        {!simulationResult ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Klik <strong>Jalankan Algoritma Greedy</strong> untuk memulai simulasi dan melihat log langkah pewarnaan secara bertahap.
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
                  <span className="mono">{currentStepObj.vertexId}</span> (Degree:{' '}
                  <strong>{currentStepObj.degree}</strong>) —{' '}
                  <strong>{currentStepObj.feasibleCount}</strong> kandidat layak (
                  {currentStepObj.feasibleIds.slice(0, 5).join(', ')}
                  {currentStepObj.feasibleIds.length > 5 ? ', ...' : ''}) → Dipilih:{' '}
                  <strong>
                    {currentStepObj.assignedStaffId
                      ? `${currentStepObj.assignedStaffId} (${currentStepObj.assignedStaffName})`
                      : 'UNFILLED'}
                  </strong>
                </div>
              </div>
            )}

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Urutan</th>
                    <th>Vertex ID</th>
                    <th>Posisi</th>
                    <th>Degree</th>
                    <th>Kandidat Layak</th>
                    <th>Staf / Warna</th>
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
                        <span className="badge badge-blue">{row.degree}</span>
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
                          <span className="badge badge-green">Filled</span>
                        ) : (
                          <span className="badge badge-red">Unfilled</span>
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
