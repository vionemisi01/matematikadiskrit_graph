import { useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar.jsx';
import { loadHospitalDataset } from './utils/csvLoader.js';
import { buildConflictGraphs } from './algorithms/graphBuilder.js';
import { runAllGreedyColoring } from './algorithms/greedyColoring.js';
import { validateSchedule } from './algorithms/validation.js';
import OverviewPage from './pages/OverviewPage.jsx';
import StaffPage from './pages/StaffPage.jsx';
import QualificationsPage from './pages/QualificationsPage.jsx';
import RequirementsPage from './pages/RequirementsPage.jsx';
import AvailabilityPage from './pages/AvailabilityPage.jsx';
import GraphPage from './pages/GraphPage.jsx';
import SimulationPage from './pages/SimulationPage.jsx';
import SchedulePage from './pages/SchedulePage.jsx';
import ValidationPage from './pages/ValidationPage.jsx';

const STORAGE_KEY = 'hss_simulation_state_v1';

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [dataset, setDataset] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [graphGenerated, setGraphGenerated] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);

  useEffect(() => {
    let active = true;
    loadHospitalDataset()
      .then((data) => {
        if (!active) return;
        setDataset(data);
        setLoadingData(false);

        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed.graphGenerated) setGraphGenerated(true);
            if (parsed.hasSimulated) {
              const built = buildConflictGraphs(
                data.requirements,
                Number(data.rulesMap.min_rest_hours ?? 11)
              );
              const result = runAllGreedyColoring({
                doctorGraph: built.doctorGraph,
                nurseGraph: built.nurseGraph,
                staff: data.staff,
                qualifications: data.qualifications,
                availability: data.availability,
                rulesMap: data.rulesMap,
              });
              setSimulationResult(result);
            }
          }
        } catch {
          // Abaikan error penyimpanan lokal jika tidak tersedia
        }
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Gagal memuat data penjadwalan rumah sakit.');
        setLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const graphs = useMemo(() => {
    if (!dataset) return null;
    return buildConflictGraphs(
      dataset.requirements,
      Number(dataset.rulesMap.min_rest_hours ?? 11)
    );
  }, [dataset]);

  const validationResult = useMemo(() => {
    if (!dataset || !simulationResult) return null;
    return validateSchedule({
      assignments: simulationResult.allAssignments,
      staff: dataset.staff,
      qualifications: dataset.qualifications,
      availability: dataset.availability,
      rulesMap: dataset.rulesMap,
    });
  }, [dataset, simulationResult]);

  const saveStorage = (nextGraphGenerated, nextHasSimulated) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          graphGenerated: nextGraphGenerated,
          hasSimulated: nextHasSimulated,
        })
      );
    } catch {
      // Abaikan jika penyimpanan penuh atau diblokir
    }
  };

  const handleGenerateGraph = () => {
    setGraphGenerated(true);
    saveStorage(true, Boolean(simulationResult));
  };

  const handleRunSimulation = () => {
    if (!dataset || !graphs) return;
    setIsSimulating(true);
    setGraphGenerated(true);

    setTimeout(() => {
      const result = runAllGreedyColoring({
        doctorGraph: graphs.doctorGraph,
        nurseGraph: graphs.nurseGraph,
        staff: dataset.staff,
        qualifications: dataset.qualifications,
        availability: dataset.availability,
        rulesMap: dataset.rulesMap,
      });
      setSimulationResult(result);
      setIsSimulating(false);
      saveStorage(true, true);
    }, 150);
  };

  const handleResetSimulation = () => {
    setSimulationResult(null);
    setGraphGenerated(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Abaikan
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu size={20} />
            </button>
            <div>
              <div className="topbar-title">{activeNav.label}</div>
              <div className="topbar-subtitle">
                HOSPITAL SHIFT SCHEDULER • Periode 4–10 Januari 2027
              </div>
            </div>
          </div>

          <div className="topbar-badges">
            <span className="badge badge-blue">45 Staf • 189 Posisi</span>
            {simulationResult ? (
              <span className="badge badge-green">
                Terisi {simulationResult.summary.totalFilled}/{simulationResult.summary.totalSlots} ({simulationResult.summary.fillRate}%)
              </span>
            ) : (
              <span className="badge badge-slate">Jadwal Belum Dibuat</span>
            )}
            {validationResult && (
              <span
                className={`badge ${
                  validationResult.overallStatus === 'PASS' ? 'badge-green' : 'badge-red'
                }`}
              >
                {validationResult.overallStatus === 'PASS'
                  ? 'Siap Dipakai'
                  : 'Perlu Penyesuaian'}
              </span>
            )}
          </div>
        </header>

        <main className="content-container">
          {loadingData && (
            <div className="card">
              <div className="card-title">Memuat Data Penjadwalan...</div>
              <p style={{ color: 'var(--text-muted)', marginTop: 6, fontSize: '0.88rem' }}>
                Menyiapkan daftar staf, kualifikasi unit, ketersediaan, dan kebutuhan shift rumah sakit.
              </p>
            </div>
          )}

          {loadError && (
            <div className="alert alert-danger">
              <div>
                <strong>Terjadi Kendala:</strong> {loadError}
              </div>
            </div>
          )}

          {!loadingData && !loadError && dataset && graphs && (
            <>
              {activePage === 'overview' && (
                <OverviewPage
                  dataset={dataset}
                  graphs={graphs}
                  simulationResult={simulationResult}
                  validationResult={validationResult}
                  isSimulating={isSimulating}
                  onNavigate={setActivePage}
                  onRunSimulation={handleRunSimulation}
                  onResetSimulation={handleResetSimulation}
                />
              )}
              {activePage === 'staff' && <StaffPage staff={dataset.staff} />}
              {activePage === 'qualifications' && (
                <QualificationsPage
                  staff={dataset.staff}
                  qualifications={dataset.qualifications}
                  availability={dataset.availability}
                  simulationResult={simulationResult}
                />
              )}
              {activePage === 'requirements' && (
                <RequirementsPage requirements={dataset.requirements} />
              )}
              {activePage === 'availability' && (
                <AvailabilityPage staff={dataset.staff} availability={dataset.availability} />
              )}
              {activePage === 'graph' && (
                <GraphPage graphs={graphs} simulationResult={simulationResult} />
              )}
              {activePage === 'simulation' && (
                <SimulationPage
                  graphs={graphs}
                  graphGenerated={graphGenerated}
                  simulationResult={simulationResult}
                  isSimulating={isSimulating}
                  onGenerateGraph={handleGenerateGraph}
                  onRunGreedy={handleRunSimulation}
                  onResetSimulation={handleResetSimulation}
                />
              )}
              {activePage === 'schedule' && (
                <SchedulePage simulationResult={simulationResult} />
              )}
              {activePage === 'validation' && (
                <ValidationPage validationResult={validationResult} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
