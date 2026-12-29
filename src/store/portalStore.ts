import type {
  Complaint,
  ComplaintStatus,
  ContactSubmission,
  CookiePreferences,
  EmergencyAlert,
  EmergencyStatus,
  Gatepass,
  GatepassStatus,
  LiveCoordinates,
  MovementLog,
  MovementType,
  PasswordResetToken,
  Role,
  SessionUser,
  StudentRecord,
} from '../types';
import {
  detectComplaintCategory,
  detectComplaintPriority,
  generateCode,
  isAfterCurfew,
  nowTimestamp,
} from '../utils/helpers';

const STORAGE_KEY = 'dpcoe_hostel_portal_v2';
const SESSION_KEY = 'dpcoe_hostel_session_v2';
const COOKIE_KEY = 'dpcoe_cookie_prefs_v2';

export const CAMPUS_IMAGES = {
  securityHub: '/src/assets/images/campus_security_hub_1798537209924.jpg',
  hostelQuad: '/src/assets/images/campus_hostel_quad_1798537210141.jpg',
  gateHero: '/src/assets/images/campus_gate_hero_1798537211041.jpg',
  studentPortrait: '/src/assets/images/avatar_student_portrait_1798537210621.jpg',
};

export interface PortalState {
  students: StudentRecord[];
  gatepasses: Gatepass[];
  movements: MovementLog[];
  emergencies: EmergencyAlert[];
  complaints: Complaint[];
  contactMessages: ContactSubmission[];
  resetTokens: PasswordResetToken[];
}

