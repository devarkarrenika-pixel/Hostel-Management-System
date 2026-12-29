import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  LocateFixed,
  MapPin,
  Printer,
  ShieldAlert,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type { Gatepass, LiveCoordinates, ToastMessage } from '../../types';
import { formatDisplayTime, formatShortDate, getInitials, nowTimestamp } from '../../utils/helpers';
import { SingleLocationMap } from './EmergencyMap';

export function Avatar({
  name,
  src,
  size = 'md',
}: {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const [imgErr, setImgErr] = useState(false);
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base',
    xl: 'h-20 w-20 text-xl',
  };

  if (src && !imgErr) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        className={`${sizes[size]} shrink-0 rounded-full object-cover border border-[#DED8CA] bg-[#F1EDE4]`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size]} shrink-0 rounded-full bg-[#1A382B]/10 text-[#1A382B] border border-[#1A382B]/20 font-semibold flex items-center justify-center select-none font-display`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}

/** Semantic status readout with explicit icon + text label (never hue-only, no heavy pill clutter) */
export function StatusLabel({
  status,
}: {
  status:
    | 'Pending'
    | 'Approved'
    | 'Rejected'
    | 'In Progress'
    | 'Resolved'
    | 'Active'
    | 'Acknowledged'
    | 'Dispatched'
    | 'EXIT'
    | 'ENTRY'
    | 'High'
    | 'Medium'
    | 'Low';
}) {
  const styles: Record<string, { text: string; icon: React.ReactNode }> = {
    Approved: { text: 'text-[#1A382B]', icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> },
    Resolved: { text: 'text-[#1A382B]', icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> },
    ENTRY: { text: 'text-[#1A382B]', icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> },
    Pending: { text: 'text-amber-800', icon: <Clock className="h-3.5 w-3.5 shrink-0" /> },
    'In Progress': { text: 'text-[#1A382B]', icon: <Clock className="h-3.5 w-3.5 shrink-0" /> },
    Acknowledged: { text: 'text-amber-800', icon: <Clock className="h-3.5 w-3.5 shrink-0" /> },
    Dispatched: { text: 'text-[#9A3412]', icon: <Info className="h-3.5 w-3.5 shrink-0" /> },
    EXIT: { text: 'text-[#5C6763]', icon: <Info className="h-3.5 w-3.5 shrink-0" /> },
    Rejected: { text: 'text-[#9A3412]', icon: <XCircle className="h-3.5 w-3.5 shrink-0" /> },
    Active: { text: 'text-[#9A3412]', icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> },
    High: { text: 'text-[#9A3412]', icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> },
    Medium: { text: 'text-amber-800', icon: <Clock className="h-3.5 w-3.5 shrink-0" /> },
    Low: { text: 'text-[#5C6763]', icon: <Info className="h-3.5 w-3.5 shrink-0" /> },
  };
  const cfg = styles[status] ?? { text: 'text-[#1C2421]', icon: null };
  const label =
    status === 'EXIT'
      ? 'Left Hostel'
      : status === 'ENTRY'
      ? 'Entered Hostel'
      : status;

  return (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-mono uppercase tracking-[0.04em] font-bold whitespace-nowrap shrink-0 ${cfg.text}`}>
      {cfg.icon}
      <span>{label}</span>
    </span>
  );
}

export function KpiStrip({
  items,
}: {
  items: { label: string; value: number | string; sublabel?: string; tone?: 'default' | 'alert' | 'success' | 'warning' }[];
}) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E6E2D8] bg-white rounded-[3px] divide-y lg:divide-y-0 lg:divide-x divide-[#E6E2D8] overflow-hidden">
      {items.map((item, idx) => {
        const valueColor =
          item.tone === 'alert'
            ? 'text-[#9A3412]'
            : item.tone === 'success'
            ? 'text-[#1A382B]'
            : item.tone === 'warning'
            ? 'text-amber-800'
            : 'text-[#1A382B]';
        const staggerClass = ['stagger-1', 'stagger-2', 'stagger-3', 'stagger-4'][idx % 4];
        return (
          <div
            key={item.label}
            className={`p-5 sm:p-6 flex flex-col justify-between gap-2.5 transition-colors hover:bg-[#FAF8F5] animate-card ${staggerClass}`}
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] font-bold text-[#5C6763]">
              {item.label}
            </span>
            <div className="flex items-baseline gap-2.5">
              <span className={`font-mono tabular-nums text-3xl sm:text-4xl font-bold tracking-tight ${valueColor}`}>
                {item.value}
              </span>
              {item.sublabel && <span className="text-[13px] font-semibold text-[#5C6763] truncate">{item.sublabel}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="border border-dashed border-[#D5CEBF] bg-[#FAF8F5] rounded-[3px] px-6 py-12 text-center">
      <h4 className="font-display text-2xl font-bold text-[#1A382B]">{title}</h4>
      <p className="mt-1.5 text-sm text-[#5C6763] max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] transition-colors whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-[#1C2421]/55 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-y-auto bg-white border border-[#DED8CA] rounded-[3px] shadow-2xl animate-view`}>
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E6E2D8] bg-[#FAF8F5]">
          <div>
            <h3 className="font-display text-2xl font-bold text-[#1A382B] leading-tight">{title}</h3>
            {subtitle && <p className="mt-1 text-sm text-[#5C6763]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-[2px] text-[#5C6763] hover:text-[#1C2421] hover:bg-[#F1EDE4] transition-colors shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2.5 w-[min(360px,calc(100vw-2.5rem))]" aria-live="polite">
      {toasts.map((t) => {
        const iconMap = {
          success: <CheckCircle2 className="h-4 w-4 text-[#1A382B] shrink-0 mt-0.5" />,
          error: <XCircle className="h-4 w-4 text-[#9A3412] shrink-0 mt-0.5" />,
          warning: <AlertTriangle className="h-4 w-4 text-amber-800 shrink-0 mt-0.5" />,
          info: <Info className="h-4 w-4 text-[#1A382B] shrink-0 mt-0.5" />,
        };
        return (
          <div
            key={t.id}
            className="flex items-start gap-3 p-3.5 bg-white border border-[#DED8CA] rounded-[3px] shadow-lg animate-view"
          >
            {iconMap[t.type]}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#1C2421]">{t.title}</p>
              {t.description && <p className="text-xs text-[#5C6763] mt-0.5">{t.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-[#5C6763] hover:text-[#1C2421] p-0.5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function QrCodeCanvas({ value, size = 160 }: { value: string; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!canvasRef.current || !value) return;
    QRCode.toCanvas(canvasRef.current, value, {
      width: size,
      margin: 1,
      color: { dark: '#1C2421', light: '#FFFFFF' },
    }).catch(() => {});
  }, [value, size]);

  return <canvas ref={canvasRef} width={size} height={size} className="rounded-[2px] border border-[#E6E2D8] bg-white" />;
}

export function GatepassPrintModal({
  gatepass,
  studentPhoto,
  onClose,
}: {
  gatepass: Gatepass | null;
  studentPhoto?: string;
  onClose: () => void;
}) {
  if (!gatepass) return null;
  return (
    <Modal
      open={Boolean(gatepass)}
      title="Official Digital Gatepass"
      subtitle="Present this QR pass at Security Posts 1 or 2 for biometric verification."
      onClose={onClose}
      maxWidth="max-w-xl"
    >
      <div id="printable-gatepass" className="border border-[#DED8CA] rounded-[3px] p-6 bg-[#FCFBF9]">
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E2D8] pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
              Dhole Patil College of Engineering, Pune
            </p>
            <h4 className="font-display text-2xl font-bold text-[#1A382B] mt-0.5">Hostel Movement Gatepass</h4>
            <p className="font-mono text-xs text-[#5C6763] mt-1 tabular-nums">{gatepass.id}</p>
          </div>
          <StatusLabel status={gatepass.status} />
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-6 items-center">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={gatepass.studentName} src={studentPhoto} size="lg" />
              <div>
                <p className="text-base font-semibold text-[#1C2421]">{gatepass.studentName}</p>
                <p className="text-xs text-[#5C6763] font-mono tabular-nums">
                  {gatepass.studentId} · {gatepass.branch}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm pt-3 border-t border-[#E6E2D8]">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C6763]">Room / Block</span>
                <span className="font-medium text-[#1C2421] font-mono tabular-nums">
                  {gatepass.room} · {gatepass.block}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C6763]">Floor</span>
                <span className="font-medium text-[#1C2421]">{gatepass.floor}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C6763]">Departure</span>
                <span className="font-medium text-[#1C2421] font-mono tabular-nums">
                  {formatShortDate(gatepass.date)} · {formatDisplayTime(gatepass.time)}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C6763]">Duration</span>
                <span className="font-medium text-[#1C2421] font-mono tabular-nums">
                  {gatepass.days} {gatepass.days === 1 ? 'Day' : 'Days'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E6E2D8]">
              <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C6763]">Reason / Purpose</span>
              <p className="text-sm text-[#1C2421] mt-0.5">{gatepass.purpose}</p>
            </div>

            {gatepass.wardenRemark && (
              <div className="pt-3 border-t border-[#E6E2D8]">
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C6763]">Warden Remark</span>
                <p className="text-sm text-[#5C6763] mt-0.5">{gatepass.wardenRemark}</p>
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-2 mx-auto">
            <QrCodeCanvas value={gatepass.id} size={156} />
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C6763] tabular-nums">
              Scan at Gate Post
            </span>
          </div>
        </div>

        <p className="mt-5 pt-4 border-t border-[#E6E2D8] text-xs text-[#5C6763]">
          Curfew Notice: All hostel residents must return before 09:30 PM. Unauthorized late entry will be escalated to the Chief Warden.
        </p>
      </div>

      <div className="mt-5 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] transition-colors"
        >
          Close
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] transition-colors"
        >
          <Printer className="h-4 w-4" />
          Print Pass
        </button>
      </div>
    </Modal>
  );
}

/** Live camera capture modal for Photo Verification during Exit / Entry recording */
export function PhotoCaptureModal({
  open,
  title,
  onClose,
  onCaptured,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onCaptured: (photoDataUrl?: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopStream();
      setCameraError(null);
      return;
    }
    let cancelled = false;
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera API unavailable in this browser. You can upload a photo or proceed with identity confirmation.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraActive(true);
      } catch {
        setCameraError('Camera access was blocked or no webcam is attached. Upload a snapshot or confirm manually.');
      }
    }
    start();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open]);

  const handleCapture = () => {
    if (videoRef.current && cameraActive) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 480;
      canvas.height = videoRef.current.videoHeight || 360;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        stopStream();
        onCaptured(dataUrl);
        return;
      }
    }
    stopStream();
    onCaptured(undefined);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      stopStream();
      onCaptured(typeof reader.result === 'string' ? reader.result : undefined);
    };
    reader.readAsDataURL(file);
  };

  return (
    <Modal
      open={open}
      title={title}
      subtitle="Biometric photo check confirms the resident's presence before logging movement."
      onClose={() => {
        stopStream();
        onClose();
      }}
    >
      <div className="space-y-4">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[3px] bg-[#1C2421] border border-[#DED8CA] flex items-center justify-center">
          <video ref={videoRef} muted playsInline className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`} />
          {!cameraActive && (
            <div className="px-6 text-center text-[#E6E2D8] space-y-2">
              <Camera className="h-8 w-8 mx-auto text-[#DED8CA]" />
              <p className="text-sm font-medium text-white">Camera Preview Unavailable</p>
              <p className="text-xs text-[#DED8CA]/80 max-w-xs mx-auto">
                {cameraError || 'Requesting camera permission...'}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] cursor-pointer transition-colors">
            <Upload className="h-4 w-4" />
            Upload Photo
            <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
          </label>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                stopStream();
                onClose();
              }}
              className="px-4 py-2 text-sm font-medium text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCapture}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] transition-colors"
            >
              <Camera className="h-4 w-4" />
              {cameraActive ? 'Capture & Verify' : 'Confirm & Log'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/** Confirmation dialog for Student Emergency SOS trigger with live GPS sharing */
export function ConfirmSosModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (message: string, location: string, liveLocation?: LiveCoordinates) => void;
}) {
  const [message, setMessage] = useState('');
  const [location, setLocation] = useState('');
  const [shareLive, setShareLive] = useState(true);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'ready' | 'error'>('idle');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);

  const requestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setGpsError('Geolocation is not supported by this browser. Enter your location manually below.');
      return;
    }
    setGpsStatus('locating');
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGpsStatus('ready');
      },
      (err) => {
        setGpsStatus('error');
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Location permission denied. Allow location access in your browser or enter your location manually.');
        } else {
          setGpsError('Unable to acquire GPS fix right now. Retry or enter your location manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
  };

  useEffect(() => {
    if (open && shareLive && !coords && gpsStatus === 'idle') {
      requestGps();
    }
    if (!open) {
      setGpsStatus('idle');
      setGpsError(null);
      setCoords(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleToggleShare = (checked: boolean) => {
    setShareLive(checked);
    if (checked && !coords) {
      requestGps();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const liveLocation: LiveCoordinates | undefined =
      shareLive && coords
        ? {
            lat: coords.lat,
            lng: coords.lng,
            accuracy: coords.accuracy,
            updatedAt: nowTimestamp(),
            isSharing: true,
          }
        : undefined;
    onConfirm(message, location, liveLocation);
    setMessage('');
    setLocation('');
  };

  return (
    <Modal
      open={open}
      title="Trigger Emergency SOS Alert"
      subtitle="This immediately alerts both the Hostel Warden and Campus Security Desk."
      onClose={onClose}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-3 p-3.5 rounded-[2px] bg-[#9A3412]/8 border border-[#9A3412]/30 text-[#7C2D12]">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5 text-[#9A3412]" />
          <p className="text-xs leading-relaxed">
            Use only for genuine campus safety or medical emergencies. This hostel alert supplements—and does not replace—official public emergency services (dial 112 for life-threatening emergencies).
          </p>
        </div>

        {/* Live GPS Sharing Section (explicit, revocable consent) */}
        <div className="p-4 border border-[#E6E2D8] rounded-[2px] bg-[#FAF8F5] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={shareLive}
                onChange={(e) => handleToggleShare(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#1A382B] shrink-0"
              />
              <span>
                <span className="block text-sm font-semibold text-[#1C2421]">
                  Share Live GPS Location
                </span>
                <span className="block text-xs text-[#5C6763] mt-0.5">
                  Shares real-time coordinates with Warden & Security while this alert is active. You can stop sharing at any time.
                </span>
              </span>
            </label>
            {shareLive && (
              <button
                type="button"
                onClick={requestGps}
                disabled={gpsStatus === 'locating'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#1A382B] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#F1EDE4] disabled:opacity-50 shrink-0 whitespace-nowrap"
              >
                {gpsStatus === 'locating' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="h-3.5 w-3.5" />
                )}
                {gpsStatus === 'locating' ? 'Locating…' : 'Refresh GPS'}
              </button>
            )}
          </div>

          {shareLive && gpsStatus === 'ready' && coords && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#1A382B]">
                  <MapPin className="h-3.5 w-3.5" />
                  GPS location locked
                </span>
                <span className="font-mono text-[#1C2421] tabular-nums">
                  {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                  {typeof coords.accuracy === 'number' ? ` (±${Math.round(coords.accuracy)}m)` : ''}
                </span>
              </div>
              <SingleLocationMap
                lat={coords.lat}
                lng={coords.lng}
                accuracy={coords.accuracy}
                heightClass="h-44"
              />
            </div>
          )}

          {shareLive && gpsStatus === 'error' && gpsError && (
            <p className="text-xs text-[#9A3412]">{gpsError}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#1C2421] mb-1.5" htmlFor="sosLocation">
            Landmark / Building Details
          </label>
          <input
            id="sosLocation"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Block A corridor, Main Gate, Basketball Court"
            className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] bg-[#FCFBF9] text-[#1C2421]"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#1C2421] mb-1.5" htmlFor="sosMessage">
            Emergency Details
          </label>
          <textarea
            id="sosMessage"
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Briefly describe the emergency and assistance needed..."
            className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBF] rounded-[2px] focus:border-[#1A382B] bg-[#FCFBF9] text-[#1C2421] resize-y"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#9A3412] rounded-[2px] hover:bg-[#7C2D12] transition-colors"
          >
            Send Distress Alert
          </button>
        </div>
      </form>
    </Modal>
  );
}
