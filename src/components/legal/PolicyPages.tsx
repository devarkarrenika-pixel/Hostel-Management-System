import React, { useState } from 'react';
import { ArrowLeft, Cookie } from 'lucide-react';
import type { CookiePreferences, LegalView } from '../../types';
import { Modal } from '../ui/Shared';

const PRIVACY_SECTIONS = [
  {
    title: '1. Purpose and Scope',
    body: 'This Privacy Policy governs the collection, processing, storage, and protection of personal data gathered through the DPCOE Digital Hostel Gatepass System (gatepass.dpcoe.ac.in). It applies to all registered hostel residents, resident caretakers, wardens, and campus security personnel at Dhole Patil College of Engineering, Pune. The system is deployed strictly for student residential safety, movement accountability, and authorized campus entry and exit management.',
  },
  {
    title: '2. Categories of Information Collected',
    body: 'The portal collects resident identity details (full name, college PRN / roll number, branch, hostel block, floor, and room assignment), contact information (mobile number and institutional email), gatepass application records (purpose, schedule, duration, and approval remarks), biometric/photo verification snapshots recorded at exit and entry gates, emergency SOS location notes, and hostel maintenance complaint records.',
  },
  {
    title: '3. Legal Basis and Purpose of Processing',
    body: 'Personal data is processed in accordance with the Digital Personal Data Protection (DPDP) Act 2023 on the basis of legitimate institutional safety obligations and informed resident consent provided during hostel onboarding. Information is used exclusively to approve leave requests, verify gate clearance, enforce the 09:30 PM campus curfew, coordinate emergency assistance, and resolve facility complaints.',
  },
  {
    title: '4. Data Storage, Access Control, and Security',
    body: 'Access to resident records is strictly role-segregated between Students (own records only), Wardens (oversight and approvals), and Campus Security personnel (gate clearance and distress response). Passwords and account sessions are protected by institutional security controls, and movement audit entries are timestamped to preserve record integrity.',
  },
  {
    title: '5. Retention and Deletion Schedule',
    body: 'Active student profiles remain stored for the duration of hostel residency. Gatepass approvals, entry/exit logs, and complaint histories are retained for institutional safety audits across the academic year and archived or purged per university compliance timelines once a resident checks out of the hostel.',
  },
  {
    title: '6. Third-Party Sharing Restrictions',
    body: 'Dhole Patil College of Engineering does not sell, lease, or trade student personal data to external commercial entities. Records may only be shared with verified parents/guardians for safety confirmation or with law enforcement authorities when legally mandated.',
  },
  {
    title: '7. Resident Rights and Inquiries',
    body: 'Residents may review their profile details, request correction of inaccurate hostel assignment data, or submit privacy inquiries directly to the Hostel Administration Office via the Contact Administration form inside the portal.',
  },
];

const TERMS_SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By registering an account and using the DPCOE Digital Hostel Gatepass System, resident students and authorized staff agree to adhere strictly to these Terms and Conditions, the DPCOE Student Code of Conduct, and hostel residential bylaws issued by the Hostel Administrative Council.',
  },
  {
    title: '2. Gatepass Application and Approval Regulations',
    body: 'All hostel departures require an authorized, electronically approved gatepass. Applications should be submitted at least 4 hours prior to planned departure to allow adequate review by the Hostel Warden. Submitting false leave reasons or forging approval records constitutes a serious disciplinary violation.',
  },
  {
    title: '3. Gate Verification and Biometric Protocol',
    body: 'Students holding an approved gatepass must present their digital QR code at Security Post 1 or Security Post 2 and complete live photo verification both when exiting and re-entering the campus. Sharing gatepass QR codes with another person is strictly prohibited.',
  },
  {
    title: '4. Campus Curfew and Overdue Return Rules',
    body: 'All hostel residents must return inside the campus premises before the 09:30 PM curfew unless explicitly granted overnight or multi-day leave. Late entries recorded after 09:30 PM are automatically flagged in the curfew audit register for warden review and guardian notification.',
  },
  {
    title: '5. Responsible Use of Emergency SOS Alert',
    body: 'The Emergency SOS feature triggers an immediate high-priority alert to both the Chief Warden and Campus Security Desk. It is reserved strictly for genuine medical, fire, injury, or personal safety emergencies. Deliberate misuse may result in formal disciplinary action.',
  },
  {
    title: '6. Account Security and Integrity',
    body: 'Residents are responsible for maintaining the confidentiality of their portal credentials and reporting suspected unauthorized access promptly. Staff accounts are monitored through attributable movement and approval timestamps.',
  },
  {
    title: '7. Governing Jurisdiction',
    body: 'These terms are governed by the institutional regulations of Dhole Patil College of Engineering, Pune and applicable laws of India. Any disputes arising from hostel portal usage fall under the jurisdiction of Pune, Maharashtra.',
  },
];