function getInitialSeed(): PortalState {
  const today = new Date();
  const fmt = (offsetDays: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDays);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  return {
    students: [
      {
        id: 'CE2026001',
        name: 'Aarav Deshmukh',
        room: 'A-204',
        block: 'Block A',
        floor: '2nd Floor',
        branch: 'Computer Engineering',
        contact: '+91 98234 51092',
        email: 'aarav.deshmukh@dpcoe.edu.in',
        password: 'student123',
        photoUrl: CAMPUS_IMAGES.studentPortrait,
        registeredAt: `${fmt(-45)} 10:15:00`,
      },
      {
        id: 'IT2026014',
        name: 'Sneha Kulkarni',
        room: 'B-108',
        block: 'Block B',
        floor: '1st Floor',
        branch: 'Information Technology',
        contact: '+91 97652 33814',
        email: 'sneha.kulkarni@dpcoe.edu.in',
        password: 'student123',
        registeredAt: `${fmt(-42)} 11:40:00`,
      },
      {
        id: 'ME2026029',
        name: 'Rohan Patil',
        room: 'C-312',
        block: 'Block C',
        floor: '3rd Floor',
        branch: 'Mechanical Engineering',
        contact: '+91 98501 77420',
        email: 'rohan.patil@dpcoe.edu.in',
        password: 'student123',
        registeredAt: `${fmt(-39)} 14:22:00`,
      },
      {
        id: 'ENTC2026008',
        name: 'Priya Joshi',
        room: 'B-205',
        block: 'Block B',
        floor: '2nd Floor',
        branch: 'Electronics & Telecom',
        contact: '+91 96044 19283',
        email: 'priya.joshi@dpcoe.edu.in',
        password: 'student123',
        registeredAt: `${fmt(-30)} 09:05:00`,
      },
      {
        id: 'CE2026047',
        name: 'Siddharth Shinde',
        room: 'A-114',
        block: 'Block A',
        floor: '1st Floor',
        branch: 'Computer Engineering',
        contact: '+91 91580 64219',
        email: 'siddharth.shinde@dpcoe.edu.in',
        password: 'student123',
        registeredAt: `${fmt(-18)} 16:30:00`,
      },
      {
        id: 'CV2026019',
        name: 'Tanvi Nair',
        room: 'D-402',
        block: 'Block D',
        floor: '4th Floor',
        branch: 'Civil Engineering',
        contact: '+91 94220 88512',
        email: 'tanvi.nair@dpcoe.edu.in',
        password: 'student123',
        registeredAt: `${fmt(-12)} 12:10:00`,
      },
    ],
    gatepasses: [
      {
        id: 'GP-652014F393',
        studentId: 'CE2026001',
        studentName: 'Aarav Deshmukh',
        branch: 'Computer Engineering',
        room: 'A-204',
        block: 'Block A',
        floor: '2nd Floor',
        purpose: 'Weekend family visit to Nashik residence. Guardian informed and travel confirmed.',
        date: fmt(0),
        time: '16:30',
        days: 2,
        status: 'Approved',
        wardenRemark: 'Approved. Parent consent verified via telephone. Return before 09:30 PM Sunday.',
        createdAt: `${fmt(-1)} 11:20:00`,
        reviewedAt: `${fmt(-1)} 14:45:00`,
        reviewedBy: 'Chief Warden (Prof. M. R. Gokhale)',
      },
      {
        id: 'GP-884129C204',
        studentId: 'CE2026001',
        studentName: 'Aarav Deshmukh',
        branch: 'Computer Engineering',
        room: 'A-204',
        block: 'Block A',
        floor: '2nd Floor',
        purpose: 'Technical workshop attendance at COEP Technological University, Shivajinagar.',
        date: fmt(2),
        time: '08:30',
        days: 1,
        status: 'Pending',
        createdAt: `${fmt(0)} 09:12:00`,
      },
      {
        id: 'GP-441092B715',
        studentId: 'IT2026014',
        studentName: 'Sneha Kulkarni',
        branch: 'Information Technology',
        room: 'B-108',
        block: 'Block B',
        floor: '1st Floor',
        purpose: 'Dental follow-up appointment at Jehangir Hospital, Pune.',
        date: fmt(0),
        time: '14:00',
        days: 1,
        status: 'Approved',
        wardenRemark: 'Approved for medical visit. Present prescription at security desk on return.',
        createdAt: `${fmt(-1)} 17:05:00`,
        reviewedAt: `${fmt(0)} 08:30:00`,
        reviewedBy: 'Chief Warden (Prof. M. R. Gokhale)',
      },
      {
        id: 'GP-719305E881',
        studentId: 'ME2026029',
        studentName: 'Rohan Patil',
        branch: 'Mechanical Engineering',
        room: 'C-312',
        block: 'Block C',
        floor: '3rd Floor',
        purpose: 'Evening dinner outing with school friends at Koregaon Park.',
        date: fmt(0),
        time: '18:00',
        days: 1,
        status: 'Pending',
        createdAt: `${fmt(0)} 10:40:00`,
      },
      {
        id: 'GP-302847A619',
        studentId: 'ENTC2026008',
        studentName: 'Priya Joshi',
        branch: 'Electronics & Telecom',
        room: 'B-205',
        block: 'Block B',
        floor: '2nd Floor',
        purpose: 'Late night concert attendance near Balewadi Stadium.',
        date: fmt(-2),
        time: '20:30',
        days: 1,
        status: 'Rejected',
        wardenRemark: 'Declined — departure and estimated return violate 09:30 PM hostel curfew policy.',
        createdAt: `${fmt(-3)} 15:10:00`,
        reviewedAt: `${fmt(-3)} 18:00:00`,
        reviewedBy: 'Chief Warden (Prof. M. R. Gokhale)',
      },
      {
        id: 'GP-559182D044',
        studentId: 'CE2026047',
        studentName: 'Siddharth Shinde',
        branch: 'Computer Engineering',
        room: 'A-114',
        block: 'Block A',
        floor: '1st Floor',
        purpose: 'Passport verification appointment at PSK Mundhwa, Pune.',
        date: fmt(1),
        time: '10:00',
        days: 1,
        status: 'Pending',
        createdAt: `${fmt(0)} 08:55:00`,
      },
    ],
    movements: [
      {
        id: 'MV-10041',
        gatepassId: 'GP-441092B715',
        studentId: 'IT2026014',
        studentName: 'Sneha Kulkarni',
        room: 'B-108',
        block: 'Block B',
        type: 'EXIT',
        timestamp: `${fmt(0)} 13:52:14`,
        recordedBy: 'Security Post 1 (R. Pawar)',
        remark: 'Medical appointment',
        isLateCurfew: false,
      },
      {
        id: 'MV-10040',
        gatepassId: 'GP-652014F393',
        studentId: 'CE2026001',
        studentName: 'Aarav Deshmukh',
        room: 'A-204',
        block: 'Block A',
        type: 'EXIT',
        timestamp: `${fmt(-1)} 16:40:09`,
        recordedBy: 'Security Post 1 (R. Pawar)',
        remark: 'Luggage verified, left campus',
        isLateCurfew: false,
      },
      {
        id: 'MV-10039',
        gatepassId: 'GP-652014F393',
        studentId: 'CE2026001',
        studentName: 'Aarav Deshmukh',
        room: 'A-204',
        block: 'Block A',
        type: 'ENTRY',
        timestamp: `${fmt(-1)} 21:48:22`,
        recordedBy: 'Security Post 2 (V. Jadhav)',
        remark: 'Late arrival noted — bus delayed on Pune-Nashik highway',
        isLateCurfew: true,
      },
      {
        id: 'MV-10038',
        gatepassId: 'GP-441092B715',
        studentId: 'IT2026014',
        studentName: 'Sneha Kulkarni',
        room: 'B-108',
        block: 'Block B',
        type: 'ENTRY',
        timestamp: `${fmt(-2)} 19:15:04`,
        recordedBy: 'Security Post 1 (R. Pawar)',
        remark: 'Returned safely on time',
        isLateCurfew: false,
      },
    ],
    emergencies: [
      {
        id: 'EM-9042',
        studentId: 'CE2026047',
        studentName: 'Siddharth Shinde',
        room: 'A-114',
        block: 'Block A',
        contact: '+91 91580 64219',
        message: 'Minor sports injury near basketball court. Requesting first-aid kit and escort to medical room.',
        location: 'Campus Basketball Court / Block A Gate',
        status: 'Active',
        createdAt: `${fmt(0)} 11:08:32`,
        updatedAt: `${fmt(0)} 11:08:32`,
      },
      {
        id: 'EM-9038',
        studentId: 'CV2026019',
        studentName: 'Tanvi Nair',
        room: 'D-402',
        block: 'Block D',
        contact: '+91 94220 88512',
        message: 'Main corridor light flickering intermittently near Block D 4th floor stairwell.',
        location: 'Block D, 4th Floor Stairwell',
        status: 'Resolved',
        createdAt: `${fmt(-3)} 22:14:05`,
        updatedAt: `${fmt(-3)} 22:45:19`,
        updatedBy: 'Security Post 1 (R. Pawar)',
      },
    ],
    complaints: [
      {
        id: 'CMP-3012',
        studentId: 'CE2026001',
        studentName: 'Aarav Deshmukh',
        room: 'A-204',
        title: 'Study table lamp socket not working',
        description: 'The wall power socket beside the study desk has no electricity since yesterday evening.',
        category: 'Electrical',
        priority: 'Medium',
        status: 'In Progress',
        wardenNote: 'Electrician scheduled for Block A 2nd floor inspection today at 04:00 PM.',
        createdAt: `${fmt(-2)} 18:10:00`,
        updatedAt: `${fmt(-1)} 09:30:00`,
      },
      {
        id: 'CMP-3011',
        studentId: 'CE2026001',
        studentName: 'Aarav Deshmukh',
        room: 'A-204',
        title: 'Wi-Fi router drops frequently after 9 PM',
        description: 'Internet connection in Block A east corridor disconnects repeatedly during exam prep.',
        category: 'Internet / Wi-Fi',
        priority: 'Medium',
        status: 'Pending',
        createdAt: `${fmt(-1)} 21:55:00`,
        updatedAt: `${fmt(-1)} 21:55:00`,
      },
      {
        id: 'CMP-3009',
        studentId: 'IT2026014',
        studentName: 'Sneha Kulkarni',
        room: 'B-108',
        title: 'Bathroom tap is leaking continuously',
        description: 'Hot water tap in the washroom is dripping heavily and causing floor water buildup.',
        category: 'Plumbing',
        priority: 'Medium',
        status: 'Resolved',
        wardenNote: 'Washer replaced and valve tightened by plumbing maintenance staff.',
        createdAt: `${fmt(-5)} 08:20:00`,
        updatedAt: `${fmt(-4)} 15:40:00`,
      },
      {
        id: 'CMP-3014',
        studentId: 'ME2026029',
        studentName: 'Rohan Patil',
        room: 'C-312',
        title: 'No water supply in 3rd floor washbasin',
        description: 'Complete lack of water in the Block C 3rd floor washroom since 6 AM.',
        category: 'Plumbing',
        priority: 'High',
        status: 'Pending',
        createdAt: `${fmt(0)} 07:15:00`,
        updatedAt: `${fmt(0)} 07:15:00`,
      },
    ],
    contactMessages: [],
    resetTokens: [],
  };
}

