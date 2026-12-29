import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  LogIn,
  LogOut,
  Plus,
  QrCode,
  Send,
} from 'lucide-react';
import type {
  Complaint,
  Gatepass,
  GatepassStatus,
  MovementLog,
  MovementType,
  SessionUser,
  StudentSection,
} from '../../types';
import {
  detectComplaintCategory,
  detectComplaintPriority,
  formatDisplayTime,
  formatShortDate,
  todayIsoDate,
} from '../../utils/helpers';
import {
  Avatar,
  EmptyState,
  GatepassPrintModal,
  KpiStrip,
  PhotoCaptureModal,
  StatusLabel,
} from '../ui/Shared';
import { HighlightCarousel } from '../ui/HighlightCarousel';
import { CAMPUS_IMAGES } from '../../store/portalStore';

export function StudentPortal({
  user,
  section,
  onNavigate,
  gatepasses,
  movements,
  complaints,
  onApplyGatepass,
  onRecordMovement,
  onSubmitComplaint,
  onOpenSos,
}: {
  user: SessionUser;
  section: StudentSection;
  onNavigate: (s: StudentSection) => void;
  gatepasses: Gatepass[];
  movements: MovementLog[];
  complaints: Complaint[];
  onApplyGatepass: (data: { purpose: string; date: string; time: string; days: number }) => void;
  onRecordMovement: (gatepass: Gatepass, type: MovementType, photoDataUrl?: string) => void;
  onSubmitComplaint: (data: { title: string; room: string; description: string }) => void;
  onOpenSos: () => void;
}) {
  const myPasses = useMemo(
    () => gatepasses.filter((g) => g.studentId.toLowerCase() === user.id.toLowerCase()),
    [gatepasses, user.id]
  );
  const myApproved = useMemo(() => myPasses.filter((g) => g.status === 'Approved'), [myPasses]);
  const myMovements = useMemo(
    () => movements.filter((m) => m.studentId.toLowerCase() === user.id.toLowerCase()),
    [movements, user.id]
  );
  const myComplaints = useMemo(
    () => complaints.filter((c) => c.studentId.toLowerCase() === user.id.toLowerCase()),
    [complaints, user.id]
  );

  // Local UI state
  const [selectedQrPass, setSelectedQrPass] = useState<Gatepass | null>(null);
  const [passFilter, setPassFilter] = useState<'All' | GatepassStatus>('All');

  // Apply Gatepass form
  const [gpPurpose, setGpPurpose] = useState('');
  const [gpDate, setGpDate] = useState(todayIsoDate());
  const [gpTime, setGpTime] = useState('16:00');
  const [gpDays, setGpDays] = useState(1);

  // Movement logging
  const [movementPassId, setMovementPassId] = useState('');
  const [captureTarget, setCaptureTarget] = useState<{ pass: Gatepass; type: MovementType } | null>(null);

  // New complaint form
  const [cTitle, setCTitle] = useState('');
  const [cRoom, setCRoom] = useState(user.room || '');
  const [cDesc, setCDesc] = useState('');

  const filteredPasses = useMemo(
    () => (passFilter === 'All' ? myPasses : myPasses.filter((p) => p.status === passFilter)),
    [myPasses, passFilter]
  );

  const detectedCat = detectComplaintCategory(`${cTitle} ${cDesc}`);
  const detectedPriority = detectComplaintPriority(`${cTitle} ${cDesc}`);

  const activePassForMove =
    myApproved.find((p) => p.id === movementPassId) || myApproved[0] || null;

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApplyGatepass({ purpose: gpPurpose, date: gpDate, time: gpTime, days: Number(gpDays) || 1 });
    setGpPurpose('');
    setGpDays(1);
    onNavigate('myGatepassesSection');
  };

  const handleComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitComplaint({ title: cTitle, room: cRoom, description: cDesc });
    setCTitle('');
    setCDesc('');
    onNavigate('complaintsSection');
  };

  if (section === 'studentDashboard') {
    const pendingCount = myPasses.filter((p) => p.status === 'Pending').length;
    const approvedCount = myApproved.length;
    const openComplaints = myComplaints.filter((c) => c.status !== 'Resolved').length;

    return (
      <div className="space-y-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412] tabular-nums">
            {user.id} · Room {user.room || '—'} · {user.block || '—'}
          </p>
          <h1 className="mt-1.5 font-display text-4xl sm:text-[2.6rem] font-bold text-[#1A382B] tracking-tight leading-none">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
        </div>

        <HighlightCarousel
          slides={[
            {
              id: 'stu-leave',
              kicker: 'Hostel Leave & Curfew Notice',
              title: 'Submit Gatepasses 4 Hours Ahead',
              description:
                'All departures require warden approval before leaving campus. Present your QR pass at Security Posts 1 or 2 and return before the 09:30 PM curfew.',
              metric: String(pendingCount),
              metricLabel: 'Pending Review',
              image: CAMPUS_IMAGES.hostelQuad,
              accent: 'navy',
              actionLabel: 'Apply for Gatepass',
              onAction: () => onNavigate('applySection'),
              secondaryLabel: 'View Active Passes',
              onSecondary: () => onNavigate('myGatepassesSection'),
            },
            {
              id: 'stu-qr',
              kicker: 'Digital Gate Clearance',
              title: 'Fast QR Code & Biometric Entry',
              description:
                'Skip paper registers at the gate. Use your approved QR pass and webcam photo check to log campus exits and returns in seconds.',
              metric: String(approvedCount),
              metricLabel: 'Approved Passes',
              image: CAMPUS_IMAGES.securityHub,
              accent: 'teal',
              actionLabel: 'Entry / Exit Check',
              onAction: () => onNavigate('movementSection'),
              secondaryLabel: 'Open My Passes',
              onSecondary: () => onNavigate('myGatepassesSection'),
            },
            {
              id: 'stu-sos',
              kicker: '24/7 Campus Safety',
              title: 'Emergency SOS with Live GPS',
              description:
                'In any medical or safety emergency, send an instant alert with optional live GPS tracking straight to the Chief Warden and Campus Security.',
              metric: String(openComplaints),
              metricLabel: 'Open Complaints',
              image: CAMPUS_IMAGES.gateHero,
              imagePosition: 'object-[22%_center]',
              accent: 'crimson',
              actionLabel: 'Trigger Emergency SOS',
              onAction: onOpenSos,
              secondaryLabel: 'My Complaints',
              onSecondary: () => onNavigate('complaintsSection'),
            },
          ]}
        />

        <KpiStrip
          items={[
            { label: 'Total Gatepasses', value: myPasses.length },
            { label: 'Pending Review', value: pendingCount, tone: pendingCount > 0 ? 'warning' : 'default' },
            { label: 'Approved Passes', value: approvedCount, tone: 'success' },
            { label: 'Open Complaints', value: openComplaints },
          ]}
        />

        {/* Recent Gatepasses Table */}
        <div className="bg-white border border-[#E6E2D8] rounded-[3px] overflow-hidden animate-card stagger-2">
          <div className="px-6 py-4 border-b border-[#E6E2D8] bg-[#FAF8F5] flex items-center justify-between gap-4">
            <h3 className="font-display text-2xl font-bold text-[#1A382B]">Recent Gatepass Applications</h3>
            <button
              type="button"
              onClick={() => onNavigate('myGatepassesSection')}
              className="group inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.1em] font-bold text-[#1A382B] hover:text-[#9A3412] transition-colors whitespace-nowrap"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
          {myPasses.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No gatepass applications yet"
                description="Submit your first hostel leave request to generate a verifiable QR gatepass."
                actionLabel="Apply for Gatepass"
                onAction={() => onNavigate('applySection')}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF8F5] border-b border-[#E6E2D8] font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763]">
                  <tr>
                    <th className="px-6 py-3">Pass ID</th>
                    <th className="px-6 py-3">Reason</th>
                    <th className="px-6 py-3">Departure</th>
                    <th className="px-6 py-3 text-right">Duration</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2D8]">
                  {myPasses.slice(0, 4).map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAF8F5]/80 transition-colors">
                      <td className="px-6 py-3.5 font-mono text-xs text-[#1C2421] tabular-nums whitespace-nowrap">
                        {p.id}
                      </td>
                      <td className="px-6 py-3.5 text-[#1C2421] max-w-xs truncate">{p.purpose}</td>
                      <td className="px-6 py-3.5 font-mono text-xs text-[#5C6763] tabular-nums whitespace-nowrap">
                        {formatShortDate(p.date)} · {formatDisplayTime(p.time)}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs text-[#1C2421] tabular-nums text-right whitespace-nowrap">
                        {p.days}d
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusLabel status={p.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedQrPass(p)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A382B] hover:text-[#9A3412] hover:underline"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          View Pass
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <GatepassPrintModal
          gatepass={selectedQrPass}
          studentPhoto={user.photoUrl}
          onClose={() => setSelectedQrPass(null)}
        />
      </div>
    );
  }

  if (section === 'applySection') {
    return (
      <div className="max-w-3xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
              Leave Application
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
              Apply for Hostel Gatepass
            </h1>
            <p className="mt-1.5 text-sm text-[#5C6763]">
              Complete the leave details below. Warden approval is required prior to campus exit.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('myGatepassesSection')}
            className="px-3.5 py-2 text-xs font-semibold text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] whitespace-nowrap"
          >
            View My Gatepasses
          </button>
        </div>

        {/* Identity Strip */}
        <div className="bg-white border border-[#E6E2D8] rounded-[3px] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Avatar name={user.name} src={user.photoUrl} size="lg" />
            <div>
              <p className="text-sm font-semibold text-[#1C2421]">{user.name}</p>
              <p className="text-xs font-mono text-[#5C6763] tabular-nums mt-0.5">
                {user.id} · {user.branch || 'Engineering'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[#5C6763] font-mono tabular-nums">
            <span>
              Room <strong className="text-[#1C2421]">{user.room || '—'}</strong>
            </span>
            <span aria-hidden="true" className="text-[#D5CEBF]">
              ·
            </span>
            <span>{user.block || '—'}</span>
            <span aria-hidden="true" className="text-[#D5CEBF]">
              ·
            </span>
            <span>{user.floor || '—'}</span>
          </div>
        </div>

        {/* Gatepass Form */}
        <form onSubmit={handleApplySubmit} className="bg-white border border-[#E6E2D8] rounded-[3px] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.1em] font-bold text-[#5C6763] mb-1" htmlFor="gpName">
                Resident Name
              </label>
              <input
                id="gpName"
                value={user.name}
                readOnly
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E6E2D8] rounded-[2px] text-[#5C6763]"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.1em] font-bold text-[#5C6763] mb-1" htmlFor="gpStudentId">
                Roll / PRN ID
              </label>
              <input
                id="gpStudentId"
                value={user.id}
                readOnly
                className="w-full px-3 py-2 text-sm font-mono bg-[#FAF8F5] border border-[#E6E2D8] rounded-[2px] text-[#5C6763]"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.1em] font-bold text-[#5C6763] mb-1" htmlFor="gpBranch">
                Branch
              </label>
              <input
                id="gpBranch"
                value={user.branch || '—'}
                readOnly
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E6E2D8] rounded-[2px] text-[#5C6763]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1C2421] mb-1.5" htmlFor="gpPurpose">
              Reason / Purpose for Leave
            </label>
            <textarea
              id="gpPurpose"
              rows={4}
              required
              value={gpPurpose}
              onChange={(e) => setGpPurpose(e.target.value)}
              placeholder="State detailed reason for leave (e.g. Home visit, Medical appointment, Educational work)..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1C2421] mb-1.5" htmlFor="gpDate">
                Departure Date
              </label>
              <input
                id="gpDate"
                type="date"
                required
                value={gpDate}
                onChange={(e) => setGpDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C2421] mb-1.5" htmlFor="gpTime">
                Departure Time
              </label>
              <input
                id="gpTime"
                type="time"
                required
                value={gpTime}
                onChange={(e) => setGpTime(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C2421] mb-1.5" htmlFor="gpDays">
                Duration (Days)
              </label>
              <input
                id="gpDays"
                type="number"
                min={1}
                max={30}
                required
                value={gpDays}
                onChange={(e) => setGpDays(Number(e.target.value))}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421]"
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#E6E2D8]">
            <button
              type="button"
              onClick={() => onNavigate('studentDashboard')}
              className="px-4 py-2.5 text-sm font-medium text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] transition-colors"
            >
              <Send className="h-4 w-4" />
              Submit Gatepass Request
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (section === 'myGatepassesSection') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
              Resident Registry
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
              My Gatepasses
            </h1>
            <p className="mt-1.5 text-sm text-[#5C6763]">
              Track approval statuses and open printable QR passes for gate clearance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('applySection')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            New Request
          </button>
        </div>

        {/* Underline Filter Tabs */}
        <div className="inline-flex items-center gap-1 border-b border-[#E6E2D8] w-full">
          {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setPassFilter(status)}
              className={`px-4 py-2.5 text-xs font-mono uppercase tracking-[0.08em] font-bold border-b-2 -mb-px transition-colors whitespace-nowrap ${
                passFilter === status
                  ? 'border-[#9A3412] text-[#1A382B]'
                  : 'border-transparent text-[#5C6763] hover:text-[#1C2421]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {filteredPasses.length === 0 ? (
          <EmptyState
            title={`No ${passFilter === 'All' ? '' : passFilter.toLowerCase() + ' '}gatepasses found`}
            description="Applications submitted through the portal will appear here with real-time approval status."
            actionLabel="Apply for Gatepass"
            onAction={() => onNavigate('applySection')}
          />
        ) : (
          <div className="bg-white border border-[#E6E2D8] rounded-[3px] divide-y divide-[#E6E2D8]">
            {filteredPasses.map((p) => (
              <div key={p.id} className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF8F5]/60 transition-colors">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-xs font-bold text-[#1A382B] tabular-nums">{p.id}</span>
                    <span aria-hidden="true" className="text-[#D5CEBF]">
                      ·
                    </span>
                    <StatusLabel status={p.status} />
                    <span aria-hidden="true" className="text-[#D5CEBF]">
                      ·
                    </span>
                    <span className="font-mono text-xs text-[#5C6763] tabular-nums">
                      {formatShortDate(p.date)} at {formatDisplayTime(p.time)} ({p.days}{' '}
                      {p.days === 1 ? 'day' : 'days'})
                    </span>
                  </div>
                  <p className="text-sm text-[#1C2421]">{p.purpose}</p>
                  {p.wardenRemark && (
                    <p className="text-xs text-[#5C6763]">
                      Warden Remark: <span className="text-[#1C2421] font-medium">{p.wardenRemark}</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedQrPass(p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] transition-colors whitespace-nowrap"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    QR Pass
                  </button>
                  {p.status === 'Approved' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMovementPassId(p.id);
                        onNavigate('movementSection');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] transition-colors whitespace-nowrap"
                    >
                      Log Exit / Entry
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <GatepassPrintModal
          gatepass={selectedQrPass}
          studentPhoto={user.photoUrl}
          onClose={() => setSelectedQrPass(null)}
        />
      </div>
    );
  }

  if (section === 'movementSection') {
    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Gate Check-In / Out
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
            Entry / Exit Movement Tracking
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6763]">
            Select an approved gatepass and complete live photo verification to log departure or return.
          </p>
        </div>

        <div className="bg-white border border-[#E6E2D8] rounded-[3px] p-6 space-y-5">
          {myApproved.length === 0 ? (
            <EmptyState
              title="No approved gatepasses available"
              description="Only warden-approved gatepasses can be used for exit and entry verification."
              actionLabel="Apply for Gatepass"
              onAction={() => onNavigate('applySection')}
            />
          ) : (
            <>
              <div>
                <label htmlFor="movementGatepass" className="block text-sm font-semibold text-[#1C2421] mb-1.5">
                  Active Approved Gatepass
                </label>
                <select
                  id="movementGatepass"
                  value={activePassForMove?.id || ''}
                  onChange={(e) => setMovementPassId(e.target.value)}
                  className="w-full max-w-xl px-3.5 py-2.5 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421]"
                >
                  {myApproved.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} — {p.purpose.slice(0, 52)} ({formatShortDate(p.date)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => activePassForMove && setCaptureTarget({ pass: activePassForMove, type: 'EXIT' })}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] transition-colors whitespace-nowrap"
                >
                  <LogOut className="h-4 w-4" />
                  Record EXIT
                </button>
                <button
                  type="button"
                  onClick={() => activePassForMove && setCaptureTarget({ pass: activePassForMove, type: 'ENTRY' })}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#1A382B] bg-[#F1EDE4] border border-[#DED8CA] rounded-[2px] hover:bg-[#E6E2D8] transition-colors whitespace-nowrap"
                >
                  <LogIn className="h-4 w-4" />
                  Record ENTRY
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#5C6763]">
                  <Camera className="h-3.5 w-3.5" />
                  Opens photo verification check
                </span>
              </div>
            </>
          )}
        </div>

        {/* Recent Logs */}
        <div className="bg-white border border-[#E6E2D8] rounded-[3px] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E6E2D8] bg-[#FAF8F5]">
            <h4 className="font-display text-2xl font-bold text-[#1A382B]">Recent Movement Logs</h4>
          </div>
          {myMovements.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5C6763]">No gate movements recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF8F5] border-b border-[#E6E2D8] font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763]">
                  <tr>
                    <th className="px-6 py-3">Timestamp</th>
                    <th className="px-6 py-3">Gatepass ID</th>
                    <th className="px-6 py-3">Movement</th>
                    <th className="px-6 py-3">Recorded By</th>
                    <th className="px-6 py-3">Remark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2D8]">
                  {myMovements.map((m) => (
                    <tr key={m.id} className="hover:bg-[#FAF8F5]/80">
                      <td className="px-6 py-3.5 font-mono text-xs text-[#1C2421] tabular-nums whitespace-nowrap">
                        {m.timestamp}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs text-[#5C6763] tabular-nums whitespace-nowrap">
                        {m.gatepassId}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusLabel status={m.type} />
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#1C2421] whitespace-nowrap">{m.recordedBy}</td>
                      <td className="px-6 py-3.5 text-xs text-[#5C6763]">
                        {m.remark || '—'}
                        {m.isLateCurfew && (
                          <span className="ml-2 text-[#9A3412] font-bold">(After 09:30 PM Curfew)</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <PhotoCaptureModal
          open={Boolean(captureTarget)}
          title={captureTarget?.type === 'EXIT' ? 'Verify Photo — Hostel Exit' : 'Verify Photo — Hostel Entry'}
          onClose={() => setCaptureTarget(null)}
          onCaptured={(dataUrl) => {
            if (captureTarget) {
              onRecordMovement(captureTarget.pass, captureTarget.type, dataUrl);
            }
            setCaptureTarget(null);
          }}
        />
      </div>
    );
  }

  if (section === 'profileSection') {
    return (
      <div className="max-w-3xl space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Identity Dossier
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
            Resident Profile
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6763]">Official hostel registration details on file.</p>
        </div>

        <div className="bg-white border border-[#E6E2D8] rounded-[3px] overflow-hidden">
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-[#E6E2D8] bg-[#FAF8F5]">
            <div className="flex items-center gap-4">
              <Avatar name={user.name} src={user.photoUrl} size="xl" />
              <div>
                <h3 className="font-display text-3xl font-bold text-[#1A382B] leading-tight">{user.name}</h3>
                <p className="font-mono text-sm text-[#5C6763] tabular-nums mt-0.5">{user.id}</p>
                <p className="text-xs text-[#9A3412] font-semibold mt-1">{user.branch || 'Engineering'}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('applySection')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] whitespace-nowrap"
              >
                Apply for Gatepass
              </button>
              <button
                type="button"
                onClick={() => onNavigate('myGatepassesSection')}
                className="px-4 py-2 text-xs font-semibold text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#F1EDE4] whitespace-nowrap"
              >
                View My Passes
              </button>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#E6E2D8]">
            <div className="p-6 space-y-4">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] font-bold text-[#5C6763]">
                  Hostel Block & Floor
                </dt>
                <dd className="text-sm font-semibold text-[#1C2421] mt-1">
                  {user.block || '—'} · {user.floor || '—'}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] font-bold text-[#5C6763]">
                  Assigned Room Number
                </dt>
                <dd className="text-sm font-mono font-semibold text-[#1C2421] tabular-nums mt-1">
                  {user.room || '—'}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] font-bold text-[#5C6763]">
                  Department / Branch
                </dt>
                <dd className="text-sm font-semibold text-[#1C2421] mt-1">{user.branch || '—'}</dd>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] font-bold text-[#5C6763]">
                  Contact Number
                </dt>
                <dd className="text-sm font-mono font-semibold text-[#1C2421] tabular-nums mt-1">
                  {user.contact || '—'}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] font-bold text-[#5C6763]">
                  Institutional Email
                </dt>
                <dd className="text-sm font-semibold text-[#1C2421] mt-1 break-all">{user.email || '—'}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] font-bold text-[#5C6763]">
                  Registered On
                </dt>
                <dd className="text-sm font-mono font-semibold text-[#1C2421] tabular-nums mt-1">
                  {user.registeredAt ? formatShortDate(user.registeredAt) : '—'}
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </div>
    );
  }

  if (section === 'newComplaintSection') {
    return (
      <div className="max-w-2xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
              Maintenance Desk
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
              Submit a Complaint
            </h1>
            <p className="mt-1.5 text-sm text-[#5C6763]">
              Complaints are automatically categorized and prioritized from your description.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('complaintsSection')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
        </div>

        <form onSubmit={handleComplaintSubmit} className="bg-white border border-[#E6E2D8] rounded-[3px] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cTitle" className="block text-sm font-semibold text-[#1C2421] mb-1.5">
                Complaint Title
              </label>
              <input
                id="cTitle"
                required
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="e.g. Bathroom tap is leaking"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421]"
              />
            </div>
            <div>
              <label htmlFor="cRoom" className="block text-sm font-semibold text-[#1C2421] mb-1.5">
                Room Number
              </label>
              <input
                id="cRoom"
                required
                value={cRoom}
                onChange={(e) => setCRoom(e.target.value)}
                placeholder="e.g. A-204"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cDescription" className="block text-sm font-semibold text-[#1C2421] mb-1.5">
              Description
            </label>
            <textarea
              id="cDescription"
              rows={5}
              required
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
              placeholder="Describe the problem in detail..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421] resize-y"
            />
          </div>

          {/* Live Automatic Classification Preview */}
          <div className="p-4 bg-[#FAF8F5] border border-[#E6E2D8] rounded-[2px] flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#5C6763]">
              Auto-classification preview:{' '}
              <strong className="text-[#1A382B] font-mono uppercase">{cTitle || cDesc ? detectedCat : 'Waiting for input'}</strong>
            </span>
            {(cTitle || cDesc) && <StatusLabel status={detectedPriority} />}
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-[#E6E2D8]">
            <button
              type="button"
              onClick={() => onNavigate('complaintsSection')}
              className="px-4 py-2.5 text-sm font-medium text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E]"
            >
              <Send className="h-4 w-4" />
              Submit Complaint
            </button>
          </div>
        </form>
      </div>
    );
  }

  // complaintsSection
  const cPending = myComplaints.filter((c) => c.status === 'Pending').length;
  const cInProgress = myComplaints.filter((c) => c.status === 'In Progress').length;
  const cResolved = myComplaints.filter((c) => c.status === 'Resolved').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Maintenance Tickets
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
            My Hostel Complaints
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6763]">
            View your submitted maintenance requests and their resolution status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('newComplaintSection')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          New Complaint
        </button>
      </div>

      <KpiStrip
        items={[
          { label: 'Total', value: myComplaints.length },
          { label: 'Pending', value: cPending, tone: cPending > 0 ? 'warning' : 'default' },
          { label: 'In Progress', value: cInProgress },
          { label: 'Resolved', value: cResolved, tone: 'success' },
        ]}
      />

      {myComplaints.length === 0 ? (
        <EmptyState
          title="No complaints submitted"
          description="Report electrical, plumbing, Wi-Fi, cleaning, or furniture issues directly to maintenance."
          actionLabel="Submit Complaint"
          onAction={() => onNavigate('newComplaintSection')}
        />
      ) : (
        <div className="bg-white border border-[#E6E2D8] rounded-[3px] divide-y divide-[#E6E2D8]">
          {myComplaints.map((c) => (
            <div key={c.id} className="p-5 sm:p-6 space-y-2 hover:bg-[#FAF8F5]/60 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C6763]">
                  <span className="font-mono tabular-nums text-[#1A382B] font-bold">{c.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{c.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">Room {c.room}</span>
                  <span aria-hidden="true">·</span>
                  <span>{c.priority} Priority</span>
                </div>
                <StatusLabel status={c.status} />
              </div>
              <h4 className="font-display text-2xl font-bold text-[#1A382B]">{c.title}</h4>
              <p className="text-sm text-[#5C6763]">{c.description}</p>
              {c.wardenNote && (
                <p className="text-xs text-[#5C6763] pt-1">
                  Administration Note: <span className="text-[#1C2421] font-medium">{c.wardenNote}</span>
                </p>
              )}
              <p className="text-[11px] font-mono text-[#5C6763]/80 tabular-nums pt-1">
                Logged {c.createdAt}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
