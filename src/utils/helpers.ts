import type { ComplaintCategory, ComplaintPriority } from '../types';

export function detectComplaintCategory(text: string): ComplaintCategory {
  const t = text.toLowerCase();
  const has = (words: string[]) => words.some((w) => t.includes(w));
  if (has(['light', 'bulb', 'fan', 'switch', 'electric', 'electricity', 'socket', 'power', 'ac', 'plug']))
    return 'Electrical';
  if (has(['water', 'tap', 'pipe', 'leak', 'toilet', 'bathroom', 'flush', 'drain', 'shower']))
    return 'Plumbing';
  if (has(['wifi', 'wi-fi', 'internet', 'network', 'router', 'connection']))
    return 'Internet / Wi-Fi';
  if (has(['dirty', 'clean', 'garbage', 'trash', 'dust', 'smell', 'waste']))
    return 'Cleaning';
  if (has(['food', 'mess', 'canteen', 'breakfast', 'lunch', 'dinner', 'meal']))
    return 'Food / Mess';
  if (has(['security', 'theft', 'stolen', 'lock', 'door', 'stranger', 'unsafe']))
    return 'Security';
  if (has(['bed', 'chair', 'table', 'desk', 'mattress', 'cupboard', 'furniture']))
    return 'Furniture';
  return 'Other';
}

export function detectComplaintPriority(text: string): ComplaintPriority {
  const t = text.toLowerCase();
  const highWords = [
    'fire',
    'smoke',
    'emergency',
    'danger',
    'dangerous',
    'shock',
    'gas leak',
    'flood',
    'theft',
    'stolen',
    'unsafe',
    'injury',
    'injured',
    'no water',
  ];
  const mediumWords = [
    'not working',
    'broken',
    'leaking',
    'slow',
    'problem',
    'issue',
    'dirty',
    'noise',
    'wifi',
    'internet',
    'fan',
    'light',
  ];
  if (highWords.some((w) => t.includes(w))) return 'High';
  if (mediumWords.some((w) => t.includes(w))) return 'Medium';
  return 'Low';
}

export function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function todayIsoDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isAfterCurfew(timestamp: string): boolean {
  // Campus curfew is 21:30 (09:30 PM)
  const timeMatch = timestamp.match(/(\d{2}):(\d{2})/);
  if (!timeMatch) return false;
  const hour = parseInt(timeMatch[1], 10);
  const minute = parseInt(timeMatch[2], 10);
  return hour > 21 || (hour === 21 && minute > 30) || hour < 5;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parts = dateStr.split(' ')[0].split('-');
  if (parts.length !== 3) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const m = parseInt(parts[1], 10) - 1;
  return `${parts[2]} ${months[m] ?? parts[1]} ${parts[0]}`;
}

export function formatDisplayTime(timeStr: string): string {
  if (!timeStr) return '—';
  const match = timeStr.match(/(\d{2}):(\d{2})/);
  if (!match) return timeStr;
  let h = parseInt(match[1], 10);
  const m = match[2];
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function generateCode(prefix: string, length = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return prefix ? `${prefix}-${out}` : out;
}

export function computePasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (!password) return { score: 0, label: '', color: 'bg-slate-200' };
  if (score <= 2) return { score: 33, label: 'Weak', color: 'bg-red-600' };
  if (score <= 3) return { score: 66, label: 'Moderate', color: 'bg-amber-600' };
  return { score: 100, label: 'Strong', color: 'bg-emerald-700' };
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number | undefined)[][]): void {
  const escape = (val: string | number | undefined) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