export function loadPortalState(): PortalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = getInitialSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as PortalState;
  } catch {
    return getInitialSeed();
  }
}

export function savePortalState(state: PortalState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted preview sessions
  }
}

export function loadSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export function saveSession(user: SessionUser | null): void {
  try {
    if (!user) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage error
  }
}

export function loadCookiePrefs(): CookiePreferences {
  try {
    const raw = localStorage.getItem(COOKIE_KEY);
    if (raw) return JSON.parse(raw) as CookiePreferences;
  } catch {
    // Ignore
  }
  return { essential: true, analytics: false, functional: true, saved: false };
}

export function saveCookiePrefs(prefs: CookiePreferences): void {
  try {
    localStorage.setItem(COOKIE_KEY, JSON.stringify({ ...prefs, essential: true, saved: true }));
  } catch {
    // Ignore
  }
}

export function authenticateUser(
  state: PortalState,
  role: Role,
  identifier: string,
  password: string
): { ok: true; user: SessionUser } | { ok: false; error: string } {
  const cleanId = identifier.trim();
  if (!cleanId || !password) {
    return { ok: false, error: 'Please enter your ID/username and password.' };
  }

  if (role === 'warden') {
    if (cleanId.toLowerCase() === 'warden' && password === 'warden123') {
      return {
        ok: true,
        user: {
          role: 'warden',
          id: 'WARDEN-01',
          name: 'Prof. M. R. Gokhale',
          email: 'warden@dpcoe.edu.in',
          contact: '+91 20 6732 3001',
        },
      };
    }
    return { ok: false, error: 'Invalid warden credentials. Demo login: warden / warden123' };
  }

  if (role === 'watchman') {
    if (cleanId.toLowerCase() === 'watchman' && password === 'watchman123') {
      return {
        ok: true,
        user: {
          role: 'watchman',
          id: 'SEC-POST-1',
          name: 'R. Pawar',
          email: 'security@dpcoe.edu.in',
          contact: '+91 20 6732 3009',
        },
      };
    }
    return { ok: false, error: 'Invalid security credentials. Demo login: watchman / watchman123' };
  }

  const student = state.students.find((s) => s.id.toLowerCase() === cleanId.toLowerCase());
  if (!student) {
    return { ok: false, error: `No student found with Roll ID "${cleanId}". Try CE2026001 or register a new account.` };
  }
  if (student.password !== password) {
    return { ok: false, error: 'Incorrect password. Demo student login: CE2026001 / student123' };
  }

  return {
    ok: true,
    user: {
      role: 'student',
      id: student.id,
      name: student.name,
      room: student.room,
      block: student.block,
      floor: student.floor,
      branch: student.branch,
      contact: student.contact,
      email: student.email,
      photoUrl: student.photoUrl,
      registeredAt: student.registeredAt,
    },
  };
}

