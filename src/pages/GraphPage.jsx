import { useMemo, useState } from 'react';
import ReactFlow, { Background, Controls, MiniMap } from 'reactflow';
import 'reactflow/dist/style.css';
import { formatDateIndo, formatDateShort } from '../utils/timeUtils.js';

const SHIFT_ORDER = { PAGI: 0, SORE: 1, MALAM: 2 };
const UNIT_ORDER = { IGD: 0, ICU: 1, 'Rawat Inap': 2 };

export default function GraphPage({ graphs, simulationResult }) {
  const [graphType, setGraphType] = useState('Dokter');
  const [dateFilter, setDateFilter] = useState('ALL');
  const [selectedVertexId, setSelectedVertexId] = useState(null);
  const [showAllEdges, setShowAllEdges] = useState(true);

  const activeGraph = useMemo(() => {
    if (simulationResult) {
      return graphType === 'Dokter'
        ? simulationResult.doctorResult
        : simulationResult.nurseResult;
    }
    return graphType === 'Dokter' ? graphs.doctorGraph : graphs.nurseGraph;
  }, [graphType, graphs, simulationResult]);

  const dates = useMemo(
    () => Array.from(new Set(activeGraph.vertices.map((v) => v.date))).sort(),
    [activeGraph]
  );

  const dateIndexMap = useMemo(() => {
    const map = new Map();
    dates.forEach((d, idx) => map.set(d, idx));
    return map;
  }, [dates]);

  const visibleVertices = useMemo(() => {
    if (dateFilter === 'ALL') return activeGraph.vertices;
    return activeGraph.vertices.filter((v) => v.date === dateFilter);
  }, [activeGraph, dateFilter]);

  const visibleIdSet = useMemo(
    () => new Set(visibleVertices.map((v) => v.id)),
    [visibleVertices]
  );

  const selectedVertex = useMemo(
    () => activeGraph.vertices.find((v) => v.id === selectedVertexId) || null,
    [activeGraph, selectedVertexId]
  );

  const selectedNeighborIds = useMemo(() => {
    if (!selectedVertex) return new Set();
    return new Set(activeGraph.adjacency[selectedVertex.id] || []);
  }, [activeGraph, selectedVertex]);

  const flowNodes = useMemo(() => {
    return visibleVertices.map((v) => {
      const dIdx = dateFilter === 'ALL' ? (dateIndexMap.get(v.date) ?? 0) : 0;
      const sIdx = SHIFT_ORDER[v.shift_id] ?? 0;
      const uIdx = UNIT_ORDER[v.unit] ?? 0;
      const slotOffset = (v.slot - 1) * 165;

      const x = dIdx * 540 + sIdx * 175;
      const y =
        graphType === 'Dokter'
          ? uIdx * 125
          : uIdx * 230 + (v.slot - 1) * 105;

      const isSelected = selectedVertexId === v.id;
      const isNeighbor = selectedNeighborIds.has(v.id);
      const hasColor = Boolean(v.color);
      const bgColor = !hasColor
        ? '#ffffff'
        : v.status === 'UNFILLED'
        ? '#fef2f2'
        : `${v.color}18`;
      const borderColor = isSelected
        ? '#0f172a'
        : isNeighbor
        ? '#f59e0b'
        : hasColor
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
                  deg:{v.degree}
                </span>
              </div>
              <div style={{ color: '#475569', fontSize: '10px' }}>
                {formatDateShort(v.date)} • {v.shift_name} S{v.slot}
              </div>
              <div
                style={{
                  marginTop: 4,
                  fontWeight: 700,
                  color: !hasColor
                    ? '#64748b'
                    : v.status === 'UNFILLED'
                    ? '#dc2626'
                    : v.color,
                }}
              >
                {!hasColor
                  ? 'Belum diwarnai'
                  : v.status === 'UNFILLED'
                  ? 'UNFILLED'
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
          border: `${isSelected || isNeighbor ? '2.5px' : '1.5px'} solid ${borderColor}`,
          boxShadow: isSelected ? '0 0 0 3px rgba(2,132,199,0.25)' : '0 1px 3px rgba(15,23,42,0.08)',
          cursor: 'pointer',
        },
      };
    });
  }, [
    visibleVertices,
    dateFilter,
    dateIndexMap,
    graphType,
    selectedVertexId,
    selectedNeighborIds,
  ]);

  const flowEdges = useMemo(() => {
    const edgesInScope = activeGraph.edges.filter(
      (e) => visibleIdSet.has(e.source) && visibleIdSet.has(e.target)
    );

    const filteredEdges = showAllEdges
      ? edgesInScope
      : selectedVertexId
      ? edgesInScope.filter(
          (e) => e.source === selectedVertexId || e.target === selectedVertexId
        )
      : [];

    return filteredEdges.map((e) => {
      const touchesSelected =
        selectedVertexId &&
        (e.source === selectedVertexId || e.target === selectedVertexId);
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
          opacity: selectedVertexId && !touchesSelected ? 0.25 : 0.75,
        },
      };
    });
  }, [activeGraph.edges, visibleIdSet, showAllEdges, selectedVertexId]);

  const legendItems = useMemo(() => {
    if (!simulationResult) return [];
    return activeGraph.staffWorkload.filter((s) => s.assignedCount > 0);
  }, [activeGraph, simulationResult]);

  return (
    <div>
      <div className="alert alert-info">
        <div>
          <strong>Konsep Graph Coloring:</strong>{' '}
          <strong>Vertex</strong> = 1 posisi penugasan shift yang harus diisi;{' '}
          <strong>Edge</strong> = konflik waktu / jeda istirahat &lt; 11 jam antarposisi sehingga tidak boleh diisi staf yang sama;{' '}
          <strong>Color</strong> = identitas staf (<span className="mono">staff_id</span>) yang ditugaskan.
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${graphType === 'Dokter' ? 'active' : ''}`}
              onClick={() => {
                setGraphType('Dokter');
                setSelectedVertexId(null);
              }}
            >
              Graf Dokter ({graphs.doctorGraph.stats.vertexCount} Vertex •{' '}
              {graphs.doctorGraph.stats.edgeCount} Edge)
            </button>
            <button
              type="button"
              className={`tab-btn ${graphType === 'Perawat' ? 'active' : ''}`}
              onClick={() => {
                setGraphType('Perawat');
                setSelectedVertexId(null);
              }}
            >
              Graf Perawat ({graphs.nurseGraph.stats.vertexCount} Vertex •{' '}
              {graphs.nurseGraph.stats.edgeCount} Edge)
            </button>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              className="select"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setSelectedVertexId(null);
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
                checked={showAllEdges}
                onChange={(e) => setShowAllEdges(e.target.checked)}
              />
              Tampilkan Semua Edge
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
              onNodeClick={(_, node) => setSelectedVertexId(node.id)}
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
              Detail Vertex
            </div>
            {!selectedVertex ? (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Klik salah satu vertex pada graf untuk melihat detail posisi, degree, tetangga konflik, dan warna staf yang ditugaskan.
              </p>
            ) : (
              <div style={{ fontSize: '0.84rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Vertex ID</div>
                  <div className="mono" style={{ fontWeight: 600 }}>
                    {selectedVertex.id}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Posisi</div>
                  <div style={{ fontWeight: 600 }}>
                    {selectedVertex.profession} • {selectedVertex.unit} • {selectedVertex.shift_name} (Slot {selectedVertex.slot})
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    {formatDateIndo(selectedVertex.date)} ({selectedVertex.start_time}–{selectedVertex.end_time})
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Degree (Jumlah Konflik)</div>
                  <span className="badge badge-blue">{selectedVertex.degree} edge</span>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Warna / Staf Ditugaskan</div>
                  {!selectedVertex.color ? (
                    <span className="badge badge-slate">Belum diwarnai</span>
                  ) : selectedVertex.status === 'UNFILLED' ? (
                    <span className="badge badge-red">UNFILLED</span>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      <span
                        className="color-dot"
                        style={{ background: selectedVertex.color }}
                      />
                      <strong>
                        {selectedVertex.assignedStaffId} — {selectedVertex.assignedStaffName}
                      </strong>
                    </div>
                  )}
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: 4 }}>
                    Tetangga Konflik ({selectedNeighborIds.size})
                  </div>
                  <div style={{ maxHeight: 190, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {Array.from(selectedNeighborIds).map((nid) => (
                      <button
                        key={nid}
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ justifyContent: 'flex-start', fontSize: '0.74rem', padding: '4px 8px' }}
                        onClick={() => setSelectedVertexId(nid)}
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
            Legenda Warna Staf ({graphType})
          </div>
          {!simulationResult ? (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Jalankan simulasi Graph Greedy untuk melihat pemetaan warna setiap staf.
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
              <div className="legend-chip">
                <span className="color-dot" style={{ background: '#ef4444' }} />
                <span>UNFILLED</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
