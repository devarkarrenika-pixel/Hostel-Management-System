import React, { useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Clock,
  ExternalLink,
  LogIn,
  LogOut,
  MapPin,
  QrCode,
  RefreshCw,
  Search,
} from 'lucide-react';
import type {
  EmergencyAlert,
  EmergencyStatus,
  Gatepass,
  MovementLog,
  MovementType,
  StudentRecord,
  WatchmanSection,
} from '../../types';
import { formatDisplayTime, formatShortDate, nowTimestamp } from '../../utils/helpers';
import { Avatar, EmptyState, KpiStrip, StatusLabel } from '../ui/Shared';
import { EmergencyOverviewMap } from '../ui/EmergencyMap';
import { HighlightCarousel } from '../ui/HighlightCarousel';
import { CAMPUS_IMAGES } from '../../store/portalStore';

const QUICK_REMARKS = [
  'Luggage verified, left campus',
  'Weekend home visit',
  'Medical appointment',
  'Returned safely on time',
  'Late arrival noted',
  'Accompanied by guardian',
];

export function WatchmanPortal({
  section,
  onNavigate,
  students,
  gatepasses,
  movements,
  emergencies,
  onLookupPass,
  onRecordSecurityMovement,
  onUpdateEmergencyStatus,
  onRefresh,
}: {
  section: WatchmanSection;
  onNavigate: (s: WatchmanSection) => void;
  students: StudentRecord[];
  gatepasses: Gatepass[];
  movements: MovementLog[];
  emergencies: EmergencyAlert[];
  onLookupPass: (query: string) => { gatepass: Gatepass; student?: StudentRecord } | null;
  onRecordSecurityMovement: (
    gatepass: Gatepass,
    type: MovementType,
    remark: string,
    timestamp: string
  ) => void;
  onUpdateEmergencyStatus: (id: string, status: EmergencyStatus) => void;
  onRefresh: () => void;
}) {
  const [quickInput, setQuickInput] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [verified, setVerified] = useState<{ gatepass: Gatepass; student?: StudentRecord } | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Movement recording fields
  const [moveType, setMoveType] = useState<MovementType>('EXIT');
  const [remark, setRemark] = useState('');
  const [timeInput, setTimeInput] = useState(nowTimestamp());

  // Movement audit filter
  const [filterType, setFilterType] = useState<'ALL' | 'EXIT' | 'ENTRY'>('ALL');
  const [moveSearch, setMoveSearch] = useState('');

  // Live QR camera scanner state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [focusedEmergencyId, setFocusedEmergencyId] = useState<string | null>(null);

  const activeEmergencies = useMemo(() => emergencies.filter((e) => e.status !== 'Resolved'), [emergencies]);
  const exitCount = useMemo(() => movements.filter((m) => m.type === 'EXIT').length, [movements]);
  const entryCount = useMemo(() => movements.filter((m) => m.type === 'ENTRY').length, [movements]);
  const approvedCount = useMemo(() => gatepasses.filter((g) => g.status === 'Approved').length, [gatepasses]);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleVerify = (query: string) => {
    setLookupError(null);
    const result = onLookupPass(query);
    if (!result) {
      setVerified(null);
      setLookupError(`No gatepass found for "${query}". Try GP-652014F393 or CE2026001.`);
      return;
    }
    setVerified(result);
    setTimeInput(nowTimestamp());
  };

  const startCamera = async () => {
    setScanError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError('Camera scanner is unavailable in this browser. Use manual Gatepass ID lookup below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setScanning(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      const tick = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'dontInvert' });
            if (code?.data) {
              setManualInput(code.data);
              handleVerify(code.data);
              stopCamera();
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setScanError('Unable to access camera. Please allow camera permission or use manual pass verification.');
      setScanning(false);
    }
  };

  const handleSaveMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verified) return;
    onRecordSecurityMovement(verified.gatepass, moveType, remark, timeInput || nowTimestamp());
    setRemark('');
    setTimeInput(nowTimestamp());
  };

  if (section === 'watchmanDashboard') {
    return (
      <div className="space-y-6">
        {/* Critical Emergency Banner */}
        {activeEmergencies.length > 0 && (
          <div className="bg-[#9A3412]/8 border border-[#9A3412]/40 rounded-[3px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#9A3412] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-[#7C2D12]">
                  Active Student Emergency Distress Signal ({activeEmergencies.length})
                </h4>
                <p className="text-xs text-[#9A3412] mt-0.5">
                  {activeEmergencies[0].studentName} · {activeEmergencies[0].location} —{' '}
                  {activeEmergencies[0].message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('watchmanEmergencySection')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#9A3412] rounded-[2px] hover:bg-[#7C2D12] whitespace-nowrap shrink-0"
            >
              View Emergency Hub
            </button>
          </div>
        )}

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Security Posts 1 & 2
          </p>
          <h1 className="mt-1.5 font-display text-4xl sm:text-[2.6rem] font-bold text-[#1A382B] tracking-tight leading-none">
            Main Security Post — Gate Clearance
          </h1>
        </div>

        <HighlightCarousel
          slides={[
            {
              id: 'sec-qr',
              kicker: 'Main Gate Operations',
              title: 'Live QR Code Gate Clearance',
              description:
                'Scan student gatepasses directly from mobile screens or printed passes, add quick remarks, and log verified exit or entry timestamps.',
              metric: String(approvedCount),
              metricLabel: 'Approved Passes',
              image: CAMPUS_IMAGES.securityHub,
              accent: 'navy',
              actionLabel: 'Launch Camera Scanner',
              onAction: () => onNavigate('watchmanScannerSection'),
              secondaryLabel: 'Movement Register',
              onSecondary: () => onNavigate('watchmanMovementSection'),
            },
            {
              id: 'sec-sos',
              kicker: 'Rapid Response',
              title: 'Emergency SOS Hub & Live Pins',
              description:
                'Track active student distress alerts on the interactive Google Map, acknowledge incoming signals, and dispatch campus guards promptly.',
              metric: String(activeEmergencies.length),
              metricLabel: 'Active SOS Alerts',
              image: CAMPUS_IMAGES.gateHero,
              imagePosition: 'object-[22%_center]',
              accent: activeEmergencies.length > 0 ? 'crimson' : 'teal',
              actionLabel: 'Open SOS Hub',
              onAction: () => onNavigate('watchmanEmergencySection'),
            },
            {
              id: 'sec-curfew',
              kicker: 'Curfew Watch · 09:30 PM',
              title: 'Automated Late Arrival Flagging',
              description:
                'Every student re-entry logged after 09:30 PM is flagged automatically in the curfew audit register for warden accountability.',
              metric: String(entryCount),
              metricLabel: 'Entries Logged',
              image: CAMPUS_IMAGES.hostelQuad,
              accent: 'teal',
              actionLabel: 'Inspect Audit Register',
              onAction: () => onNavigate('watchmanMovementSection'),
            },
          ]}
        />

        <KpiStrip
          items={[
            {
              label: 'Active Emergencies',
              value: activeEmergencies.length,
              tone: activeEmergencies.length > 0 ? 'alert' : 'success',
            },
            { label: 'Recorded Exits', value: exitCount },
            { label: 'Recorded Entries', value: entryCount, tone: 'success' },
            { label: 'Approved Passes Ready', value: approvedCount },
          ]}
        />

        {/* Quick Gatepass Verification Bar */}
        <div className="bg-white border border-[#E6E2D8] rounded-[3px] p-6 space-y-4 animate-card stagger-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-bold text-[#1A382B]">Quick Pass Verification</h3>
              <p className="text-xs text-[#5C6763] mt-0.5">
                Look up by Gatepass ID (e.g. GP-652014F393) or Student PRN (e.g. CE2026001).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('watchmanScannerSection')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] whitespace-nowrap"
            >
              <QrCode className="h-4 w-4" />
              Launch Live Camera Scanner
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVerify(quickInput);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder="Enter Gatepass ID (e.g. GP-652014F393) or Student ID (e.g. CE2026001)..."
              className="flex-1 px-3.5 py-2.5 text-sm font-mono bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] text-[#1C2421]"
            />
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1C2421] rounded-[2px] hover:bg-[#1A382B] whitespace-nowrap transition-colors"
            >
              Verify Pass
            </button>
          </form>

          {lookupError && (
            <p className="text-xs text-[#9A3412] font-medium">{lookupError}</p>
          )}

          {verified && (
            <div className="pt-4 mt-2 border-t border-[#E6E2D8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar name={verified.gatepass.studentName} src={verified.student?.photoUrl} size="lg" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#1C2421]">{verified.gatepass.studentName}</span>
                    <StatusLabel status={verified.gatepass.status} />
                  </div>
                  <p className="text-xs font-mono text-[#5C6763] tabular-nums mt-0.5">
                    {verified.gatepass.id} · {verified.gatepass.studentId} · Room {verified.gatepass.room}
                  </p>
                  <p className="text-xs text-[#5C6763] mt-1">{verified.gatepass.purpose}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('watchmanScannerSection')}
                className="px-4 py-2 text-xs font-semibold text-[#1A382B] bg-[#F1EDE4] border border-[#DED8CA] rounded-[2px] hover:bg-[#E6E2D8] whitespace-nowrap shrink-0"
              >
                Open in Gate Console
              </button>
            </div>
          )}
        </div>

        {/* Recent Gate Movements Feed */}
        <div className="bg-white border border-[#E6E2D8] rounded-[3px] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E6E2D8] bg-[#FAF8F5] flex items-center justify-between">
            <h3 className="font-display text-2xl font-bold text-[#1A382B]">Recent Gate Movements</h3>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C6763] hover:text-[#1A382B]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-b border-[#E6E2D8] font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763]">
                <tr>
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Pass ID</th>
                  <th className="px-6 py-3">Action</th>
                  <th className="px-6 py-3">Security Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8]">
                {movements.slice(0, 6).map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF8F5]/80">
                    <td className="px-6 py-3.5 font-mono text-xs text-[#1C2421] tabular-nums whitespace-nowrap">
                      {m.timestamp}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <span className="font-semibold text-[#1C2421]">{m.studentName}</span>
                      <span className="font-mono text-xs text-[#5C6763] ml-2">{m.room}</span>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#5C6763] tabular-nums whitespace-nowrap">
                      {m.gatepassId}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusLabel status={m.type} />
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#5C6763]">{m.remark || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'watchmanScannerSection') {
    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Gate Terminal
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
            Live QR Code Camera Scanner
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6763]">
            Scan a resident&apos;s gatepass QR code or enter the pass ID manually to record movement.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left: Live Camera & Manual Lookup */}
          <div className="bg-white border border-[#E6E2D8] rounded-[3px] p-6 space-y-5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-[#1C2421] border border-[#DED8CA] flex items-center justify-center">
              <video ref={videoRef} muted playsInline className={`h-full w-full object-cover ${scanning ? 'block' : 'hidden'}`} />
              <canvas ref={canvasRef} className="hidden" />
              {!scanning && (
                <div className="text-center px-6 space-y-2">
                  <QrCode className="h-10 w-10 text-[#DED8CA] mx-auto" />
                  <p className="text-sm font-medium text-white">Camera Ready</p>
                  <p className="text-xs text-[#DED8CA]/75 max-w-xs">
                    Click Start Camera Scanner to decode QR codes directly from a student&apos;s phone or printed pass.
                  </p>
                </div>
              )}
              {scanning && (
                <div className="absolute inset-8 border-2 border-[#FAF8F5]/80 rounded-[2px] pointer-events-none" />
              )}
            </div>

            {scanError && <p className="text-xs text-[#9A3412]">{scanError}</p>}

            <div className="flex flex-wrap gap-2.5">
              {!scanning ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E]"
                >
                  <Camera className="h-4 w-4" />
                  Start Camera Scanner
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#9A3412] bg-[#9A3412]/8 border border-[#9A3412]/30 rounded-[2px] hover:bg-[#9A3412]/15"
                >
                  <CameraOff className="h-4 w-4" />
                  Stop Camera
                </button>
              )}
            </div>

            <div className="pt-4 border-t border-[#E6E2D8] space-y-2">
              <label htmlFor="manualPassInput" className="block font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763]">
                Manual Lookup (Gatepass ID or Student PRN)
              </label>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleVerify(manualInput);
                }}
                className="flex gap-2.5"
              >
                <input
                  id="manualPassInput"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="Type Gatepass ID or Student PRN..."
                  className="flex-1 px-3 py-2 text-sm font-mono bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] text-[#1C2421]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#1C2421] rounded-[2px] hover:bg-[#1A382B] whitespace-nowrap"
                >
                  Verify
                </button>
              </form>
              {lookupError && <p className="text-xs text-[#9A3412]">{lookupError}</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="text-[11px] text-[#5C6763]">Quick test:</span>
                {gatepasses.slice(0, 2).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setManualInput(g.id);
                      handleVerify(g.id);
                    }}
                    className="text-[11px] font-mono font-bold text-[#1A382B] hover:text-[#9A3412] hover:underline"
                  >
                    {g.id}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Verified Pass & Record Movement Form */}
          <div className="bg-white border border-[#E6E2D8] rounded-[3px] p-6">
            <h3 className="font-display text-2xl font-bold text-[#1A382B] mb-4">Student Pass & Gate Movement</h3>

            {!verified ? (
              <EmptyState
                title="No Pass Scanned Yet"
                description="Scan a student QR code or enter a Gatepass ID / PRN on the left to verify clearance and record movement."
              />
            ) : (
              <form onSubmit={handleSaveMovement} className="space-y-5">
                <div className="flex items-start gap-4 pb-4 border-b border-[#E6E2D8]">
                  <Avatar name={verified.gatepass.studentName} src={verified.student?.photoUrl} size="xl" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display text-2xl font-bold text-[#1A382B] leading-tight">
                        {verified.gatepass.studentName}
                      </h4>
                      <StatusLabel status={verified.gatepass.status} />
                    </div>
                    <p className="font-mono text-xs text-[#5C6763] tabular-nums">
                      {verified.gatepass.studentId} · Room {verified.gatepass.room} ({verified.gatepass.block})
                    </p>
                    <p className="text-xs text-[#5C6763]">
                      {formatShortDate(verified.gatepass.date)} · {formatDisplayTime(verified.gatepass.time)} ·{' '}
                      {verified.gatepass.days}d
                    </p>
                    <p className="text-sm text-[#1C2421] pt-1">{verified.gatepass.purpose}</p>
                  </div>
                </div>

                {/* Movement Type Selector */}
                <div>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763] mb-2">
                    Movement Direction
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMoveType('EXIT')}
                      className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-semibold rounded-[2px] border transition-colors whitespace-nowrap ${
                        moveType === 'EXIT'
                          ? 'bg-[#1A382B] text-white border-[#1A382B]'
                          : 'bg-white text-[#1C2421] border-[#D5CEBF] hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <LogOut className="h-4 w-4" />
                      Left Hostel (Exit)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoveType('ENTRY')}
                      className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-semibold rounded-[2px] border transition-colors whitespace-nowrap ${
                        moveType === 'ENTRY'
                          ? 'bg-[#9A3412] text-white border-[#9A3412]'
                          : 'bg-white text-[#1C2421] border-[#D5CEBF] hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <LogIn className="h-4 w-4" />
                      Reached Hostel (Entry)
                    </button>
                  </div>
                </div>

                {/* Quick Remark Buttons */}
                <div>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] font-bold text-[#5C6763] mb-2">
                    Quick Security Remarks
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_REMARKS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRemark(r)}
                        className="px-2.5 py-1.5 text-xs text-[#1C2421] bg-[#F1EDE4] hover:bg-[#E6E2D8] border border-[#DED8CA] rounded-[2px] transition-colors"
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="watchmanRemarkInput" className="block text-xs font-semibold text-[#1C2421] mb-1">
                    Security Remark
                  </label>
                  <textarea
                    id="watchmanRemarkInput"
                    rows={3}
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                    placeholder="State security remark..."
                    className="w-full px-3 py-2 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] text-[#1C2421] resize-y"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="watchmanTimeInput" className="block text-xs font-semibold text-[#1C2421]">
                      Timestamp
                    </label>
                    <button
                      type="button"
                      onClick={() => setTimeInput(nowTimestamp())}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A382B] hover:text-[#9A3412] hover:underline"
                    >
                      <Clock className="h-3 w-3" />
                      Set to Current Time
                    </button>
                  </div>
                  <input
                    id="watchmanTimeInput"
                    value={timeInput}
                    onChange={(e) => setTimeInput(e.target.value)}
                    placeholder="YYYY-MM-DD HH:MM:SS"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] text-[#1C2421]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] transition-colors"
                >
                  Record Movement & Save Remark
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (section === 'watchmanEmergencySection') {
    const nextSteps: { label: string; status: EmergencyStatus; style: string }[] = [
      { label: 'Acknowledge', status: 'Acknowledged', style: 'border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100' },
      { label: 'Dispatch Guard', status: 'Dispatched', style: 'border-[#9A3412]/40 text-[#9A3412] bg-[#9A3412]/8 hover:bg-[#9A3412]/15' },
      { label: 'Mark Resolved', status: 'Resolved', style: 'border-[#1A382B] text-white bg-[#1A382B] hover:bg-[#12271E]' },
    ];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
              Security Dispatch
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
              Campus Emergency SOS Hub
            </h1>
            <p className="mt-1.5 text-sm text-[#5C6763]">
              View live student GPS pins, coordinate rapid security response, and track distress status.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Alerts
          </button>
        </div>

        <EmergencyOverviewMap
          alerts={emergencies}
          focusedAlertId={focusedEmergencyId}
          onSelectAlert={setFocusedEmergencyId}
        />

        <div className="space-y-4">
          {emergencies.map((em) => (
            <div
              key={em.id}
              className={`bg-white border rounded-[3px] p-6 space-y-4 ${
                em.status !== 'Resolved' ? 'border-[#9A3412]' : 'border-[#E6E2D8]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C6763]">
                    <span className="font-mono font-bold text-[#1C2421] tabular-nums">{em.id}</span>
                    <span aria-hidden="true">·</span>
                    <StatusLabel status={em.status} />
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{em.createdAt}</span>
                  </div>
                  <h4 className="font-display text-2xl font-bold text-[#1A382B] mt-1">
                    {em.studentName}{' '}
                    <span className="font-mono text-xs font-normal text-[#5C6763]">
                      ({em.studentId}) · Room {em.room} · {em.block}
                    </span>
                  </h4>
                </div>
                <span className="font-mono text-xs text-[#1C2421] font-semibold tabular-nums">{em.contact}</span>
              </div>

              <p className="text-sm text-[#1C2421]">{em.message}</p>
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C6763]">
                <span>Location: <strong className="text-[#1C2421]">{em.location}</strong></span>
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

              {em.status !== 'Resolved' && (
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E6E2D8]">
                  {nextSteps.map((step) => (
                    <button
                      key={step.status}
                      type="button"
                      disabled={em.status === step.status}
                      onClick={() => onUpdateEmergencyStatus(em.id, step.status)}
                      className={`px-3.5 py-1.5 text-xs font-semibold border rounded-[2px] transition-colors disabled:opacity-40 whitespace-nowrap ${step.style}`}
                    >
                      {step.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // watchmanMovementSection
  const filteredMoves = movements.filter((m) => {
    if (filterType !== 'ALL' && m.type !== filterType) return false;
    const q = moveSearch.trim().toLowerCase();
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
          Curfew Audit Register
        </p>
        <h1 className="mt-1 font-display text-4xl font-bold text-[#1A382B] tracking-tight leading-none">
          Gate Movement & Curfew Audit Register
        </h1>
        <p className="mt-1.5 text-sm text-[#5C6763]">
          Filter campus exits, entries, and automatic late-arrival flags past 09:30 PM.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as 'ALL' | 'EXIT' | 'ENTRY')}
          className="px-3.5 py-2 text-sm bg-[#FCFBF9] border border-[#D5CEBF] rounded-[2px] text-[#1C2421]"
        >
          <option value="ALL">All Movements</option>
          <option value="EXIT">Left Hostel (Exits)</option>
          <option value="ENTRY">Reached Hostel (Entries)</option>
        </select>
        <div className="relative flex-1 min-w-[240px]">
          <Search className="h-4 w-4 text-[#5C6763] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={moveSearch}
            onChange={(e) => setMoveSearch(e.target.value)}
            placeholder="Search student name, roll number, or remark..."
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
                <th className="px-6 py-3">Officer</th>
                <th className="px-6 py-3">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2D8]">
              {filteredMoves.map((m) => (
                <tr key={m.id} className="hover:bg-[#FAF8F5]/80">
                  <td className="px-6 py-3.5 font-mono text-xs text-[#1C2421] tabular-nums whitespace-nowrap">
                    {m.timestamp}
                    {m.isLateCurfew && (
                      <span className="block text-[11px] font-bold text-[#9A3412] mt-0.5">
                        Curfew Late (&gt;09:30 PM)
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
                  <td className="px-6 py-3.5 text-xs text-[#5C6763] whitespace-nowrap">{m.recordedBy}</td>
                  <td className="px-6 py-3.5 text-xs text-[#5C6763]">{m.remark || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredMoves.length === 0 && (
          <div className="p-8 text-center text-sm text-[#5C6763]">No movements match your search.</div>
        )}
      </div>
    </div>
  );
}
