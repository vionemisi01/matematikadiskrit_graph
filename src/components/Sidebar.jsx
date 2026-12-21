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
  { id: 'overview', label: 'Ringkasan Jadwal', section: 'Utama', icon: LayoutDashboard },
  { id: 'simulation', label: 'Buat Jadwal Otomatis', section: 'Penyusunan Jadwal', icon: Play },
  { id: 'schedule', label: 'Hasil Penjadwalan', section: 'Penyusunan Jadwal', icon: CheckCircle2 },
  { id: 'validation', label: 'Cek Aturan & Bentrok', section: 'Penyusunan Jadwal', icon: ShieldCheck },
  { id: 'graph', label: 'Peta Bentrok Shift', section: 'Tampilan Lanjutan', icon: GitGraph },
  { id: 'staff', label: 'Data Staf', section: 'Data Rumah Sakit', icon: Users },
  { id: 'qualifications', label: 'Kualifikasi Staf', section: 'Data Rumah Sakit', icon: Award },
  { id: 'requirements', label: 'Kebutuhan Shift', section: 'Data Rumah Sakit', icon: ClipboardList },
  { id: 'availability', label: 'Ketersediaan Staf', section: 'Data Rumah Sakit', icon: CalendarClock },
];

export default function Sidebar({ activePage, onSelectPage, isOpen, onClose }) {
  const sections = ['Utama', 'Penyusunan Jadwal', 'Tampilan Lanjutan', 'Data Rumah Sakit'];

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
            <div className="brand-subtitle">Penjadwalan Staf Medis</div>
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
          <div>Sistem Penjadwalan Staf Medis</div>
          <div>Unit IGD • ICU • Rawat Inap</div>
        </div>
      </aside>
    </>
  );
}
