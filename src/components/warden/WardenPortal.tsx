import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Eye,
  MapPin,
  QrCode,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type {
  Complaint,
  ComplaintStatus,
  EmergencyAlert,
  Gatepass,
  GatepassStatus,
  MovementLog,
  StudentRecord,
  WardenSection,
} from '../../types';
import { exportRowsToCsv, formatDisplayTime, formatShortDate } from '../../utils/helpers';
import {
  Avatar,
  EmptyState,
  GatepassPrintModal,
  KpiStrip,
  Modal,
  StatusLabel,
} from '../ui/Shared';
import { EmergencyOverviewMap } from '../ui/EmergencyMap';
import { HighlightCarousel } from '../ui/HighlightCarousel';
import { CAMPUS_IMAGES } from '../../store/portalStore';

export function WardenPortal({
  section,
  onNavigate,
  students,
  gatepasses,
  movements,
  emergencies,
  complaints,
  onReviewGatepass,
  onResolveEmergency,
  onUpdateComplaint,
  onRefresh,
}: {
  section: WardenSection;
  onNavigate: (s: WardenSection) => void;
  students: StudentRecord[];
  gatepasses: Gatepass[];
  movements: MovementLog[];
  emergencies: EmergencyAlert[];
  complaints: Complaint[];
  onReviewGatepass: (id: string, status: GatepassStatus, remark: string) => void;
  onResolveEmergency: (id: string) => void;
  onUpdateComplaint: (id: string, status: ComplaintStatus, note?: string) => void;
  onRefresh: () => void;
}) {
  const [studentSearch, setStudentSearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'All' | GatepassStatus>('All');
  const [historySearch, setHistorySearch] = useState('');
  const [movementFilter, setMovementFilter] = useState<'ALL' | 'EXIT' | 'ENTRY'>('ALL');
  const [movementSearch, setMovementSearch] = useState('');
  const [complaintSearch, setComplaintSearch] = useState('');
  const [complaintStatus, setComplaintStatus] = useState<'All' | ComplaintStatus>('All');
  const [remarksById, setRemarksById] = useState<Record<string, string>>({});
  const [selectedQr, setSelectedQr] = useState<Gatepass | null>(null);
  const [photoPreview, setPhotoPreview] = useState<MovementLog | null>(null);
  const [arTab, setArTab] = useState<'students' | 'movements' | 'gatepasses'>('students');
  const [arSearch, setArSearch] = useState('');
  const [focusedEmergencyId, setFocusedEmergencyId] = useState<string | null>(null);

  const pendingPasses = useMemo(() => gatepasses.filter((g) => g.status === 'Pending'), [gatepasses]);
  const activeEmergencies = useMemo(() => emergencies.filter((e) => e.status !== 'Resolved'), [emergencies]);
  const openComplaints = useMemo(() => complaints.filter((c) => c.status !== 'Resolved'), [complaints]);

  const photoByStudent = useMemo(() => {
    const map: Record<string, string | undefined> = {};
    students.forEach((s) => {
      map[s.id.toLowerCase()] = s.photoUrl;
    });
    return map;
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.room.toLowerCase().includes(q) ||
        s.block.toLowerCase().includes(q) ||
        s.branch.toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  if (section === 'wardenDashboard') {
    return (
      <div className="space-y-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Administration Overview
          </p>
          <h1 className="mt-1.5 font-display text-4xl sm:text-[2.6rem] font-bold text-[#1A382B] tracking-tight leading-none">
            Warden Control Center
          </h1>
        </div>

        <HighlightCarousel
          slides={[
            {
              id: 'w-pending',
              kicker: 'Gatepass Approvals',
              title: 'Review Student Leave Applications',
              description:
                'Approve or decline pending hostel gatepass requests with parent verification remarks. Decisions sync instantly to Campus Security.',
              metric: String(pendingPasses.length),
              metricLabel: 'Awaiting Review',
              image: CAMPUS_IMAGES.hostelQuad,
              accent: 'navy',
              actionLabel: 'Open Approval Queue',
              onAction: () => onNavigate('requestsSection'),
              secondaryLabel: 'Pass History',
              onSecondary: () => onNavigate('historySection'),
            },
            {
              id: 'w-emerg',
              kicker: 'Emergency Monitoring',
              title: 'Live GPS Distress Tracking',
              description:
                'Monitor active student SOS alerts on Google Maps with real-time device coordinates, contact numbers, and resolution status.',
              metric: String(activeEmergencies.length),
              metricLabel: 'Active Alerts',
              image: CAMPUS_IMAGES.gateHero,
              imagePosition: 'object-[22%_center]',
              accent: activeEmergencies.length > 0 ? 'crimson' : 'teal',
              actionLabel: 'Open Emergency Alerts',
              onAction: () => onNavigate('emergencySection'),
              secondaryLabel: 'Movement Logs',
              onSecondary: () => onNavigate('movementWardenSection'),
            },
            {
              id: 'w-records',
              kicker: 'Hostel Oversight',
              title: 'Student Records & Complaint Triage',
              description:
                'Access permanent resident archives, export movement history to CSV, and update auto-prioritized maintenance complaints.',
              metric: String(openComplaints.length),
              metricLabel: 'Open Complaints',
              image: CAMPUS_IMAGES.securityHub,
              accent: 'teal',
              actionLabel: 'Review Complaints',
              onAction: () => onNavigate('wardenComplaintsSection'),
              secondaryLabel: 'All Records',
              onSecondary: () => onNavigate('allRecordsSection'),
            },
          ]}
        />

        <KpiStrip
          items={[
            { label: 'Registered Students', value: students.length },
            {
              label: 'Pending Requests',
              value: pendingPasses.length,
              tone: pendingPasses.length > 0 ? 'warning' : 'default',
            },
            {
              label: 'Active Emergencies',
              value: activeEmergencies.length,
              tone: activeEmergencies.length > 0 ? 'alert' : 'success',
            },
            { label: 'Open Complaints', value: openComplaints.length },
          ]}
        />

        {/* Quick Operational Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Review Pending Gatepasses',
              detail: `${pendingPasses.length} awaiting decision`,
              target: 'requestsSection' as WardenSection,
            },
            {
              title: 'Inspect Movement Logs',
              detail: `${movements.length} total gate records`,
              target: 'movementWardenSection' as WardenSection,
            },
            {
              title: 'Emergency Monitoring',
              detail: `${activeEmergencies.length} active alert(s)`,
              target: 'emergencySection' as WardenSection,
            },
            {
              title: 'Student Directory',
              detail: `${students.length} registered residents`,
              target: 'studentsSection' as WardenSection,
            },
          ].map((item, idx) => (
            <button
              key={item.title}
              type="button"
              onClick={() => onNavigate(item.target)}
              className={`text-left p-5 bg-white border border-[#E6E2D8] rounded-[3px] card-interactive animate-card ${['stagger-1', 'stagger-2', 'stagger-3', 'stagger-4'][idx]}`}
            >
              <p className="font-display text-xl font-bold text-[#1A382B] leading-snug">{item.title}</p>
              <p className="mt-2 text-[11px] font-bold text-[#9A3412] font-mono uppercase tracking-[0.06em] tabular-nums">
                {item.detail}
              </p>
            </button>
          ))}
        </div>

        {/* Pending Queue Snapshot */}
        <div className="bg-white border border-[#E6E2D8] rounded-[3px] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E6E2D8] bg-[#FAF8F5] flex items-center justify-between">
            <h3 className="font-display text-2xl font-bold text-[#1A382B]">Gatepasses Awaiting Review</h3>
            <button
              type="button"
              onClick={() => onNavigate('requestsSection')}
              className="font-mono text-[11px] uppercase tracking-[0.1em] font-bold text-[#1A382B] hover:text-[#9A3412] hover:underline"
            >
              Open Full Queue
            </button>
          </div>
          {pendingPasses.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5C6763]">
              All pending gatepass requests have been reviewed.
            </div>
          ) : (
            <div className="divide-y divide-[#E6E2D8]">
              {pendingPasses.slice(0, 4).map((p) => (
                <div key={p.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF8F5]/60 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={p.studentName} src={photoByStudent[p.studentId.toLowerCase()]} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C2421] truncate">
                        {p.studentName}{' '}
                        <span className="font-mono font-normal text-xs text-[#5C6763] ml-1">
                          {p.studentId} · {p.room}
                        </span>
                      </p>
                      <p className="text-xs text-[#5C6763] truncate mt-0.5">{p.purpose}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onReviewGatepass(p.id, 'Approved', 'Approved by Warden.')}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] whitespace-nowrap"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onReviewGatepass(p.id, 'Rejected', 'Declined by Warden.')}
                      className="px-3.5 py-1.5 text-xs font-semibold text-[#9A3412] bg-[#9A3412]/8 border border-[#9A3412]/30 rounded-[2px] hover:bg-[#9A3412]/15 whitespace-nowrap"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (section === 'studentsSection') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
              Resident Directory
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
              Registered Hostel Students
            </h1>
            <p className="mt-1.5 text-sm text-[#5C6763]">
              Complete directory of residents across Blocks A–D.
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="h-4 w-4 text-[#5C6763] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Search student name, ID or room..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421]"
            />
          </div>
        </div>

        <div className="bg-white border border-[#E6E2D8] rounded-[3px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-b border-[#E6E2D8] font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763]">
                <tr>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Roll / PRN</th>
                  <th className="px-6 py-3">Room / Block</th>
                  <th className="px-6 py-3">Branch</th>
                  <th className="px-6 py-3">Contact</th>
                  <th className="px-6 py-3">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8]">
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-[#FAF8F5]/80">
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} src={s.photoUrl} size="sm" />
                        <span className="font-semibold text-[#1C2421]">{s.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#1A382B] tabular-nums whitespace-nowrap">
                      {s.id}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#1C2421] tabular-nums whitespace-nowrap">
                      {s.room} · {s.block} · {s.floor}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#5C6763] whitespace-nowrap">{s.branch}</td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#1C2421] tabular-nums whitespace-nowrap">
                      {s.contact}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#5C6763]">{s.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredStudents.length === 0 && (
            <div className="p-8 text-center text-sm text-[#5C6763]">No students match your search.</div>
          )}
        </div>
      </div>
    );
  }

  if (section === 'requestsSection') {
    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Approval Queue
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
            Pending Gatepass Requests
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6763]">
            Review leave details, add optional warden remarks, and approve or reject applications.
          </p>
        </div>

        {pendingPasses.length === 0 ? (
          <EmptyState
            title="No pending requests"
            description="Every submitted student gatepass request has been processed."
            actionLabel="View Pass History"
            onAction={() => onNavigate('historySection')}
          />
        ) : (
          <div className="space-y-4">
            {pendingPasses.map((p) => (
              <div key={p.id} className="bg-white border border-[#E6E2D8] rounded-[3px] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <Avatar name={p.studentName} src={photoByStudent[p.studentId.toLowerCase()]} size="lg" />
                    <div>
                      <h4 className="font-display text-2xl font-bold text-[#1A382B] leading-tight">{p.studentName}</h4>
                      <p className="text-xs font-mono text-[#5C6763] tabular-nums mt-0.5">
                        {p.studentId} · Room {p.room} · {p.block} · {p.branch}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs font-bold text-[#1A382B] tabular-nums">{p.id}</p>
                    <p className="font-mono text-xs text-[#5C6763] tabular-nums mt-0.5">
                      {formatShortDate(p.date)} · {formatDisplayTime(p.time)} · {p.days}{' '}
                      {p.days === 1 ? 'day' : 'days'}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#1C2421] leading-relaxed">{p.purpose}</p>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-4 border-t border-[#E6E2D8]">
                  <input
                    value={remarksById[p.id] || ''}
                    onChange={(e) => setRemarksById((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    placeholder="Optional warden remark (e.g. Parent consent verified)..."
                    className="flex-1 px-3 py-2 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421]"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onReviewGatepass(p.id, 'Approved', remarksById[p.id] || '')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onReviewGatepass(p.id, 'Rejected', remarksById[p.id] || '')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#9A3412] bg-[#9A3412]/8 border border-[#9A3412]/30 rounded-[2px] hover:bg-[#9A3412]/15 whitespace-nowrap"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (section === 'historySection') {
    const filtered = gatepasses.filter((g) => {
      if (historyFilter !== 'All' && g.status !== historyFilter) return false;
      const q = historySearch.trim().toLowerCase();
      if (!q) return true;
      return (
        g.id.toLowerCase().includes(q) ||
        g.studentName.toLowerCase().includes(q) ||
        g.studentId.toLowerCase().includes(q) ||
        g.purpose.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Audit Ledger
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
            Gatepass Audit History
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6763]">Permanent record of approved, rejected, and pending passes.</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 border-b border-[#E6E2D8]">
            {(['All', 'Approved', 'Pending', 'Rejected'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setHistoryFilter(s)}
                className={`px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.08em] font-bold border-b-2 -mb-px whitespace-nowrap transition-colors ${
                  historyFilter === s
                    ? 'border-[#9A3412] text-[#1A382B]'
                    : 'border-transparent text-[#5C6763] hover:text-[#1C2421]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-[#5C6763] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search pass ID or student..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421]"
            />
          </div>
        </div>

        <div className="bg-white border border-[#E6E2D8] rounded-[3px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-b border-[#E6E2D8] font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763]">
                <tr>
                  <th className="px-6 py-3">Pass ID</th>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Departure</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Warden Remark</th>
                  <th className="px-6 py-3 text-right">Pass</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8]">
                {filtered.map((g) => (
                  <tr key={g.id} className="hover:bg-[#FAF8F5]/80">
                    <td className="px-6 py-3.5 font-mono text-xs text-[#1A382B] tabular-nums whitespace-nowrap">
                      {g.id}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-[#1C2421]">{g.studentName}</p>
                      <p className="font-mono text-[11px] text-[#5C6763] tabular-nums">
                        {g.studentId} · {g.room}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#5C6763] tabular-nums whitespace-nowrap">
                      {formatShortDate(g.date)} · {formatDisplayTime(g.time)}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusLabel status={g.status} />
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#5C6763] max-w-xs truncate">
                      {g.wardenRemark || '—'}
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedQr(g)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A382B] hover:text-[#9A3412] hover:underline"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <GatepassPrintModal
          gatepass={selectedQr}
          studentPhoto={selectedQr ? photoByStudent[selectedQr.studentId.toLowerCase()] : undefined}
          onClose={() => setSelectedQr(null)}
        />
      </div>
    );
  }

  if (section === 'movementWardenSection') {
    const filtered = movements.filter((m) => {
      if (movementFilter !== 'ALL' && m.type !== movementFilter) return false;
      const q = movementSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        m.studentName.toLowerCase().includes(q) ||
        m.studentId.toLowerCase().includes(q) ||
        m.gatepassId.toLowerCase().includes(q) ||
        (m.remark || '').toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Movement Audit
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
            Entry / Exit Tracking Logs
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6763]">Timestamped student departures, entries, and curfew notices.</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={movementFilter}
            onChange={(e) => setMovementFilter(e.target.value as 'ALL' | 'EXIT' | 'ENTRY')}
            className="px-3.5 py-2 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] text-[#1C2421]"
          >
            <option value="ALL">All Movements</option>
            <option value="EXIT">Left Hostel (Exits)</option>
            <option value="ENTRY">Reached Hostel (Entries)</option>
          </select>
          <div className="relative w-full sm:w-80">
            <Search className="h-4 w-4 text-[#5C6763] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={movementSearch}
              onChange={(e) => setMovementSearch(e.target.value)}
              placeholder="Search student, pass ID, or remark..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] text-[#1C2421]"
            />
          </div>
        </div>

        <div className="bg-white border border-[#E6E2D8] rounded-[3px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-b border-[#E6E2D8] font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763]">
                <tr>
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Pass ID</th>
                  <th className="px-6 py-3">Movement</th>
                  <th className="px-6 py-3">Security Remark</th>
                  <th className="px-6 py-3 text-right">Photo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8]">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF8F5]/80">
                    <td className="px-6 py-3.5 font-mono text-xs text-[#1C2421] tabular-nums whitespace-nowrap">
                      {m.timestamp}
                      {m.isLateCurfew && (
                        <span className="block text-[11px] text-[#9A3412] font-bold mt-0.5">
                          Late Curfew (&gt;09:30 PM)
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-[#1C2421]">{m.studentName}</p>
                      <p className="font-mono text-[11px] text-[#5C6763] tabular-nums">
                        {m.studentId} · {m.room}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#5C6763] tabular-nums whitespace-nowrap">
                      {m.gatepassId}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusLabel status={m.type} />
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#5C6763]">
                      {m.remark || '—'}
                      <span className="block text-[11px] text-[#5C6763]/70 mt-0.5">{m.recordedBy}</span>
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      {m.photoDataUrl ? (
                        <button
                          type="button"
                          onClick={() => setPhotoPreview(m)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A382B] hover:text-[#9A3412] hover:underline"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      ) : (
                        <span className="text-xs text-[#5C6763]/60">No photo</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          open={Boolean(photoPreview)}
          title="Verification Snapshot"
          subtitle={photoPreview ? `${photoPreview.studentName} · ${photoPreview.timestamp}` : undefined}
          onClose={() => setPhotoPreview(null)}
        >
          {photoPreview?.photoDataUrl && (
            <img
              src={photoPreview.photoDataUrl}
              alt="Gate verification snapshot"
              className="w-full rounded-[2px] border border-[#E6E2D8]"
            />
          )}
        </Modal>
      </div>
    );
  }

  if (section === 'emergencySection') {
    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Rapid Response Desk
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
            Emergency Alerts
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6763]">
            Track live student SOS locations on the map and mark alerts resolved once handled.
          </p>
        </div>

        <EmergencyOverviewMap
          alerts={emergencies}
          focusedAlertId={focusedEmergencyId}
          onSelectAlert={setFocusedEmergencyId}
        />

        {emergencies.length === 0 ? (
          <EmptyState
            title="No emergency alerts"
            description="No student SOS alerts have been triggered."
          />
        ) : (
          <div className="space-y-4">
            {emergencies.map((em) => (
              <div
                key={em.id}
                className={`bg-white border rounded-[3px] p-6 space-y-3 ${
                  em.status !== 'Resolved' ? 'border-[#9A3412]' : 'border-[#E6E2D8]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#5C6763]">
                      <span className="font-mono font-bold text-[#1C2421] tabular-nums">{em.id}</span>
                      <span aria-hidden="true">·</span>
                      <StatusLabel status={em.status} />
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{em.createdAt}</span>
                    </div>
                    <h4 className="font-display text-2xl font-bold text-[#1A382B] mt-1">
                      {em.studentName}{' '}
                      <span className="font-mono text-xs font-normal text-[#5C6763] ml-1">
                        {em.studentId} · Room {em.room} ({em.block})
                      </span>
                    </h4>
                  </div>

                  {em.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() => onResolveEmergency(em.id)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] whitespace-nowrap"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>

                <p className="text-sm text-[#1C2421]">{em.message}</p>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6E2D8] text-xs text-[#5C6763]">
                  <span>
                    Location: <span className="text-[#1C2421] font-medium">{em.location}</span> · Contact:{' '}
                    <span className="font-mono text-[#1C2421] tabular-nums">{em.contact}</span>
                  </span>

                  {em.liveLocation ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#1C2421]">
                        <MapPin className="h-3.5 w-3.5 text-[#9A3412]" />
                        {em.liveLocation.lat.toFixed(5)}, {em.liveLocation.lng.toFixed(5)}
                        {typeof em.liveLocation.accuracy === 'number'
                          ? ` (±${Math.round(em.liveLocation.accuracy)}m)`
                          : ''}
                        {' · '}
                        {em.liveLocation.isSharing ? 'Live' : 'Last known'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFocusedEmergencyId(em.id)}
                        className="font-semibold text-[#1A382B] hover:text-[#9A3412] hover:underline whitespace-nowrap"
                      >
                        Focus Map
                      </button>
                      <a
                        href={`https://www.google.com/maps?q=${em.liveLocation.lat},${em.liveLocation.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#1A382B] hover:text-[#9A3412] hover:underline whitespace-nowrap"
                      >
                        Google Maps
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ) : (
                    <span className="text-[#5C6763]/70">No live GPS attached</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (section === 'wardenComplaintsSection') {
    const filtered = complaints.filter((c) => {
      if (complaintStatus !== 'All' && c.status !== complaintStatus) return false;
      const q = complaintSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q) ||
        c.room.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Maintenance Triage
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
            Hostel Complaints
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6763]">
            Review student maintenance tickets and update resolution statuses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-[#5C6763] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={complaintSearch}
              onChange={(e) => setComplaintSearch(e.target.value)}
              placeholder="Search complaints..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] text-[#1C2421]"
            />
          </div>
          <select
            value={complaintStatus}
            onChange={(e) => setComplaintStatus(e.target.value as 'All' | ComplaintStatus)}
            className="px-3.5 py-2 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] text-[#1C2421]"
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        <div className="bg-white border border-[#E6E2D8] rounded-[3px] divide-y divide-[#E6E2D8]">
          {filtered.map((c) => (
            <div key={c.id} className="p-6 space-y-3 hover:bg-[#FAF8F5]/60 transition-colors">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C6763]">
                    <span className="font-mono font-bold text-[#1A382B] tabular-nums">{c.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{c.category}</span>
                    <span aria-hidden="true">·</span>
                    <StatusLabel status={c.priority} />
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Room {c.room} ({c.studentName})
                    </span>
                  </div>
                  <h4 className="font-display text-2xl font-bold text-[#1A382B] mt-1">{c.title}</h4>
                </div>
                <select
                  aria-label={`Update status for ${c.id}`}
                  value={c.status}
                  onChange={(e) => onUpdateComplaint(c.id, e.target.value as ComplaintStatus)}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] text-[#1C2421]"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
              <p className="text-sm text-[#5C6763]">{c.description}</p>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="p-8 text-center text-sm text-[#5C6763]">No complaints match your filter.</div>
          )}
        </div>
      </div>
    );
  }

  // allRecordsSection — Persistent Database Archive
  const arQ = arSearch.trim().toLowerCase();
  const handleExportCsv = () => {
    if (arTab === 'students') {
      exportRowsToCsv(
        'dpcoe_students.csv',
        ['Student ID', 'Name', 'Room', 'Block', 'Floor', 'Branch', 'Contact', 'Email', 'Registered At'],
        students.map((s) => [s.id, s.name, s.room, s.block, s.floor, s.branch, s.contact, s.email, s.registeredAt])
      );
    } else if (arTab === 'movements') {
      exportRowsToCsv(
        'dpcoe_movements.csv',
        ['Movement ID', 'Gatepass ID', 'Student ID', 'Student Name', 'Type', 'Timestamp', 'Recorded By', 'Remark'],
        movements.map((m) => [m.id, m.gatepassId, m.studentId, m.studentName, m.type, m.timestamp, m.recordedBy, m.remark])
      );
    } else {
      exportRowsToCsv(
        'dpcoe_gatepasses.csv',
        ['Gatepass ID', 'Student ID', 'Student Name', 'Room', 'Date', 'Time', 'Days', 'Status', 'Purpose', 'Remark'],
        gatepasses.map((g) => [g.id, g.studentId, g.studentName, g.room, g.date, g.time, g.days, g.status, g.purpose, g.wardenRemark])
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Institutional Archive
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
            All Records
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6763]">
            Complete persistent record of registered students, movement logs, and gatepasses.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      <KpiStrip
        items={[
          { label: 'Registered Students', value: students.length },
          { label: 'Total Gatepasses', value: gatepasses.length },
          { label: 'Total Movements', value: movements.length },
          { label: 'Total Complaints', value: complaints.length },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 border-b border-[#E6E2D8]" role="tablist">
          {(
            [
              { id: 'students', label: 'Registered Students' },
              { id: 'movements', label: 'All Movements' },
              { id: 'gatepasses', label: 'All Gatepasses' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={arTab === t.id}
              onClick={() => setArTab(t.id)}
              className={`px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.08em] font-bold border-b-2 -mb-px whitespace-nowrap transition-colors ${
                arTab === t.id
                  ? 'border-[#9A3412] text-[#1A382B]'
                  : 'border-transparent text-[#5C6763] hover:text-[#1C2421]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-[#5C6763] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={arSearch}
            onChange={(e) => setArSearch(e.target.value)}
            placeholder="Filter current table..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] text-[#1C2421]"
          />
        </div>
      </div>

      <div className="bg-white border border-[#E6E2D8] rounded-[3px] overflow-hidden">
        <div className="overflow-x-auto">
          {arTab === 'students' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-b border-[#E6E2D8] font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763]">
                <tr>
                  <th className="px-6 py-3">Roll ID</th>
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Room / Block</th>
                  <th className="px-6 py-3">Branch</th>
                  <th className="px-6 py-3">Contact</th>
                  <th className="px-6 py-3">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8]">
                {students
                  .filter((s) => !arQ || `${s.id} ${s.name} ${s.room} ${s.branch}`.toLowerCase().includes(arQ))
                  .map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAF8F5]/80">
                      <td className="px-6 py-3 font-mono text-xs text-[#1A382B] tabular-nums">{s.id}</td>
                      <td className="px-6 py-3 font-semibold text-[#1C2421]">{s.name}</td>
                      <td className="px-6 py-3 font-mono text-xs text-[#1C2421] tabular-nums">
                        {s.room} · {s.block}
                      </td>
                      <td className="px-6 py-3 text-xs text-[#5C6763]">{s.branch}</td>
                      <td className="px-6 py-3 font-mono text-xs text-[#1C2421] tabular-nums">{s.contact}</td>
                      <td className="px-6 py-3 font-mono text-xs text-[#5C6763] tabular-nums">
                        {formatShortDate(s.registeredAt)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {arTab === 'movements' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-b border-[#E6E2D8] font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763]">
                <tr>
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="px-6 py-3">Pass ID</th>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Officer / Source</th>
                  <th className="px-6 py-3">Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8]">
                {movements
                  .filter((m) => !arQ || `${m.gatepassId} ${m.studentName} ${m.studentId} ${m.remark || ''}`.toLowerCase().includes(arQ))
                  .map((m) => (
                    <tr key={m.id} className="hover:bg-[#FAF8F5]/80">
                      <td className="px-6 py-3 font-mono text-xs text-[#1C2421] tabular-nums whitespace-nowrap">{m.timestamp}</td>
                      <td className="px-6 py-3 font-mono text-xs text-[#5C6763] tabular-nums whitespace-nowrap">{m.gatepassId}</td>
                      <td className="px-6 py-3 font-semibold text-[#1C2421] whitespace-nowrap">{m.studentName}</td>
                      <td className="px-6 py-3">
                        <StatusLabel status={m.type} />
                      </td>
                      <td className="px-6 py-3 text-xs text-[#5C6763] whitespace-nowrap">{m.recordedBy}</td>
                      <td className="px-6 py-3 text-xs text-[#5C6763]">{m.remark || '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {arTab === 'gatepasses' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-b border-[#E6E2D8] font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763]">
                <tr>
                  <th className="px-6 py-3">Pass ID</th>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Schedule</th>
                  <th className="px-6 py-3">Purpose</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8]">
                {gatepasses
                  .filter((g) => !arQ || `${g.id} ${g.studentName} ${g.studentId} ${g.purpose}`.toLowerCase().includes(arQ))
                  .map((g) => (
                    <tr key={g.id} className="hover:bg-[#FAF8F5]/80">
                      <td className="px-6 py-3 font-mono text-xs text-[#1A382B] tabular-nums whitespace-nowrap">{g.id}</td>
                      <td className="px-6 py-3 font-semibold text-[#1C2421] whitespace-nowrap">{g.studentName}</td>
                      <td className="px-6 py-3 font-mono text-xs text-[#5C6763] tabular-nums whitespace-nowrap">
                        {formatShortDate(g.date)} · {formatDisplayTime(g.time)}
                      </td>
                      <td className="px-6 py-3 text-xs text-[#5C6763] max-w-xs truncate">{g.purpose}</td>
                      <td className="px-6 py-3">
                        <StatusLabel status={g.status} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