export function createStudentRecord(
  state: PortalState,
  payload: Omit<StudentRecord, 'registeredAt'>
): { ok: true; state: PortalState; student: StudentRecord } | { ok: false; error: string } {
  if (state.students.some((s) => s.id.toLowerCase() === payload.id.trim().toLowerCase())) {
    return { ok: false, error: `Student ID "${payload.id}" is already registered.` };
  }
  const student: StudentRecord = {
    ...payload,
    id: payload.id.trim().toUpperCase(),
    name: payload.name.trim(),
    room: payload.room.trim().toUpperCase(),
    registeredAt: nowTimestamp(),
  };
  return { ok: true, student, state: { ...state, students: [student, ...state.students] } };
}

export function createGatepass(
  state: PortalState,
  student: SessionUser,
  data: { purpose: string; date: string; time: string; days: number }
): { state: PortalState; gatepass: Gatepass } {
  const gatepass: Gatepass = {
    id: generateCode('GP', 10),
    studentId: student.id,
    studentName: student.name,
    branch: student.branch || 'Engineering',
    room: student.room || '—',
    block: student.block || '—',
    floor: student.floor || '—',
    purpose: data.purpose.trim(),
    date: data.date,
    time: data.time,
    days: Math.max(1, data.days || 1),
    status: 'Pending',
    createdAt: nowTimestamp(),
  };
  return { gatepass, state: { ...state, gatepasses: [gatepass, ...state.gatepasses] } };
}

