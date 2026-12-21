import { useMemo, useState } from 'react';
import ReactFlow, { Background, Controls, MiniMap } from 'reactflow';
import 'reactflow/dist/style.css';
import { formatDateIndo, formatDateShort } from '../utils/timeUtils.js';

const SHIFT_ORDER = { PAGI: 0, SORE: 1, MALAM: 2 };
const UNIT_ORDER = { IGD: 0, ICU: 1, 'Rawat Inap': 2 };

export default function GraphPage({ graphs, simulationResult }) {
  const [professionTab, setProfessionTab] = useState('Dokter');
  const [dateFilter, setDateFilter] = useState('ALL');
  const [selectedPositionId, setSelectedPositionId] = useState(null);
  const [showAllLinks, setShowAllLinks] = useState(true);

  // Filter khusus Tabel Konflik
  const [conflictUnitFilter, setConflictUnitFilter] = useState('ALL');
  const [conflictSearch, setConflictSearch] = useState('');
  const [onlySelectedConflicts, setOnlySelectedConflicts] = useState(false);

  const activeMap = useMemo(() => {
    if (simulationResult) {
      return professionTab === 'Dokter'
        ? simulationResult.doctorResult
        : simulationResult.nurseResult;
    }
    return professionTab === 'Dokter' ? graphs.doctorGraph : graphs.nurseGraph;
  }, [professionTab, graphs, simulationResult]);

  const vertexMap = useMemo(
    () => new Map(activeMap.vertices.map((v) => [v.id, v])),
    [activeMap.vertices]
  );

  const dates = useMemo(
    () => Array.from(new Set(activeMap.vertices.map((v) => v.date))).sort(),
    [activeMap]
  );

  const dateIndexMap = useMemo(() => {
    const map = new Map();
    dates.forEach((d, idx) => map.set(d, idx));
    return map;
  }, [dates]);

  const visiblePositions = useMemo(() => {
    if (dateFilter === 'ALL') return activeMap.vertices;
    return activeMap.vertices.filter((v) => v.date === dateFilter);
  }, [activeMap, dateFilter]);

  const visibleIdSet = useMemo(
    () => new Set(visiblePositions.map((v) => v.id)),
    [visiblePositions]
  );

  const selectedPosition = useMemo(
    () => activeMap.vertices.find((v) => v.id === selectedPositionId) || null,
    [activeMap, selectedPositionId]
  );

  const conflictingIds = useMemo(() => {
    if (!selectedPosition) return new Set();
    return new Set(activeMap.adjacency[selectedPosition.id] || []);
  }, [activeMap, selectedPosition]);

  const flowNodes = useMemo(() => {
    return visiblePositions.map((v) => {
      const dIdx = dateFilter === 'ALL' ? (dateIndexMap.get(v.date) ?? 0) : 0;
      const sIdx = SHIFT_ORDER[v.shift_id] ?? 0;
      const uIdx = UNIT_ORDER[v.unit] ?? 0;
      const slotOffset = (v.slot - 1) * 165;

      const x = dIdx * 540 + sIdx * 175;
      const y =
        professionTab === 'Dokter'
          ? uIdx * 125
          : uIdx * 230 + (v.slot - 1) * 105;

      const isSelected = selectedPositionId === v.id;
      const isConflict = conflictingIds.has(v.id);
      const hasAssignedColor = Boolean(v.color);
      const bgColor = !hasAssignedColor
        ? '#ffffff'
        : v.status === 'UNFILLED'
        ? '#fef2f2'
        : `${v.color}18`;
      const borderColor = isSelected
        ? '#0f172a'
        : isConflict
        ? '#f59e0b'
        : hasAssignedColor
        ? v.color
        : '#94a3b8';

      return {
        id: v.id,
        position: { x: x + (dateFilter === 'ALL' ? 0 : slotOffset * 0.2), y },
        data: {
          label: (
            <div style={{ textAlign: 'left', fontSize: '11px', lineHeight: 1.3 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4, fontWeight: 700 }}>
                <span>{v.unit}</span>
                <span
                  style={{
                    background: '#e2e8f0',
                    borderRadius: 4,
                    padding: '0 4px',
                    fontSize: '10px',
                  }}
                >
                  {v.degree} bentrok
                </span>
              </div>
              <div style={{ color: '#475569', fontSize: '10px' }}>
                {formatDateShort(v.date)} • {v.shift_name} S{v.slot}
              </div>
              <div
                style={{
                  marginTop: 4,
                  fontWeight: 700,
                  color: !hasAssignedColor
                    ? '#64748b'
                    : v.status === 'UNFILLED'
                    ? '#dc2626'
                    : v.color,
                }}
              >
                {!hasAssignedColor
                  ? 'Belum dijadwalkan'
                  : v.status === 'UNFILLED'
                  ? 'Belum Terisi'
                  : `${v.assignedStaffId}`}
              </div>
            </div>
          ),
        },
        style: {
          width: 152,
          padding: '7px 9px',
          borderRadius: 8,
          background: bgColor,
          border: `${isSelected || isConflict ? '2.5px' : '1.5px'} solid ${borderColor}`,
          boxShadow: isSelected ? '0 0 0 3px rgba(2,132,199,0.25)' : '0 1px 3px rgba(15,23,42,0.08)',
          cursor: 'pointer',
        },
      };
    });
  }, [
    visiblePositions,
    dateFilter,
    dateIndexMap,
    professionTab,
    selectedPositionId,
    conflictingIds,
  ]);

  const flowEdges = useMemo(() => {
    const linksInScope = activeMap.edges.filter(
      (e) => visibleIdSet.has(e.source) && visibleIdSet.has(e.target)
    );

    const filteredLinks = showAllLinks
      ? linksInScope
      : selectedPositionId
      ? linksInScope.filter(
          (e) => e.source === selectedPositionId || e.target === selectedPositionId
        )
      : [];

    return filteredLinks.map((e) => {
      const touchesSelected =
        selectedPositionId &&
        (e.source === selectedPositionId || e.target === selectedPositionId);
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        animated: Boolean(touchesSelected),
        style: {
          stroke: touchesSelected
            ? '#f59e0b'
            : e.reason === 'overlap'
            ? '#94a3b8'
            : '#cbd5e1',
          strokeWidth: touchesSelected ? 2.2 : 1,
          opacity: selectedPositionId && !touchesSelected ? 0.25 : 0.75,
        },
      };
    });
  }, [activeMap.edges, visibleIdSet, showAllLinks, selectedPositionId]);

  const conflictRows = useMemo(() => {
    const q = conflictSearch.trim().toLowerCase();
    return activeMap.edges
      .map((e, idx) => {
        const shiftA = vertexMap.get(e.source);
        const shiftB = vertexMap.get(e.target);
        if (!shiftA || !shiftB) return null;

        const touchesSelected =
          Boolean(selectedPositionId) &&
          (shiftA.id === selectedPositionId || shiftB.id === selectedPositionId);

        const conflictType =
          e.reason === 'overlap'
            ? 'Jam Beririsan'
            : `Jeda Istirahat Kurang (${Math.max(0, e.gapHours)} jam)`;

        return {
          index: idx + 1,
          id: `KNF-${String(idx + 1).padStart(4, '0')}`,
          shiftA,
          shiftB,
          conflictType,
          reason: e.reason,
          touchesSelected,
        };
      })
      .filter((row) => {
        if (!row) return false;
        if (
          dateFilter !== 'ALL' &&
          row.shiftA.date !== dateFilter &&
          row.shiftB.date !== dateFilter
        ) {
          return false;
        }
        if (
          conflictUnitFilter !== 'ALL' &&
          row.shiftA.unit !== conflictUnitFilter &&
          row.shiftB.unit !== conflictUnitFilter
        ) {
          return false;
        }
        if (onlySelectedConflicts && selectedPositionId && !row.touchesSelected) {
          return false;
        }
        if (q) {
          const haystack = [
            row.id,
            row.shiftA.unit,
            row.shiftA.date,
            row.shiftA.shift_name,
            row.shiftA.assignedStaffId || '',
            row.shiftA.assignedStaffName || '',
            row.shiftB.unit,
            row.shiftB.date,
            row.shiftB.shift_name,
            row.shiftB.assignedStaffId || '',
            row.shiftB.assignedStaffName || '',
            row.conflictType,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      });
  }, [
    activeMap.edges,
    vertexMap,
    selectedPositionId,
    dateFilter,
    conflictUnitFilter,
    onlySelectedConflicts,
    conflictSearch,
  ]);

  const legendItems = useMemo(() => {
    if (!simulationResult) return [];
    return activeMap.staffWorkload.filter((s) => s.assignedCount > 0);
  }, [activeMap, simulationResult]);

  return (
    <div>
      <div className="alert alert-info">
        <div>
          <strong>Peta Bentrok Shift:</strong> Setiap kotak menunjukkan satu posisi shift. Garis penghubung menandakan dua jadwal yang waktunya berdekatan atau bertabrakan sehingga tidak dapat diisi oleh staf yang sama.
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${professionTab === 'Dokter' ? 'active' : ''}`}
              onClick={() => {
                setProfessionTab('Dokter');
                setSelectedPositionId(null);
              }}
            >
              Peta Dokter ({graphs.doctorGraph.stats.vertexCount} Posisi)
            </button>
            <button
              type="button"
              className={`tab-btn ${professionTab === 'Perawat' ? 'active' : ''}`}
              onClick={() => {
                setProfessionTab('Perawat');
                setSelectedPositionId(null);
              }}
            >
              Peta Perawat ({graphs.nurseGraph.stats.vertexCount} Posisi)
            </button>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              className="select"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setSelectedPositionId(null);
              }}
            >
              <option value="ALL">Semua Tanggal (7 Hari)</option>
              {dates.map((d) => (
                <option key={d} value={d}>
                  {formatDateIndo(d)}
                </option>
              ))}
            </select>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={showAllLinks}
                onChange={(e) => setShowAllLinks(e.target.checked)}
              />
              Tampilkan Semua Garis Bentrok
            </label>
          </div>
        </div>

        <div className="graph-layout">
          <div className="graph-canvas-wrap">
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              fitView
              minZoom={0.15}
              maxZoom={2}
              onNodeClick={(_, node) => setSelectedPositionId(node.id)}
            >
              <Background color="#cbd5e1" gap={20} />
              <Controls />
              <MiniMap
                nodeStrokeWidth={2}
                zoomable
                pannable
                style={{ height: 95, width: 140 }}
              />
            </ReactFlow>
          </div>

          <div className="graph-inspector">
            <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 8 }}>
              Detail Posisi Shift
            </div>
            {!selectedPosition ? (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Klik salah satu kotak shift pada peta untuk melihat detail posisi, menyorot baris terkait di Tabel Konflik, dan melihat petugas yang ditugaskan.
              </p>
            ) : (
              <div style={{ fontSize: '0.84rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Kode Posisi</div>
                  <div className="mono" style={{ fontWeight: 600 }}>
                    {selectedPosition.id}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Posisi</div>
                  <div style={{ fontWeight: 600 }}>
                    {selectedPosition.profession} • {selectedPosition.unit} • {selectedPosition.shift_name} (Slot {selectedPosition.slot})
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    {formatDateIndo(selectedPosition.date)} ({selectedPosition.start_time}–{selectedPosition.end_time})
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Potensi Bentrok</div>
                  <span className="badge badge-blue">{selectedPosition.degree} jadwal terkait</span>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Petugas Ditugaskan</div>
                  {!selectedPosition.color ? (
                    <span className="badge badge-slate">Belum dijadwalkan</span>
                  ) : selectedPosition.status === 'UNFILLED' ? (
                    <span className="badge badge-red">Belum Terisi</span>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      <span
                        className="color-dot"
                        style={{ background: selectedPosition.color }}
                      />
                      <strong>
                        {selectedPosition.assignedStaffId} — {selectedPosition.assignedStaffName}
                      </strong>
                    </div>
                  )}
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: 4 }}>
                    Posisi yang Saling Bentrok ({conflictingIds.size})
                  </div>
                  <div style={{ maxHeight: 190, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {Array.from(conflictingIds).map((nid) => (
                      <button
                        key={nid}
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ justifyContent: 'flex-start', fontSize: '0.74rem', padding: '4px 8px' }}
                        onClick={() => setSelectedPositionId(nid)}
                      >
                        <span className="mono">{nid}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>
            Legenda Warna Petugas ({professionTab})
          </div>
          {!simulationResult ? (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Buat jadwal otomatis terlebih dahulu untuk melihat warna penugasan setiap petugas.
            </p>
          ) : (
            <div className="legend-grid">
              {legendItems.map((s) => (
                <div key={s.staff_id} className="legend-chip">
                  <span className="color-dot" style={{ background: s.color }} />
                  <span className="mono">{s.staff_id}</span>
                  <span>{s.staff_name}</span>
                  <span style={{ color: 'var(--text-muted)' }}>({s.assignedCount})</span>
                </div>
              ))}
              <div className="legend-chip" style={{ borderColor: '#fca5a5', background: '#fef2f2' }}>
                <span className="color-dot" style={{ background: '#ef4444' }} />
                <span style={{ color: '#b91c1c', fontWeight: 600 }}>Belum Terisi</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Tabel Konflik Jadwal ({professionTab})</div>
            <div className="card-desc">
              Menampilkan {conflictRows.length} dari {activeMap.edges.length} pasangan jadwal yang berpotensi bentrok
            </div>
          </div>
          {selectedPosition && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-amber">
                Menyorot bentrok untuk: {selectedPosition.unit} • {formatDateShort(selectedPosition.date)} • {selectedPosition.shift_name} S{selectedPosition.slot}
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setSelectedPositionId(null);
                  setOnlySelectedConflicts(false);
                }}
              >
                Reset Pilihan
              </button>
            </div>
          )}
        </div>

        <div className="filters-bar">
          <div className="filter-group" style={{ flex: '1 1 240px' }}>
            <label>Cari Unit / Tanggal / Petugas</label>
            <input
              type="text"
              className="input"
              placeholder="Contoh: IGD, Malam, Dokter 01, atau KNF-0001..."
              value={conflictSearch}
              onChange={(e) => setConflictSearch(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label>Unit</label>
            <select
              className="select"
              value={conflictUnitFilter}
              onChange={(e) => setConflictUnitFilter(e.target.value)}
            >
              <option value="ALL">Semua Unit</option>
              <option value="IGD">IGD</option>
              <option value="ICU">ICU</option>
              <option value="Rawat Inap">Rawat Inap</option>
            </select>
          </div>

          {selectedPosition && (
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.84rem',
                cursor: 'pointer',
                paddingBottom: 8,
              }}
            >
              <input
                type="checkbox"
                checked={onlySelectedConflicts}
                onChange={(e) => setOnlySelectedConflicts(e.target.checked)}
              />
              Hanya tampilkan bentrok posisi terpilih
            </label>
          )}
        </div>

        <div className="conflict-table-scroll">
          <table>
            <thead>
              <tr>
                <th>No / ID Konflik</th>
                <th>Shift A</th>
                <th>Shift B</th>
                <th>Jenis Keterkaitan / Bentrok</th>
                <th>Status &amp; Petugas Terkait</th>
              </tr>
            </thead>
            <tbody>
              {conflictRows.map((row) => {
                const { shiftA, shiftB } = row;
                const bothFilled =
                  shiftA.status === 'FILLED' && shiftB.status === 'FILLED';
                const sameStaff =
                  bothFilled && shiftA.assignedStaffId === shiftB.assignedStaffId;

                return (
                  <tr
                    key={row.id}
                    className={row.touchesSelected ? 'conflict-row-highlight' : ''}
                  >
                    <td>
                      <div className="mono" style={{ fontWeight: 600, fontSize: '0.78rem' }}>
                        {row.id}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        #{row.index}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {shiftA.unit} • {shiftA.shift_name} (Slot {shiftA.slot})
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {formatDateIndo(shiftA.date)} • {shiftA.start_time}–{shiftA.end_time}
                      </div>
                      {shiftA.assignedStaffId && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                          <span className="color-dot" style={{ background: shiftA.color }} />
                          <span className="mono" style={{ fontSize: '0.76rem', fontWeight: 600 }}>
                            {shiftA.assignedStaffId}
                          </span>
                          <span style={{ fontSize: '0.76rem' }}>{shiftA.assignedStaffName}</span>
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {shiftB.unit} • {shiftB.shift_name} (Slot {shiftB.slot})
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {formatDateIndo(shiftB.date)} • {shiftB.start_time}–{shiftB.end_time}
                      </div>
                      {shiftB.assignedStaffId && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                          <span className="color-dot" style={{ background: shiftB.color }} />
                          <span className="mono" style={{ fontSize: '0.76rem', fontWeight: 600 }}>
                            {shiftB.assignedStaffId}
                          </span>
                          <span style={{ fontSize: '0.76rem' }}>{shiftB.assignedStaffName}</span>
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          row.reason === 'overlap' ? 'badge-red' : 'badge-amber'
                        }`}
                      >
                        {row.conflictType}
                      </span>
                    </td>
                    <td>
                      {!simulationResult ? (
                        <span className="badge badge-slate">Belum Dijadwalkan</span>
                      ) : shiftA.status === 'UNFILLED' || shiftB.status === 'UNFILLED' ? (
                        <span className="badge badge-red">Ada Posisi Belum Terisi</span>
                      ) : sameStaff ? (
                        <span className="badge badge-red">Bentrok (Staf Sama)</span>
                      ) : (
                        <span className="badge badge-green">Aman (Petugas Berbeda)</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {conflictRows.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Tidak ada data konflik yang cocok dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
