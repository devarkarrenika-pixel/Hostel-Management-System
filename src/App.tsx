import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ComplaintStatus,
  CookiePreferences,
  EmergencyStatus,
  Gatepass,
  GatepassStatus,
  LegalView,
  LiveCoordinates,
  MovementType,
  PortalSection,
  Role,
  SessionUser,
  StudentSection,
  ToastMessage,
  WardenSection,
  WatchmanSection,
} from './types';
import {
  appendMovementLog,
  authenticateUser,
  createComplaint,
  createEmergency,
  createGatepass,
  createStudentRecord,
  loadCookiePrefs,
  loadPortalState,
  loadSession,
  lookupPassForSecurity,
  PortalState,
  saveCookiePrefs,
  savePortalState,
  saveSession,
  setEmergencyStatus,
  stopEmergencySharing,
  updateComplaint,
  updateEmergencyLocation,
  updateGatepassStatus,
} from './store/portalStore';
import { generateCode, nowTimestamp } from './utils/helpers';
import { AuthPage } from './components/auth/AuthPage';
import { AppShell } from './components/layout/AppShell';
import { CookieBanner, CookiePrefModal, PolicyPage } from './components/legal/PolicyPages';
import { StudentPortal } from './components/student/StudentPortal';
import { WardenPortal } from './components/warden/WardenPortal';
import { WatchmanPortal } from './components/watchman/WatchmanPortal';
import { ConfirmSosModal, ToastStack } from './components/ui/Shared';

function defaultSectionForRole(role: Role): PortalSection {
  if (role === 'warden') return 'wardenDashboard';
  if (role === 'watchman') return 'watchmanDashboard';
  return 'studentDashboard';
}

