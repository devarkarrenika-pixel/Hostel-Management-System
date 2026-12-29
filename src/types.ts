export type Role = 'student' | 'warden' | 'watchman';

export type GatepassStatus = 'Pending' | 'Approved' | 'Rejected';
export type MovementType = 'EXIT' | 'ENTRY';
export type EmergencyStatus = 'Active' | 'Acknowledged' | 'Dispatched' | 'Resolved';
export type ComplaintStatus = 'Pending' | 'In Progress' | 'Resolved';
export type ComplaintPriority = 'High' | 'Medium' | 'Low';
export type ComplaintCategory =
  | 'Electrical'
  | 'Plumbing'
  | 'Internet / Wi-Fi'
  | 'Cleaning'
  | 'Food / Mess'
  | 'Security'
  | 'Furniture'
  | 'Other';

export interface StudentRecord {
  id: string; // Roll / PRN ID e.g. CE2026001
  name: string;
  room: string;
  block: string;
  floor: string;
  branch: string;
  contact: string;
  email: string;
  password: string;
  photoUrl?: string;
  registeredAt: string;
}

export interface SessionUser {
  role: Role;
  id: string;
  name: string;
  room?: string;
  block?: string;
  floor?: string;
  branch?: string;
  contact?: string;
  email?: string;
  photoUrl?: string;
  registeredAt?: string;
}

export interface Gatepass {
  id: string; // e.g. GP-652014F393
  studentId: string;
  studentName: string;
  branch: string;
  room: string;
  block: string;
  floor: string;
  purpose: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  days: number;
  status: GatepassStatus;
  wardenRemark?: string;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface MovementLog {
  id: string;
  gatepassId: string;
  studentId: string;
  studentName: string;
  room: string;
  block: string;
  type: MovementType;
  timestamp: string; // YYYY-MM-DD HH:MM:SS
  recordedBy: string; // Student self-check or Watchman/Security name
  remark?: string;
  photoDataUrl?: string;
  isLateCurfew?: boolean;
}

export interface LiveCoordinates {
  lat: number;
  lng: number;
  accuracy?: number;
  updatedAt: string;
  isSharing: boolean;
}

export interface EmergencyAlert {
  id: string;
  studentId: string;
  studentName: string;
  room: string;
  block: string;
  contact: string;
  message: string;
  location: string;
  status: EmergencyStatus;
  liveLocation?: LiveCoordinates;
  locationHistory?: { lat: number; lng: number; timestamp: string }[];
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface Complaint {
  id: string;
  studentId: string;
  studentName: string;
  room: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  wardenNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface PasswordResetToken {
  studentId: string;
  email: string;
  token: string;
  createdAt: string;
}

export interface CookiePreferences {
  essential: true;
  analytics: boolean;
  functional: boolean;
  saved: boolean;
}

export type LegalView = 'privacy' | 'terms' | null;

export type StudentSection =
  | 'studentDashboard'
  | 'applySection'
  | 'myGatepassesSection'
  | 'movementSection'
  | 'profileSection'
  | 'complaintsSection'
  | 'newComplaintSection';

export type WardenSection =
  | 'wardenDashboard'
  | 'studentsSection'
  | 'requestsSection'
  | 'historySection'
  | 'movementWardenSection'
  | 'emergencySection'
  | 'wardenComplaintsSection'
  | 'allRecordsSection';

export type WatchmanSection =
  | 'watchmanDashboard'
  | 'watchmanScannerSection'
  | 'watchmanEmergencySection'
  | 'watchmanMovementSection';

export type PortalSection = StudentSection | WardenSection | WatchmanSection;

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
