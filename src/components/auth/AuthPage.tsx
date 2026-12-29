import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Mail,
  Upload,
} from 'lucide-react';
import type { LegalView, Role } from '../../types';
import { computePasswordStrength, generateCode } from '../../utils/helpers';
import { CAMPUS_IMAGES } from '../../store/portalStore';
import { Modal } from '../ui/Shared';

const SLIDES = [
  {
    kicker: 'Campus Safety',
    title: 'Verified Student Movement',
    description:
      'Biometric face verification and real-time QR gatepass tracking across Security Posts 1 and 2.',
    image: CAMPUS_IMAGES.securityHub,
    imagePosition: 'object-center',
    caption: 'SECURITY POST 01 · QR & BIOMETRIC DESK',
    specs: [
      { label: 'GATE VERIFICATION', value: 'Posts 1 & 2 QR + Photo' },
      { label: 'ALERT DISPATCH', value: 'Live GPS Emergency SOS' },
    ],
  },
  {
    kicker: 'Digital Approvals',
    title: 'Instant Warden & Security Sync',
    description:
      'Streamlined leave applications, curfew audit logs, and transparent entry-exit registers.',
    image: CAMPUS_IMAGES.hostelQuad,
    imagePosition: 'object-center',
    caption: 'RESIDENTIAL QUAD · BLOCKS A – D',
    specs: [
      { label: 'CAMPUS SECURITY', value: 'Central Main Gate Control' },
      { label: 'TRACKING ACCURACY', value: 'Real-time Biometric & ID' },
    ],
  },
  {
    kicker: 'DPCOE Pune',
    title: '24/7 Hostel Administration',
    description:
      'Emergency SOS response, complaint triage, and permanent student movement records in one portal.',
    image: CAMPUS_IMAGES.gateHero,
    imagePosition: 'object-[22%_center]',
    caption: 'MAIN GATEWAY · 09:30 PM CURFEW WATCH',
    specs: [
      { label: 'RESIDENTIAL BLOCKS', value: 'Blocks A, B, C & D' },
      { label: 'CURFEW ENFORCEMENT', value: 'Automated 09:30 PM Audit' },
    ],
  },
];

