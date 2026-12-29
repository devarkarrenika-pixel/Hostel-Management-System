import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ClipboardCheck,
  Database,
  FilePlus2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  QrCode,
  ShieldAlert,
  Ticket,
  User,
  Users,
  X,
} from 'lucide-react';
import type { LegalView, PortalSection, SessionUser } from '../../types';
import { Avatar } from '../ui/Shared';

interface NavItem {
  id: PortalSection;
  label: string;
  icon: React.ReactNode;
  count?: number;
  alert?: boolean;
}

const SECTION_TITLES: Record<PortalSection, string> = {
  studentDashboard: 'Dashboard',
  applySection: 'Apply Gatepass',
  myGatepassesSection: 'My Gatepasses',
  movementSection: 'Entry / Exit',
  profileSection: 'My Profile',
  complaintsSection: 'My Complaints',
  newComplaintSection: 'Submit Complaint',
  wardenDashboard: 'Warden Control Center',
  studentsSection: 'Students Directory',
  requestsSection: 'Gatepass Requests',
  historySection: 'Pass History',
  movementWardenSection: 'Entry / Exit Logs',
  emergencySection: 'Emergency Alerts',
  wardenComplaintsSection: 'Complaints',
  allRecordsSection: 'All Records',
  watchmanDashboard: 'Security Console',
  watchmanScannerSection: 'QR Gate Scanner',
  watchmanEmergencySection: 'Emergency SOS Hub',
  watchmanMovementSection: 'Gate Movement Log',
};

