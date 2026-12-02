import { ComplaintCategory, ComplaintPriority, ComplaintStatus, StaffSpecialty } from '../types/index.js';

export interface ComplaintCategoryConfig {
  id: ComplaintCategory;
  label: string;
  description: string;
  commonIssues: string[];
  recommendedTrade: StaffSpecialty;
}

export const COMPLAINT_CATEGORIES: readonly ComplaintCategoryConfig[] = [
  {
    id: 'Electrical',
    label: 'Electrical',
    description: 'Fans, lights, AC units, switches, power sockets, and wiring.',
    commonIssues: [
      'Fan not working',
      'Light not working',
      'Power socket issue',
      'Electrical wiring issue',
      'Other electrical problems',
    ],
    recommendedTrade: 'Electrical',
  },
  {
    id: 'Plumbing',
    label: 'Plumbing',
    description: 'Water leakage, taps, washbasins, drainage, flush, and water supply.',
    commonIssues: [
      'Water leakage',
      'Tap issue',
      'Bathroom drainage issue',
      'Flush issue',
      'Water supply issue',
    ],
    recommendedTrade: 'Plumbing',
  },
  {
    id: 'Cleaning & Hygiene',
    label: 'Cleaning & Hygiene',
    description: 'Room cleaning, washroom sanitation, garbage collection, and pest control.',
    commonIssues: [
      'Room cleaning',
      'Bathroom cleaning',
      'Garbage collection',
      'Pest control',
      'Common area cleaning',
    ],
    recommendedTrade: 'Cleaning & Hygiene',
  },
  {
    id: 'Furniture',
    label: 'Furniture',
    description: 'Beds, mattresses, desks, chairs, cupboards, and room fixtures.',
    commonIssues: [
      'Bed issue',
      'Mattress issue',
      'Desk/chair issue',
      'Cupboard issue',
      'Broken furniture',
    ],
    recommendedTrade: 'Furniture',
  },
  {
    id: 'Internet & Connectivity',
    label: 'Internet & Connectivity',
    description: 'Campus Wi-Fi, slow speeds, access point drops, and LAN ports.',
    commonIssues: [
      'Wi-Fi not working',
      'Slow internet',
      'Network connection issue',
    ],
    recommendedTrade: 'Internet & Connectivity',
  },
  {
    id: 'Security & Safety',
    label: 'Security & Safety',
    description: 'Door locks, window latches, corridor lighting, and safety concerns.',
    commonIssues: [
      'Door lock issue',
      'Window lock issue',
      'Safety concern',
      'Other security-related hostel issue',
    ],
    recommendedTrade: 'Security & Safety',
  },
  {
    id: 'Other',
    label: 'Other',
    description: 'General hostel issues not covered under the categories above.',
    commonIssues: [
      'General hostel issue',
      'Issue not covered by the above categories',
    ],
    recommendedTrade: 'General Maintenance',
  },
];

export const COMPLAINT_PRIORITIES: readonly ComplaintPriority[] = [
  'low',
  'medium',
  'high',
  'urgent',
];

export const COMPLAINT_STATUSES: readonly ComplaintStatus[] = [
  'submitted',
  'under_review',
  'assigned',
  'acknowledged',
  'in_progress',
  'on_hold',
  'resolution_submitted',
  'resolved',
  'closed',
  'rejected',
];

export const ACTIVE_COMPLAINT_STATUSES: readonly ComplaintStatus[] = [
  'submitted',
  'under_review',
  'assigned',
  'acknowledged',
  'in_progress',
  'on_hold',
  'resolution_submitted',
];

export const TERMINAL_COMPLAINT_STATUSES: readonly ComplaintStatus[] = [
  'resolved',
  'closed',
  'rejected',
];

// Demo SLA target resolution hours by priority (hackathon demonstration targets)
export const DEMO_SLA_HOURS: Record<ComplaintPriority, number> = {
  low: 72,
  medium: 48,
  high: 24,
  urgent: 6,
};

export const VALID_STATUS_TRANSITIONS: Record<ComplaintStatus, readonly ComplaintStatus[]> = {
  submitted: ['under_review', 'assigned', 'rejected'],
  under_review: ['assigned', 'in_progress', 'rejected'],
  assigned: ['acknowledged', 'in_progress', 'on_hold', 'rejected'],
  acknowledged: ['in_progress', 'on_hold', 'rejected'],
  in_progress: ['on_hold', 'resolution_submitted', 'resolved', 'rejected'],
  on_hold: ['in_progress', 'assigned', 'rejected'],
  resolution_submitted: ['resolved', 'closed', 'in_progress'],
  resolved: ['closed', 'in_progress'],
  closed: ['in_progress'],
  rejected: ['under_review'],
};

export function isValidCategory(value: unknown): value is ComplaintCategory {
  return (
    typeof value === 'string' &&
    COMPLAINT_CATEGORIES.some((cat) => cat.id === value)
  );
}

export function isValidPriority(value: unknown): value is ComplaintPriority {
  return (
    typeof value === 'string' &&
    (COMPLAINT_PRIORITIES as readonly string[]).includes(value)
  );
}

export function isValidStatus(value: unknown): value is ComplaintStatus {
  return (
    typeof value === 'string' &&
    (COMPLAINT_STATUSES as readonly string[]).includes(value)
  );
}

export function calculateDueAt(baseIso: string, priority: ComplaintPriority): string {
  const baseMs = new Date(baseIso).getTime();
  const hours = DEMO_SLA_HOURS[priority];
  return new Date(baseMs + hours * 60 * 60 * 1000).toISOString();
}

export function computeIsOverdue(status: ComplaintStatus, dueAt: string): boolean {
  if (TERMINAL_COMPLAINT_STATUSES.includes(status)) return false;
  return Date.now() > new Date(dueAt).getTime();
}