export default function App() {
  const [state, setState] = useState<PortalState>(() => loadPortalState());
  const [session, setSession] = useState<SessionUser | null>(() => loadSession());
  const [section, setSection] = useState<PortalSection>(() => {
    const initial = loadSession();
    return initial ? defaultSectionForRole(initial.role) : 'studentDashboard';
  });
  const [legalView, setLegalView] = useState<LegalView>(null);
  const [cookiePrefs, setCookiePrefs] = useState<CookiePreferences>(() => loadCookiePrefs());
  const [cookieModalOpen, setCookieModalOpen] = useState(false);
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    savePortalState(state);
  }, [state]);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const counts = useMemo(
    () => ({
      pendingGatepasses: state.gatepasses.filter((g) => g.status === 'Pending').length,
      activeEmergencies: state.emergencies.filter((e) => e.status !== 'Resolved').length,
      openComplaints: state.complaints.filter((c) => c.status !== 'Resolved').length,
    }),
    [state.gatepasses, state.emergencies, state.complaints]
  );

  // Active SOS alert owned by the currently logged-in student with live GPS sharing enabled
  const mySharingAlert = useMemo(() => {
    if (!session || session.role !== 'student') return null;
    return (
      state.emergencies.find(
        (e) =>
          e.studentId.toLowerCase() === session.id.toLowerCase() &&
          e.status !== 'Resolved' &&
          e.liveLocation?.isSharing
      ) || null
    );
  }, [session, state.emergencies]);

  const sharingAlertId = mySharingAlert?.id ?? null;

  // Continuous live GPS updates while the student has an active sharing SOS alert
  useEffect(() => {
    if (!sharingAlertId || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setState((prev) =>
          updateEmergencyLocation(prev, sharingAlertId, {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          })
        );
      },
      () => {
        // Keep last known fix without spamming error toasts
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [sharingAlertId]);

  // Auth handlers
  const handleLogin = (role: Role, identifier: string, password: string): boolean => {
    const result = authenticateUser(state, role, identifier, password);
    if (!result.ok) {
      pushToast('error', 'Sign in failed', result.error);
      return false;
    }
    setSession(result.user);
    setSection(defaultSectionForRole(result.user.role));
    setLegalView(null);
    pushToast('success', `Welcome, ${result.user.name}`, `Signed in to ${role} portal.`);
    return true;
  };

  const handleLogout = () => {
    setSession(null);
    setLegalView(null);
    pushToast('info', 'Signed out', 'Your portal session has ended.');
  };

  const handleRegister = (payload: {
    name: string;
    id: string;
    room: string;
    branch: string;
    block: string;
    floor: string;
    contact: string;
    email: string;
    password: string;
    photoUrl?: string;
  }): boolean => {
    const res = createStudentRecord(state, payload);
    if (!res.ok) {
      pushToast('error', 'Registration failed', res.error);
      return false;
    }
    setState(res.state);
    pushToast('success', 'Student account created', `You can now sign in with ID ${res.student.id}.`);
    return true;
  };

  const handleRequestReset = (studentId: string, email: string) => {
    const student = state.students.find(
      (s) => s.id.toLowerCase() === studentId.trim().toLowerCase() && s.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!student) {
      return { ok: false, error: 'No matching student found for that Roll ID and email.' };
    }
    const token = generateCode('', 8);
    setState((prev) => ({
      ...prev,
      resetTokens: [{ studentId: student.id, email: student.email, token, createdAt: nowTimestamp() }, ...prev.resetTokens],
    }));
    pushToast('info', 'Reset code issued', 'Enter the 8-character code to set your new password.');
    return { ok: true, token };
  };

  const handleCompleteReset = (token: string, newPassword: string) => {
    const entry = state.resetTokens.find((t) => t.token.toUpperCase() === token.trim().toUpperCase());
    if (!entry) {
      return { ok: false, error: 'Invalid or expired reset code.' };
    }
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id.toLowerCase() === entry.studentId.toLowerCase() ? { ...s, password: newPassword } : s
      ),
      resetTokens: prev.resetTokens.filter((t) => t.token !== entry.token),
    }));
    pushToast('success', 'Password updated', 'Sign in using your new password.');
    return { ok: true };
  };

  const handleContactSubmit = (data: { name: string; email: string; subject: string; message: string }) => {
    setState((prev) => ({
      ...prev,
      contactMessages: [{ id: generateCode('MSG', 6), ...data, createdAt: nowTimestamp() }, ...prev.contactMessages],
    }));
    pushToast('success', 'Message sent', 'Hostel administration will respond via email.');
  };

  // Student handlers
  const handleApplyGatepass = (data: { purpose: string; date: string; time: string; days: number }) => {
    if (!session) return;
    const { state: next, gatepass } = createGatepass(state, session, data);
    setState(next);
    pushToast('success', 'Gatepass submitted', `Pass ID ${gatepass.id} sent for warden review.`);
  };

  const handleStudentMovement = (gatepass: Gatepass, type: MovementType, photoDataUrl?: string) => {
    if (!session) return;
    const { state: next, log } = appendMovementLog(state, {
      gatepass,
      type,
      recordedBy: `Self-Check (${session.name})`,
      remark: photoDataUrl ? 'Biometric photo captured' : 'Identity confirmed manually',
      photoDataUrl,
    });
    setState(next);
    pushToast(
      log.isLateCurfew ? 'warning' : 'success',
      type === 'EXIT' ? 'Exit recorded' : 'Entry recorded',
      log.isLateCurfew
        ? 'Logged after 09:30 PM curfew and flagged for review.'
        : `Movement logged under ${gatepass.id}.`
    );
  };

  const handleTriggerSos = (message: string, location: string, liveLocation?: LiveCoordinates) => {
    if (!session) return;
    const { state: next, alert } = createEmergency(state, session, message, location, liveLocation);
    setState(next);
    setSosModalOpen(false);
    pushToast(
      'error',
      'Emergency SOS sent',
      liveLocation
        ? `Alert ${alert.id} sent with live GPS sharing active.`
        : `Alert ${alert.id} dispatched to Warden and Security.`
    );
  };

  const handleStopSharing = () => {
    if (!sharingAlertId) return;
    setState((prev) => stopEmergencySharing(prev, sharingAlertId));
    pushToast('info', 'Live location stopped', `Location updates paused for alert ${sharingAlertId}.`);
  };

  const handleSubmitComplaint = (data: { title: string; room: string; description: string }) => {
    if (!session) return;
    const { state: next, complaint } = createComplaint(state, session, data);
    setState(next);
    pushToast(
      'success',
      'Complaint submitted',
      `Auto-tagged as ${complaint.category} · ${complaint.priority} Priority.`
    );
  };

  // Warden handlers
  const handleReviewGatepass = (id: string, status: GatepassStatus, remark: string) => {
    if (!session) return;
    setState((prev) => updateGatepassStatus(prev, id, status, remark, `Chief Warden (${session.name})`));
    pushToast(
      status === 'Approved' ? 'success' : 'warning',
      `Gatepass ${status.toLowerCase()}`,
      `Pass ${id} status updated.`
    );
  };

  const handleUpdateComplaint = (id: string, status: ComplaintStatus, note?: string) => {
    setState((prev) => updateComplaint(prev, id, status, note));
    pushToast('success', 'Complaint updated', `${id} marked as ${status}.`);
  };

  // Watchman & Warden emergency handlers
  const handleUpdateEmergencyStatus = (id: string, status: EmergencyStatus) => {
    if (!session) return;
    setState((prev) => setEmergencyStatus(prev, id, status, `${session.name} (${session.role})`));
    pushToast(status === 'Resolved' ? 'success' : 'info', `Emergency ${status}`, `Alert ${id} updated.`);
  };

  const handleRecordSecurityMovement = (
    gatepass: Gatepass,
    type: MovementType,
    remark: string,
    timestamp: string
  ) => {
    if (!session) return;
    const { state: next, log } = appendMovementLog(state, {
      gatepass,
      type,
      recordedBy: `Security Post 1 (${session.name})`,
      remark,
      timestamp,
    });
    setState(next);
    pushToast(
      log.isLateCurfew ? 'warning' : 'success',
      type === 'EXIT' ? 'Exit logged at gate' : 'Entry logged at gate',
      `${gatepass.studentName} (${gatepass.id}) saved.`
    );
  };

  const handleRefresh = () => {
    setState(loadPortalState());
    pushToast('info', 'Records refreshed', 'Showing latest hostel portal state.');
  };

  const handleSaveCookies = (next: CookiePreferences) => {
    saveCookiePrefs(next);
    setCookiePrefs({ ...next, saved: true });
    setCookieModalOpen(false);
    pushToast('success', 'Preferences saved', 'Your cookie settings have been updated.');
  };

  if (legalView) {
    return (
      <>
        <PolicyPage view={legalView} onBack={() => setLegalView(null)} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <>
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {mySharingAlert && mySharingAlert.liveLocation && (
        <div className="bg-[#9A3412] text-white px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-3 sticky top-0 z-40">
          <span className="font-medium">
            Live SOS location sharing active for <span className="font-mono">{mySharingAlert.id}</span> (
            <span className="font-mono tabular-nums">
              {mySharingAlert.liveLocation.lat.toFixed(5)}, {mySharingAlert.liveLocation.lng.toFixed(5)}
            </span>
            )
          </span>
          <button
            type="button"
            onClick={handleStopSharing}
            className="px-3 py-1 text-xs font-semibold text-[#7C2D12] bg-white rounded-[2px] hover:bg-[#FAF8F5] transition-colors whitespace-nowrap"
          >
            Stop Sharing Live Location
          </button>
        </div>
      )}

      {!session ? (
        <AuthPage
          onLogin={handleLogin}
          onRegister={handleRegister}
          onRequestReset={handleRequestReset}
          onCompleteReset={handleCompleteReset}
          onContactSubmit={handleContactSubmit}
          onOpenLegal={setLegalView}
          onOpenCookiePrefs={() => setCookieModalOpen(true)}
        />
      ) : (
        <AppShell
          user={session}
          activeSection={section}
          onNavigate={setSection}
          onLogout={handleLogout}
          onOpenSos={() => setSosModalOpen(true)}
          onOpenLegal={setLegalView}
          counts={counts}
        >
          {session.role === 'student' && (
            <StudentPortal
              user={session}
              section={section as StudentSection}
              onNavigate={(s) => setSection(s)}
              gatepasses={state.gatepasses}
              movements={state.movements}
              complaints={state.complaints}
              onApplyGatepass={handleApplyGatepass}
              onRecordMovement={handleStudentMovement}
              onSubmitComplaint={handleSubmitComplaint}
              onOpenSos={() => setSosModalOpen(true)}
            />
          )}

          {session.role === 'warden' && (
            <WardenPortal
              section={section as WardenSection}
              onNavigate={(s) => setSection(s)}
              students={state.students}
              gatepasses={state.gatepasses}
              movements={state.movements}
              emergencies={state.emergencies}
              complaints={state.complaints}
              onReviewGatepass={handleReviewGatepass}
              onResolveEmergency={(id) => handleUpdateEmergencyStatus(id, 'Resolved')}
              onUpdateComplaint={handleUpdateComplaint}
              onRefresh={handleRefresh}
            />
          )}

          {session.role === 'watchman' && (
            <WatchmanPortal
              section={section as WatchmanSection}
              onNavigate={(s) => setSection(s)}
              students={state.students}
              gatepasses={state.gatepasses}
              movements={state.movements}
              emergencies={state.emergencies}
              onLookupPass={(q) => lookupPassForSecurity(state, q)}
              onRecordSecurityMovement={handleRecordSecurityMovement}
              onUpdateEmergencyStatus={handleUpdateEmergencyStatus}
              onRefresh={handleRefresh}
            />
          )}
        </AppShell>
      )}

      <ConfirmSosModal
        open={sosModalOpen}
        onClose={() => setSosModalOpen(false)}
        onConfirm={handleTriggerSos}
      />

      {!cookiePrefs.saved && !session && (
        <CookieBanner
          onAcceptAll={() =>
            handleSaveCookies({ essential: true, analytics: true, functional: true, saved: true })
          }
          onCustomize={() => setCookieModalOpen(true)}
        />
      )}

      <CookiePrefModal
        open={cookieModalOpen}
        prefs={cookiePrefs}
        onClose={() => setCookieModalOpen(false)}
        onSave={handleSaveCookies}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
