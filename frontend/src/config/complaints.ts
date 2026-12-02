import { ComplaintCategory, ComplaintPriority, ComplaintStatus } from '../types/services';

export interface CategoryMeta {
  id: ComplaintCategory;
  label: string;
  description: string;
  commonIssues: string[];
}

export const COMPLAINT_CATEGORIES: readonly CategoryMeta[] = [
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
  },
  {
    id: 'Internet & Connectivity',
    label: 'Internet & Connectivity',
    description: 'Campus Wi-Fi, slow internet, access points, and LAN ports.',
    commonIssues: ['Wi-Fi not working', 'Slow internet', 'Network connection issue'],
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
  },
  {
    id: 'Other',
    label: 'Other',
    description: 'General hostel issues not covered above.',
    commonIssues: ['General hostel issue', 'Issue not covered by the above categories'],
  },
];

export const COMPLAINT_PRIORITIES: readonly { value: ComplaintPriority; label: string; slaLabel: string }[] = [
  { value: 'low', label: 'Low', slaLabel: '72h demo SLA' },
  { value: 'medium', label: 'Medium', slaLabel: '48h demo SLA' },
  { value: 'high', label: 'High', slaLabel: '24h demo SLA' },
  { value: 'urgent', label: 'Urgent', slaLabel: '6h demo SLA' },
];

export const COMPLAINT_STATUSES: readonly { value: ComplaintStatus; label: string }[] = [
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'acknowledged', label: 'Acknowledged' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'resolution_submitted', label: 'Resolution Submitted' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
  { value: 'rejected', label: 'Rejected' },
];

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