export function updateGatepassStatus(
  state: PortalState,
  id: string,
  status: GatepassStatus,
  wardenRemark: string,
  reviewerName: string
): PortalState {
  return {
    ...state,
    gatepasses: state.gatepasses.map((g) =>
      g.id === id
        ? {
            ...g,
            status,
            wardenRemark: wardenRemark.trim() || (status === 'Approved' ? 'Approved by Warden.' : 'Rejected by Warden.'),
            reviewedAt: nowTimestamp(),
            reviewedBy: reviewerName,
          }
        : g
    ),
  };
}

export function appendMovementLog(
  state: PortalState,
  payload: {
    gatepass: Gatepass;
    type: MovementType;
    recordedBy: string;
    remark?: string;
    timestamp?: string;
    photoDataUrl?: string;
  }
): { state: PortalState; log: MovementLog } {
  const ts = payload.timestamp?.trim() || nowTimestamp();
  const log: MovementLog = {
    id: `MV-${Math.floor(10000 + Math.random() * 89999)}`,
    gatepassId: payload.gatepass.id,
    studentId: payload.gatepass.studentId,
    studentName: payload.gatepass.studentName,
    room: payload.gatepass.room,
    block: payload.gatepass.block,
    type: payload.type,
    timestamp: ts,
    recordedBy: payload.recordedBy,
    remark: payload.remark?.trim() || undefined,
    photoDataUrl: payload.photoDataUrl,
    isLateCurfew: payload.type === 'ENTRY' ? isAfterCurfew(ts) : false,
  };
  return { log, state: { ...state, movements: [log, ...state.movements] } };
}

export function createEmergency(
  state: PortalState,
  student: SessionUser,
  message: string,
  location: string,
  liveLocation?: LiveCoordinates
): { state: PortalState; alert: EmergencyAlert } {
  const ts = nowTimestamp();
  const alert: EmergencyAlert = {
    id: generateCode('EM', 4),
    studentId: student.id,
    studentName: student.name,
    room: student.room || '—',
    block: student.block || '—',
    contact: student.contact || '—',
    message: message.trim() || 'Emergency distress signal triggered from student portal.',
    location:
      location.trim() ||
      (liveLocation
        ? `Live GPS (${liveLocation.lat.toFixed(5)}, ${liveLocation.lng.toFixed(5)})`
        : `${student.block || 'Hostel'} · Room ${student.room || 'N/A'}`),
    status: 'Active',
    liveLocation,
    locationHistory: liveLocation ? [{ lat: liveLocation.lat, lng: liveLocation.lng, timestamp: ts }] : undefined,
    createdAt: ts,
    updatedAt: ts,
  };
  return { alert, state: { ...state, emergencies: [alert, ...state.emergencies] } };
}

