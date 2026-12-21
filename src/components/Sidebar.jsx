import {
  Activity,
  Award,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  GitGraph,
  LayoutDashboard,
  Play,
  ShieldCheck,
  Users,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard Overview', section: 'Utama', icon: LayoutDashboard },
  { id: 'staff', label: 'Data Staf', section: 'Dataset', icon: Users },
  { id: 'qualifications', label: 'Kualifikasi Staf', section: 'Dataset', icon: Award },
  { id: 'requirements', label: 'Kebutuhan Shift', section: 'Dataset', icon: ClipboardList },
  { id: 'availability', label: 'Ketersediaan Staf', section: 'Dataset', icon: CalendarClock },
  { id: 'graph', label: 'Visualisasi Graph', section: 'Graph Greedy', icon: GitGraph },
  { id: 'simulation', label: 'Simulasi Graph Greedy', section: 'Graph Greedy', icon: Play },
  { id: 'schedule', label: 'Hasil Penjadwalan', section: 'Output & Audit', icon: CheckCircle2 },
  { id: 'validation', label: 'Validasi Jadwal', section: 'Output & Audit', icon: ShieldCheck },
];

export default function Sidebar({ activePage, onSelectPage, isOpen, onClose }) {
  const sections = ['Utama', 'Dataset', 'Graph Greedy', 'Output & Audit'];

  return (
    <>
      <div className={`sidebar-backdrop ${isOpen ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Activity size={22} />
          </div>
          <div>
            <div className="brand-title">HOSPITAL SHIFT</div>
            <div className="brand-subtitle">Graph Greedy Scheduler</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {sections.map((sec) => (
            <div key={sec}>
              <div className="nav-section-label">{sec}</div>
              {NAV_ITEMS.filter((item) => item.section === sec).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                    onClick={() => {
                      onSelectPage(item.id);
                      onClose();
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div>Mini Project EAS MATDIS</div>
          <div>Welsh–Powell Largest Degree First</div>
        </div>
      </aside>
    </>
  );
}