export function AuthPage({
  onLogin,
  onRegister,
  onRequestReset,
  onCompleteReset,
  onContactSubmit,
  onOpenLegal,
  onOpenCookiePrefs,
}: {
  onLogin: (role: Role, identifier: string, password: string) => boolean;
  onRegister: (payload: {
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
  }) => boolean;
  onRequestReset: (studentId: string, email: string) => { ok: boolean; token?: string; error?: string };
  onCompleteReset: (token: string, newPassword: string) => { ok: boolean; error?: string };
  onContactSubmit: (data: { name: string; email: string; subject: string; message: string }) => void;
  onOpenLegal: (view: Exclude<LegalView, null>) => void;
  onOpenCookiePrefs: () => void;
}) {
  const [slideIdx, setSlideIdx] = useState(1);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [tab, setTab] = useState<'login' | 'register'>('login');

  // Login form state
  const [role, setRole] = useState<Role>('student');
  const [studentId, setStudentId] = useState('CE2026001');
  const [username, setUsername] = useState('warden');
  const [password, setPassword] = useState('student123');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regId, setRegId] = useState('');
  const [regRoom, setRegRoom] = useState('');
  const [regBranch, setRegBranch] = useState('');
  const [regBlock, setRegBlock] = useState('');
  const [regFloor, setRegFloor] = useState('');
  const [regContact, setRegContact] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regPhoto, setRegPhoto] = useState<string | undefined>(undefined);
  const [regError, setRegError] = useState<string | null>(null);

  // Modals
  const [forgotOpen, setForgotOpen] = useState(false);
  const [fpStudentId, setFpStudentId] = useState('');
  const [fpEmail, setFpEmail] = useState('');
  const [fpError, setFpError] = useState<string | null>(null);

  const [resetOpen, setResetOpen] = useState(false);
  const [issuedToken, setIssuedToken] = useState<string | null>(null);
  const [rpToken, setRpToken] = useState('');
  const [rpPassword, setRpPassword] = useState('');
  const [rpConfirm, setRpConfirm] = useState('');
  const [rpError, setRpError] = useState<string | null>(null);

  const [contactOpen, setContactOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cSubject, setCSubject] = useState('');
  const [cMessage, setCMessage] = useState('');

  useEffect(() => {
    if (carouselPaused) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [carouselPaused]);

  const strength = computePasswordStrength(rpPassword);

  const applyQuickDemo = (targetRole: Role) => {
    setRole(targetRole);
    setTab('login');
    if (targetRole === 'student') {
      setStudentId('CE2026001');
      setPassword('student123');
    } else if (targetRole === 'warden') {
      setUsername('warden');
      setPassword('warden123');
    } else {
      setUsername('watchman');
      setPassword('watchman123');
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(role, role === 'student' ? studentId : username, password);
  };

  const handleRegisterPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setRegPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    if (!regBlock || !regFloor) {
      setRegError('Please select both hostel block and floor.');
      return;
    }
    if (regPassword !== regConfirm) {
      setRegError('Passwords do not match.');
      return;
    }
    if (regPassword.length < 3) {
      setRegError('Password must be at least 3 characters long.');
      return;
    }
    const ok = onRegister({
      name: regName,
      id: regId,
      room: regRoom,
      branch: regBranch,
      block: regBlock,
      floor: regFloor,
      contact: regContact,
      email: regEmail,
      password: regPassword,
      photoUrl: regPhoto,
    });
    if (ok) {
      setTab('login');
      setRole('student');
      setStudentId(regId.trim().toUpperCase());
      setPassword(regPassword);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFpError(null);
    const res = onRequestReset(fpStudentId, fpEmail);
    if (!res.ok) {
      setFpError(res.error || 'Could not verify student account.');
      return;
    }
    const token = res.token || generateCode('', 8);
    setIssuedToken(token);
    setRpToken(token);
    setForgotOpen(false);
    setResetOpen(true);
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRpError(null);
    if (rpPassword.length < 6) {
      setRpError('New password must be at least 6 characters.');
      return;
    }
    if (rpPassword !== rpConfirm) {
      setRpError('Passwords do not match.');
      return;
    }
    const res = onCompleteReset(rpToken.trim().toUpperCase(), rpPassword);
    if (!res.ok) {
      setRpError(res.error || 'Invalid or expired reset code.');
      return;
    }
    setResetOpen(false);
    setRpToken('');
    setRpPassword('');
    setRpConfirm('');
    setIssuedToken(null);
  };

  const handleContact = (e: React.FormEvent) => {
    e.preventDefault();
    onContactSubmit({ name: cName, email: cEmail, subject: cSubject, message: cMessage });
    setContactOpen(false);
    setCName('');
    setCEmail('');
    setCSubject('');
    setCMessage('');
  };

  const currentSlide = SLIDES[slideIdx];

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F9F7F2] text-[#1C2421]">
      {/* Top Editorial Masthead */}
      <header className="flex flex-wrap items-center justify-between gap-4 px-6 sm:px-12 py-5 border-b border-[#E6E2D8] bg-[#FAF8F5]">
        <div className="flex items-baseline gap-3">
          <span className="font-[family-name:Verdana] text-[25.6px] font-bold leading-[40.68px] tracking-[-0.01em] text-[#1A382B] whitespace-nowrap">
            DPCOE Pune
          </span>
          <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.12em] text-[#9A3412] border-l border-[#E6E2D8] pl-3 whitespace-nowrap">
            Hostel Administration
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#5C6763]">
          <span className="hidden md:inline whitespace-nowrap">Verified Registry Node</span>
          <span className="font-mono text-[11px] font-bold tracking-[0.05em] text-[#1A382B] bg-[#F1EDE4] border border-[#DED8CA] px-2.5 py-1 rounded-[2px] whitespace-nowrap">
            Curfew 09:30 PM
          </span>
        </div>
      </header>

      {/* Main Two-Column Editorial Spread */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-2 max-w-[1600px] w-full mx-auto">
        {/* Left Editorial Narrative Column */}
        <section
          className="editorial-narrative-bg px-6 py-12 sm:px-12 lg:px-16 lg:py-16 border-b lg:border-b-0 lg:border-r border-[#E6E2D8] flex flex-col justify-between"
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          role="region"
          aria-roledescription="carousel"
          aria-label="Campus portal highlights"
        >
          <div className="my-auto space-y-6">
            {/* Editorial Cross-Fading Photo Frame */}
            <div className="relative aspect-[16/9] w-full max-w-[560px] overflow-hidden rounded-[3px] border border-[#DED8CA] bg-[#1A382B]">
              {SLIDES.map((slide, i) => (
                <img
                  key={slide.title}
                  src={slide.image}
                  alt={slide.title}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-cover ${slide.imagePosition} transition-opacity duration-700 ${
                    i === slideIdx ? 'opacity-100 carousel-zoom' : 'opacity-0 pointer-events-none'
                  }`}
                />
              ))}
              <div className="absolute inset-0 bg-gradient-to-t from-[#12271E]/85 via-[#12271E]/15 to-transparent" />
              <div className="relative z-10 h-full flex items-end justify-between px-4 py-3 gap-3">
                <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#F9F7F2]">
                  {currentSlide.caption}
                </span>
                <span className="font-mono text-[10.5px] text-[#E6B89C] tabular-nums shrink-0">
                  {String(slideIdx + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}
                </span>
              </div>
              {!carouselPaused && (
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/15">
                  <div key={slideIdx} className="h-full bg-[#9A3412] carousel-progress" />
                </div>
              )}
            </div>

            <div key={currentSlide.title} className="animate-view">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A3412] mb-3.5">
                {currentSlide.kicker}
              </p>
              <h2 className="font-display text-[clamp(2.4rem,3.9vw,3.7rem)] leading-[0.96] font-bold tracking-[-0.03em] text-[#1A382B] mb-5 max-w-lg">
                {currentSlide.title}
              </h2>
              <p className="text-[15.5px] leading-[1.68] text-[#5C6763] max-w-[480px] mb-7">
                {currentSlide.description}
              </p>

              <div className="border-t border-b border-[#E6E2D8] py-4 grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-[520px]">
                {currentSlide.specs.map((spec) => (
                  <div key={spec.label}>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C6763] mb-1">
                      {spec.label}
                    </p>
                    <p className="text-[14.5px] font-semibold text-[#1C2421]">{spec.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-8">
            <div className="flex items-center gap-2">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`View slide ${idx + 1}: ${s.title}`}
                  className={`h-[2px] border-0 cursor-pointer transition-all duration-300 ${
                    idx === slideIdx ? 'w-11 bg-[#9A3412]' : 'w-6 bg-[#D8D2C4] hover:bg-[#9A3412]/50'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSlideIdx((slideIdx - 1 + SLIDES.length) % SLIDES.length)}
                aria-label="Previous slide"
                className="w-[38px] h-[38px] border border-[#E6E2D8] bg-white hover:border-[#9A3412] hover:text-[#9A3412] text-[#1C2421] grid place-items-center rounded-[2px] transition-colors"
              >
                <ChevronLeft className="h-[18px] w-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((slideIdx + 1) % SLIDES.length)}
                aria-label="Next slide"
                className="w-[38px] h-[38px] border border-[#E6E2D8] bg-white hover:border-[#9A3412] hover:text-[#9A3412] text-[#1C2421] grid place-items-center rounded-[2px] transition-colors"
              >
                <ChevronRight className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </section>

        {/* Right Access Node Column */}
        <section className="px-6 py-12 sm:px-12 lg:px-16 lg:py-14 flex flex-col justify-center bg-white">
          <div className="max-w-[440px] w-full mx-auto animate-card">
            <div className="mb-7">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#9A3412] mb-1.5">
                Dhole Patil College of Engineering
              </p>
              <h1 className="font-display text-[2.45rem] font-bold text-[#1A382B] leading-[1.05] tracking-[-0.02em]">
                Hostel Gatepass Portal
              </h1>
              <p className="text-[14px] text-[#5C6763] mt-2">
                Official Movement & Campus Safety Management
              </p>
            </div>

            {/* Underline Segmented Tabs */}
            <div className="flex border-b border-[#E6E2D8] mb-6" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'login'}
                onClick={() => setTab('login')}
                className={`px-4 py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap ${
                  tab === 'login'
                    ? 'text-[#1A382B] border-[#9A3412]'
                    : 'text-[#5C6763] border-transparent hover:text-[#1A382B]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'register'}
                onClick={() => setTab('register')}
                className={`px-4 py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap ${
                  tab === 'register'
                    ? 'text-[#1A382B] border-[#9A3412]'
                    : 'text-[#5C6763] border-transparent hover:text-[#1A382B]'
                }`}
              >
                Student Registration
              </button>
            </div>

            {tab === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="loginRole" className="text-[12.5px] font-semibold text-[#1A382B]">
                    Account Type
                  </label>
                  <select
                    id="loginRole"
                    value={role}
                    onChange={(e) => {
                      const next = e.target.value as Role;
                      setRole(next);
                      if (next === 'student') {
                        setStudentId('CE2026001');
                        setPassword('student123');
                      } else if (next === 'warden') {
                        setUsername('warden');
                        setPassword('warden123');
                      } else {
                        setUsername('watchman');
                        setPassword('watchman123');
                      }
                    }}
                    className="w-full px-3.5 py-2.5 text-[14px] border border-[#D5CEBF] bg-[#FCFBF9] text-[#1C2421] rounded-[3px] focus:border-[#9A3412] focus:bg-white outline-none transition-colors"
                  >
                    <option value="student">Student Portal</option>
                    <option value="warden">Hostel Warden Portal</option>
                    <option value="watchman">Campus Security / Watchman Portal</option>
                  </select>
                </div>

                {role === 'student' ? (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="loginStudentId" className="text-[12.5px] font-semibold text-[#1A382B]">
                      Student Roll / Registration ID
                    </label>
                    <input
                      id="loginStudentId"
                      required
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="e.g. CE2026001"
                      autoComplete="username"
                      className="w-full px-3.5 py-2.5 text-[14px] font-mono tracking-[0.04em] border border-[#D5CEBF] bg-[#FCFBF9] text-[#1C2421] rounded-[3px] focus:border-[#9A3412] focus:bg-white outline-none transition-colors"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="loginUsername" className="text-[12.5px] font-semibold text-[#1A382B]">
                      {role === 'warden' ? 'Warden Username' : 'Security Officer Username'}
                    </label>
                    <input
                      id="loginUsername"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="username"
                      autoComplete="username"
                      className="w-full px-3.5 py-2.5 text-[14px] font-mono tracking-[0.04em] border border-[#D5CEBF] bg-[#FCFBF9] text-[#1C2421] rounded-[3px] focus:border-[#9A3412] focus:bg-white outline-none transition-colors"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="loginPassword" className="text-[12.5px] font-semibold text-[#1A382B]">
                      Password
                    </label>
                    {role === 'student' && (
                      <button
                        type="button"
                        onClick={() => {
                          setFpStudentId(studentId);
                          setFpError(null);
                          setForgotOpen(true);
                        }}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#9A3412] hover:underline"
                      >
                        <KeyRound className="h-3 w-3" />
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <input
                    id="loginPassword"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full px-3.5 py-2.5 text-[14px] border border-[#D5CEBF] bg-[#FCFBF9] text-[#1C2421] rounded-[3px] focus:border-[#9A3412] focus:bg-white outline-none transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="group w-full mt-2 py-3 px-4 bg-[#1A382B] hover:bg-[#12271E] text-white text-[14px] font-semibold rounded-[3px] flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Sign In to Portal</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>

                {/* Quick-fill Preset Strip */}
                <div className="pt-5 mt-5 border-t border-[#E6E2D8]">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#5C6763] mb-2.5">
                    Quick-fill portal access
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['student', 'warden', 'watchman'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => applyQuickDemo(r)}
                        className={`py-2 px-2.5 text-[12.5px] font-semibold border rounded-[2px] transition-colors whitespace-nowrap ${
                          role === r
                            ? 'border-[#1A382B] bg-[#F1ECE1] text-[#1A382B]'
                            : 'border-[#DED8CA] bg-[#FAF8F5] text-[#1C2421] hover:border-[#9A3412]'
                        }`}
                      >
                        {r === 'watchman' ? 'Security' : r === 'warden' ? 'Warden' : 'Student'}
                      </button>
                    ))}
                  </div>
                  <p className="font-mono text-[10.5px] text-[#8C8272] mt-2.5 leading-relaxed">
                    Student: CE2026001/student123 · Warden: warden/warden123 · Security: watchman/watchman123
                  </p>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                {regError && (
                  <div className="p-3 text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#FECACA] rounded-[2px]">
                    {regError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="regName" className="block text-[12px] font-semibold text-[#1A382B] mb-1">
                      Full Name
                    </label>
                    <input
                      id="regName"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] focus:border-[#9A3412] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="regStudentId" className="block text-[12px] font-semibold text-[#1A382B] mb-1">
                      Student Roll / PRN ID
                    </label>
                    <input
                      id="regStudentId"
                      required
                      value={regId}
                      onChange={(e) => setRegId(e.target.value)}
                      placeholder="CE2026001"
                      className="w-full px-3 py-2 text-sm font-mono border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] focus:border-[#9A3412] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="regRoom" className="block text-[12px] font-semibold text-[#1A382B] mb-1">
                      Room Number
                    </label>
                    <input
                      id="regRoom"
                      required
                      value={regRoom}
                      onChange={(e) => setRegRoom(e.target.value)}
                      placeholder="204"
                      className="w-full px-3 py-2 text-sm font-mono border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] focus:border-[#9A3412] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="regBranch" className="block text-[12px] font-semibold text-[#1A382B] mb-1">
                      Branch / Department
                    </label>
                    <input
                      id="regBranch"
                      required
                      value={regBranch}
                      onChange={(e) => setRegBranch(e.target.value)}
                      placeholder="Computer Eng."
                      className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] focus:border-[#9A3412] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="regBlock" className="block text-[12px] font-semibold text-[#1A382B] mb-1">
                      Hostel Block
                    </label>
                    <select
                      id="regBlock"
                      required
                      value={regBlock}
                      onChange={(e) => setRegBlock(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] focus:border-[#9A3412] focus:bg-white"
                    >
                      <option value="">Select Block</option>
                      <option value="Block A">Block A</option>
                      <option value="Block B">Block B</option>
                      <option value="Block C">Block C</option>
                      <option value="Block D">Block D</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="regFloor" className="block text-[12px] font-semibold text-[#1A382B] mb-1">
                      Floor
                    </label>
                    <select
                      id="regFloor"
                      required
                      value={regFloor}
                      onChange={(e) => setRegFloor(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] focus:border-[#9A3412] focus:bg-white"
                    >
                      <option value="">Select Floor</option>
                      <option value="Ground Floor">Ground Floor</option>
                      <option value="1st Floor">1st Floor</option>
                      <option value="2nd Floor">2nd Floor</option>
                      <option value="3rd Floor">3rd Floor</option>
                      <option value="4th Floor">4th Floor</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="regContact" className="block text-[12px] font-semibold text-[#1A382B] mb-1">
                      Contact Number
                    </label>
                    <input
                      id="regContact"
                      type="tel"
                      required
                      value={regContact}
                      onChange={(e) => setRegContact(e.target.value)}
                      placeholder="+91 9876543210"
                      className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] focus:border-[#9A3412] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="regEmail" className="block text-[12px] font-semibold text-[#1A382B] mb-1">
                      Institutional Email
                    </label>
                    <input
                      id="regEmail"
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="student@dpcoe.edu.in"
                      className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] focus:border-[#9A3412] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="regPassword" className="block text-[12px] font-semibold text-[#1A382B] mb-1">
                      Password
                    </label>
                    <input
                      id="regPassword"
                      type="password"
                      required
                      minLength={3}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] focus:border-[#9A3412] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="regConfirmPassword" className="block text-[12px] font-semibold text-[#1A382B] mb-1">
                      Confirm Password
                    </label>
                    <input
                      id="regConfirmPassword"
                      type="password"
                      required
                      value={regConfirm}
                      onChange={(e) => setRegConfirm(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] focus:border-[#9A3412] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#1A382B] bg-[#FAF8F5] border border-[#DED8CA] rounded-[2px] hover:border-[#9A3412] cursor-pointer transition-colors">
                    <Upload className="h-3.5 w-3.5" />
                    {regPhoto ? 'Photo Selected' : 'Upload ID Photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleRegisterPhoto} />
                  </label>
                  {regPhoto && (
                    <img
                      src={regPhoto}
                      alt="ID preview"
                      className="h-9 w-9 rounded-[2px] object-cover border border-[#DED8CA]"
                    />
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 py-3 px-4 bg-[#1A382B] hover:bg-[#12271E] text-white text-[14px] font-semibold rounded-[3px] transition-colors"
                >
                  Complete Registration
                </button>
              </form>
            )}

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#5C6763] hover:text-[#9A3412] transition-colors"
              >
                <Mail className="h-3.5 w-3.5" />
                Contact Administration
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Base Colophon */}
      <footer className="flex flex-wrap items-center justify-between gap-4 px-6 sm:px-12 py-4 border-t border-[#E6E2D8] bg-[#FAF8F5] font-mono text-[11px] text-[#5C6763]">
        <span>Hostel Administration Office · DPCOE Pune</span>
        <div className="flex items-center gap-5">
          <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[#9A3412] transition-colors">
            Privacy Policy
          </button>
          <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[#9A3412] transition-colors">
            Terms
          </button>
          <button type="button" onClick={onOpenCookiePrefs} className="hover:text-[#9A3412] transition-colors">
            Cookies
          </button>
        </div>
      </footer>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        title="Reset Your Password"
        subtitle="Enter your registered Student Roll ID and email to generate a one-time reset code."
        onClose={() => setForgotOpen(false)}
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          {fpError && (
            <div className="p-3 text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#FECACA] rounded-[2px]">{fpError}</div>
          )}
          <div>
            <label htmlFor="fpStudentId" className="block text-sm font-semibold text-[#1A382B] mb-1.5">
              Student Roll / Registration ID
            </label>
            <input
              id="fpStudentId"
              required
              value={fpStudentId}
              onChange={(e) => setFpStudentId(e.target.value)}
              placeholder="e.g. CE2026001"
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px]"
            />
          </div>
          <div>
            <label htmlFor="fpEmail" className="block text-sm font-semibold text-[#1A382B] mb-1.5">
              Registered Email Address
            </label>
            <input
              id="fpEmail"
              type="email"
              required
              value={fpEmail}
              onChange={(e) => setFpEmail(e.target.value)}
              placeholder="aarav.deshmukh@dpcoe.edu.in"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px]"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#1C2421] border border-[#DED8CA] bg-[#FAF8F5] rounded-[2px] hover:border-[#9A3412]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E]"
            >
              Send Reset Code
            </button>
          </div>
        </form>
      </Modal>

      {/* Set New Password Modal */}
      <Modal
        open={resetOpen}
        title="Set New Password"
        subtitle="Enter your 8-character reset code and choose a strong new password."
        onClose={() => setResetOpen(false)}
      >
        <form onSubmit={handleResetSubmit} className="space-y-4">
          {issuedToken && (
            <div className="p-3 bg-[#F1EDE4] border border-[#DED8CA] rounded-[2px] text-xs text-[#1C2421]">
              Reset code generated for demo verification:{' '}
              <span className="font-mono font-bold text-[#1A382B] select-all">{issuedToken}</span>
            </div>
          )}
          {rpError && (
            <div className="p-3 text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#FECACA] rounded-[2px]">{rpError}</div>
          )}
          <div>
            <label htmlFor="rpToken" className="block text-sm font-semibold text-[#1A382B] mb-1.5">
              Reset Code
            </label>
            <input
              id="rpToken"
              required
              value={rpToken}
              onChange={(e) => setRpToken(e.target.value)}
              placeholder="Paste your 8-character reset code"
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px]"
            />
          </div>
          <div>
            <label htmlFor="rpNewPassword" className="block text-sm font-semibold text-[#1A382B] mb-1.5">
              New Password
            </label>
            <input
              id="rpNewPassword"
              type="password"
              required
              minLength={6}
              value={rpPassword}
              onChange={(e) => setRpPassword(e.target.value)}
              placeholder="Min. 6 characters"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px]"
            />
            {rpPassword && (
              <div className="mt-2 space-y-1">
                <div className="h-1.5 w-full bg-[#E6E2D8] overflow-hidden">
                  <div className={`h-full transition-all ${strength.color}`} style={{ width: `${strength.score}%` }} />
                </div>
                <p className="text-[11px] font-mono text-[#5C6763]">Password strength: {strength.label}</p>
              </div>
            )}
          </div>
          <div>
            <label htmlFor="rpConfirmPassword" className="block text-sm font-semibold text-[#1A382B] mb-1.5">
              Confirm New Password
            </label>
            <input
              id="rpConfirmPassword"
              type="password"
              required
              value={rpConfirm}
              onChange={(e) => setRpConfirm(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px]"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#1C2421] border border-[#DED8CA] bg-[#FAF8F5] rounded-[2px] hover:border-[#9A3412]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E]"
            >
              Reset Password
            </button>
          </div>
        </form>
      </Modal>

      {/* Contact Hostel Administration Modal */}
      <Modal
        open={contactOpen}
        title="Contact Hostel Administration"
        subtitle="Submit queries regarding gatepasses, room allocation, or portal access."
        onClose={() => setContactOpen(false)}
      >
        <form onSubmit={handleContact} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contactName" className="block text-sm font-semibold text-[#1A382B] mb-1">
                Full Name
              </label>
              <input
                id="contactName"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="John Doe"
                className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px]"
              />
            </div>
            <div>
              <label htmlFor="contactEmail" className="block text-sm font-semibold text-[#1A382B] mb-1">
                Email Address
              </label>
              <input
                id="contactEmail"
                type="email"
                required
                value={cEmail}
                onChange={(e) => setCEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="contactSubject" className="block text-sm font-semibold text-[#1A382B] mb-1">
              Subject
            </label>
            <input
              id="contactSubject"
              required
              value={cSubject}
              onChange={(e) => setCSubject(e.target.value)}
              placeholder="e.g. Gatepass issue, Room query..."
              className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px]"
            />
          </div>
          <div>
            <label htmlFor="contactMessage" className="block text-sm font-semibold text-[#1A382B] mb-1">
              Message
            </label>
            <textarea
              id="contactMessage"
              rows={4}
              required
              value={cMessage}
              onChange={(e) => setCMessage(e.target.value)}
              placeholder="Describe your query or concern in detail..."
              className="w-full px-3 py-2 text-sm border border-[#D5CEBF] bg-[#FCFBF9] rounded-[3px] resize-y"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#1C2421] border border-[#DED8CA] bg-[#FAF8F5] rounded-[2px] hover:border-[#9A3412]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E]"
            >
              Send Message
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