export function AppShell({
  user,
  activeSection,
  onNavigate,
  onLogout,
  onOpenSos,
  onOpenLegal,
  counts,
  children,
}: {
  user: SessionUser;
  activeSection: PortalSection;
  onNavigate: (section: PortalSection) => void;
  onLogout: () => void;
  onOpenSos: () => void;
  onOpenLegal: (view: Exclude<LegalView, null>) => void;
  counts: {
    pendingGatepasses: number;
    activeEmergencies: number;
    openComplaints: number;
  };
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: NavItem[] =
    user.role === 'student'
      ? [
          { id: 'studentDashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
          { id: 'applySection', label: 'Apply Gatepass', icon: <FilePlus2 className="h-4 w-4" /> },
          { id: 'myGatepassesSection', label: 'My Gatepasses', icon: <Ticket className="h-4 w-4" /> },
          { id: 'movementSection', label: 'Entry / Exit', icon: <ArrowLeftRight className="h-4 w-4" /> },
          { id: 'complaintsSection', label: 'My Complaints', icon: <MessageSquareWarning className="h-4 w-4" /> },
          { id: 'profileSection', label: 'My Profile', icon: <User className="h-4 w-4" /> },
        ]
      : user.role === 'warden'
      ? [
          { id: 'wardenDashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
          { id: 'studentsSection', label: 'Students Directory', icon: <Users className="h-4 w-4" /> },
          {
            id: 'requestsSection',
            label: 'Gatepass Requests',
            icon: <ClipboardCheck className="h-4 w-4" />,
            count: counts.pendingGatepasses,
          },
          { id: 'historySection', label: 'Pass History', icon: <History className="h-4 w-4" /> },
          { id: 'movementWardenSection', label: 'Entry / Exit Logs', icon: <ArrowLeftRight className="h-4 w-4" /> },
          {
            id: 'emergencySection',
            label: 'Emergency Alerts',
            icon: <AlertTriangle className="h-4 w-4" />,
            count: counts.activeEmergencies,
            alert: counts.activeEmergencies > 0,
          },
          {
            id: 'wardenComplaintsSection',
            label: 'Complaints',
            icon: <MessageSquareWarning className="h-4 w-4" />,
            count: counts.openComplaints,
          },
          { id: 'allRecordsSection', label: 'All Records', icon: <Database className="h-4 w-4" /> },
        ]
      : [
          { id: 'watchmanDashboard', label: 'Security Console', icon: <LayoutDashboard className="h-4 w-4" /> },
          { id: 'watchmanScannerSection', label: 'QR Gate Scanner', icon: <QrCode className="h-4 w-4" /> },
          {
            id: 'watchmanEmergencySection',
            label: 'Emergency SOS',
            icon: <AlertTriangle className="h-4 w-4" />,
            count: counts.activeEmergencies,
            alert: counts.activeEmergencies > 0,
          },
          { id: 'watchmanMovementSection', label: 'Gate Movement Log', icon: <ArrowLeftRight className="h-4 w-4" /> },
        ];

  const roleLabel =
    user.role === 'student'
      ? 'Student Portal'
      : user.role === 'warden'
      ? 'Hostel Warden'
      : 'Campus Security';

  const handleNavClick = (section: PortalSection) => {
    onNavigate(section);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#1A382B] text-[#F9F7F2] select-none border-r border-[#12271E]">
      {/* Brand Masthead */}
      <div className="h-[72px] px-5 border-b border-white/12 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <span className="font-display text-[1.45rem] font-bold text-[#F9F7F2] tracking-[-0.01em] leading-none block truncate">
            DPCOE Pune
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-[#DED8CA] hover:text-white rounded-[2px]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role Context */}
      <div className="px-5 pt-5 pb-2.5">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#E6B89C]">{roleLabel}</p>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {navItems.map((item) => {
          const isActive =
            activeSection === item.id ||
            (item.id === 'complaintsSection' && activeSection === 'newComplaintSection');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-[14.5px] font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#F9F7F2] text-[#1A382B] font-semibold'
                  : 'text-[#E6E2D8] hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={isActive ? 'text-[#9A3412]' : 'text-[#C8D3CD]'}>{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span
                  className={`font-mono tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-[2px] ${
                    item.alert
                      ? 'bg-[#991B1B] text-white'
                      : isActive
                      ? 'bg-[#9A3412] text-white'
                      : 'bg-white/15 text-[#F9F7F2]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}

        {user.role === 'student' && (
          <div className="pt-4 mt-4 border-t border-white/12">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenSos();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 text-[14px] font-semibold text-white bg-[#9A3412] hover:bg-[#7C2D12] rounded-[3px] transition-colors whitespace-nowrap"
            >
              <ShieldAlert className="h-4 w-4" />
              Emergency SOS
            </button>
          </div>
        )}
      </nav>

      {/* Bottom Legal & Logout */}
      <div className="p-3 border-t border-white/12 space-y-2 shrink-0">
        <div className="px-2 flex items-center gap-3 font-mono text-[10.5px] text-[#C8D3CD]">
          <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-white">
            Privacy
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-white">
            Terms
          </button>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 text-[14px] font-medium text-[#E6E2D8] hover:bg-white/10 hover:text-white rounded-[3px] transition-colors"
        >
          <LogOut className="h-4 w-4 text-[#C8D3CD]" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F9F7F2] text-[#1C2421]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1C2421]/55" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-68 max-w-[84vw] h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Masthead Header */}
        <header className="h-[72px] sticky top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E6E2D8] px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#1A382B] rounded-[2px] hover:bg-[#F1EDE4]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.1em] text-[#9A3412] whitespace-nowrap">
                {roleLabel}
              </span>
              <span className="hidden sm:inline text-[#D5CEBF]" aria-hidden="true">
                /
              </span>
              <h2 className="font-display text-[1.45rem] font-bold text-[#1A382B] truncate leading-none">
                {SECTION_TITLES[activeSection]}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline font-mono text-[11px] font-bold tracking-[0.05em] text-[#1A382B] bg-[#F1EDE4] border border-[#DED8CA] px-2.5 py-1 rounded-[2px] whitespace-nowrap tabular-nums">
              Curfew 09:30 PM
            </span>
            <div className="hidden md:block h-5 w-px bg-[#E6E2D8]" aria-hidden="true" />
            <div className="flex items-center gap-2.5">
              <Avatar name={user.name} src={user.photoUrl} size="md" />
              <div className="hidden sm:block text-right leading-tight">
                <p className="text-[13.5px] font-semibold text-[#1C2421] whitespace-nowrap">{user.name}</p>
                <p className="text-[11px] font-mono text-[#5C6763] tabular-nums whitespace-nowrap">
                  {user.id}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Active Page Canvas */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1280px] w-full mx-auto">
          <div key={activeSection} className="animate-view">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