export function updateEmergencyLocation(
  state: PortalState,
  id: string,
  coords: { lat: number; lng: number; accuracy?: number }
): PortalState {
  const ts = nowTimestamp();
  return {
    ...state,
    emergencies: state.emergencies.map((e) => {
      if (e.id !== id) return e;
      const history = e.locationHistory ?? [];
      const last = history[history.length - 1];
      const moved = !last || Math.abs(last.lat - coords.lat) > 0.00005 || Math.abs(last.lng - coords.lng) > 0.00005;
      return {
        ...e,
        liveLocation: {
          lat: coords.lat,
          lng: coords.lng,
          accuracy: coords.accuracy,
          updatedAt: ts,
          isSharing: true,
        },
        locationHistory: moved
          ? [...history.slice(-24), { lat: coords.lat, lng: coords.lng, timestamp: ts }]
          : history,
        updatedAt: ts,
      };
    }),
  };
}

export function stopEmergencySharing(state: PortalState, id: string): PortalState {
  const ts = nowTimestamp();
  return {
    ...state,
    emergencies: state.emergencies.map((e) =>
      e.id === id && e.liveLocation
        ? { ...e, liveLocation: { ...e.liveLocation, isSharing: false, updatedAt: ts }, updatedAt: ts }
        : e
    ),
  };
}

export function setEmergencyStatus(
  state: PortalState,
  id: string,
  status: EmergencyStatus,
  updatedBy: string
): PortalState {
  return {
    ...state,
    emergencies: state.emergencies.map((e) =>
      e.id === id
        ? {
            ...e,
            status,
            liveLocation:
              status === 'Resolved' && e.liveLocation
                ? { ...e.liveLocation, isSharing: false }
                : e.liveLocation,
            updatedAt: nowTimestamp(),
            updatedBy,
          }
        : e
    ),
  };
}

export function createComplaint(
  state: PortalState,
  student: SessionUser,
  data: { title: string; room: string; description: string }
): { state: PortalState; complaint: Complaint } {
  const combined = `${data.title} ${data.description}`;
  const ts = nowTimestamp();
  const complaint: Complaint = {
    id: `CMP-${Math.floor(3100 + Math.random() * 6899)}`,
    studentId: student.id,
    studentName: student.name,
    room: data.room.trim(),
    title: data.title.trim(),
    description: data.description.trim(),
    category: detectComplaintCategory(combined),
    priority: detectComplaintPriority(combined),
    status: 'Pending',
    createdAt: ts,
    updatedAt: ts,
  };
  return { complaint, state: { ...state, complaints: [complaint, ...state.complaints] } };
}

export function updateComplaint(
  state: PortalState,
  id: string,
  status: ComplaintStatus,
  wardenNote?: string
): PortalState {
  return {
    ...state,
    complaints: state.complaints.map((c) =>
      c.id === id
        ? {
            ...c,
            status,
            wardenNote: wardenNote !== undefined ? wardenNote : c.wardenNote,
            updatedAt: nowTimestamp(),
          }
        : c
    ),
  };
}

export function lookupPassForSecurity(
  state: PortalState,
  query: string
): { gatepass: Gatepass; student?: StudentRecord } | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  // Exact gatepass ID match first
  let pass = state.gatepasses.find((g) => g.id.toLowerCase() === q);
  if (!pass) {
    // Most recent approved pass by student ID, then any latest pass
    pass =
      state.gatepasses.find((g) => g.studentId.toLowerCase() === q && g.status === 'Approved') ||
      state.gatepasses.find((g) => g.studentId.toLowerCase() === q);
  }
  if (!pass) return null;
  const student = state.students.find((s) => s.id.toLowerCase() === pass!.studentId.toLowerCase());
  return { gatepass: pass, student };
}