export function PolicyPage({
  view,
  onBack,
}: {
  view: Exclude<LegalView, null>;
  onBack: () => void;
}) {
  const isPrivacy = view === 'privacy';
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  return (
    <div className="min-h-screen bg-[#F9F7F2] text-[#1C2421]">
      <header className="bg-[#FAF8F5] border-b border-[#E6E2D8] sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#5C6763] hover:text-[#1A382B] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Portal
          </button>
          <span className="font-display text-xl font-bold text-[#1A382B] tracking-tight whitespace-nowrap shrink-0">
            DPCOE Pune
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="border-b border-[#E6E2D8] pb-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] font-bold text-[#9A3412]">
            Dhole Patil College of Engineering, Pune · Effective October 2026 ·{' '}
            {isPrivacy ? 'Compliance: DPDP Act 2023' : 'Hostel Administrative Council'}
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold text-[#1A382B] tracking-tight">
            {isPrivacy
              ? 'Student Privacy and Data Protection Policy'
              : 'Terms and Conditions of Campus Movement'}
          </h1>
        </div>

        <div className="mt-8 space-y-8 bg-white border border-[#E6E2D8] rounded-[3px] p-8">
          {sections.map((section) => (
            <section key={section.title} className="pb-6 border-b border-[#E6E2D8] last:border-b-0 last:pb-0">
              <h2 className="font-display text-2xl font-bold text-[#1A382B]">{section.title}</h2>
              <p className="mt-2 text-sm text-[#5C6763] leading-relaxed max-w-[72ch]">{section.body}</p>
            </section>
          ))}
        </div>

        <footer className="mt-8 font-mono text-[11px] text-[#5C6763] flex flex-wrap items-center justify-between gap-4">
          <span>Hostel Administration Office · Dhole Patil College of Engineering, Pune</span>
          <button
            type="button"
            onClick={onBack}
            className="font-bold text-[#1A382B] hover:text-[#9A3412] hover:underline"
          >
            Return to Sign In
          </button>
        </footer>
      </main>
    </div>
  );
}

export function CookieBanner({
  onAcceptAll,
  onCustomize,
}: {
  onAcceptAll: () => void;
  onCustomize: () => void;
}) {
  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 max-w-2xl mx-auto bg-white border border-[#DED8CA] rounded-[3px] shadow-xl p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="flex items-start gap-3 flex-1">
        <Cookie className="h-5 w-5 text-[#9A3412] shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-[#1C2421]">Cookie Preferences</p>
          <p className="text-xs text-[#5C6763] mt-0.5 leading-relaxed">
            Essential cookies maintain your secure portal session. You can optionally enable analytics and display preferences.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onCustomize}
          className="px-3.5 py-2 text-xs font-medium text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] transition-colors whitespace-nowrap"
        >
          Manage
        </button>
        <button
          type="button"
          onClick={onAcceptAll}
          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] transition-colors whitespace-nowrap"
        >
          Accept All
        </button>
      </div>
    </div>
  );
}

export function CookiePrefModal({
  open,
  prefs,
  onClose,
  onSave,
}: {
  open: boolean;
  prefs: CookiePreferences;
  onClose: () => void;
  onSave: (next: CookiePreferences) => void;
}) {
  const [analytics, setAnalytics] = useState(prefs.analytics);
  const [functional, setFunctional] = useState(prefs.functional);

  return (
    <Modal
      open={open}
      title="Cookie Preferences"
      subtitle="Control which optional preferences the portal saves on this browser."
      onClose={onClose}
    >
      <div className="divide-y divide-[#E6E2D8]">
        <div className="py-4 first:pt-0 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#1C2421]">Essential Cookies</p>
            <p className="text-xs text-[#5C6763] mt-0.5">
              Required for login sessions and security integrity. Cannot be disabled.
            </p>
          </div>
          <input type="checkbox" checked disabled className="h-4 w-4 accent-[#1A382B] mt-1 shrink-0" />
        </div>

        <label className="py-4 flex items-start justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-[#1C2421]">Analytics Cookies</p>
            <p className="text-xs text-[#5C6763] mt-0.5">
              Help the hostel office understand portal usage and improve reliability.
            </p>
          </div>
          <input
            type="checkbox"
            checked={analytics}
            onChange={(e) => setAnalytics(e.target.checked)}
            className="h-4 w-4 accent-[#1A382B] mt-1 shrink-0"
          />
        </label>

        <label className="py-4 flex items-start justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-[#1C2421]">Functional Cookies</p>
            <p className="text-xs text-[#5C6763] mt-0.5">
              Remember your preferred view filters and display preferences.
            </p>
          </div>
          <input
            type="checkbox"
            checked={functional}
            onChange={(e) => setFunctional(e.target.checked)}
            className="h-4 w-4 accent-[#1A382B] mt-1 shrink-0"
          />
        </label>
      </div>

      <div className="mt-5 flex items-center justify-end gap-3 pt-4 border-t border-[#E6E2D8]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-[#1C2421] bg-white border border-[#D5CEBF] rounded-[2px] hover:bg-[#FAF8F5] transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onSave({ essential: true, analytics, functional, saved: true })}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#1A382B] rounded-[2px] hover:bg-[#12271E] transition-colors"
        >
          Save Preferences
        </button>
      </div>
    </Modal>
  );
}
