import { UserRole } from './auth';

export type StaffSpecialty =
  | 'Electrical'
  | 'Plumbing'
  | 'Cleaning & Hygiene'
  | 'Furniture'
  | 'Internet & Connectivity'
  | 'Security & Safety'
  | 'General Maintenance';

export interface StaffMember {
  id: string;
  staffCode: string;
  fullName: string;
  roleTitle: string;
  specialty: StaffSpecialty;
  assignedHostelIds: string[];
  phone: string;
  shift: 'Morning' | 'Evening' | 'Night';
  availability: 'available' | 'busy' | 'off_duty';
  active: boolean;
}

export type ComplaintCategory =
  | 'Electrical'
  | 'Plumbing'
  | 'Cleaning & Hygiene'
  | 'Furniture'
  | 'Internet & Connectivity'
  | 'Security & Safety'
  | 'Other';
export type ComplaintPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ComplaintStatus =
  | 'submitted'
  | 'under_review'
  | 'assigned'
  | 'acknowledged'
  | 'in_progress'
  | 'on_hold'
  | 'resolution_submitted'
  | 'resolved'
  | 'closed'
  | 'rejected';

export interface ComplaintStatusHistoryEntry {
  id?: string;
  status: ComplaintStatus;
  label: string;
  timestamp: string;
  actor: string;
  actorRole?: UserRole;
  note?: string;
}

export interface ComplaintComment {
  id: string;
  authorName: string;
  authorRole: UserRole;
  message: string;
  kind: 'student_comment' | 'official_update';
  createdAt: string;
}

export interface ComplaintInternalNote {
  id: string;
  authorName: string;
  authorRole: UserRole;
  note: string;
  createdAt: string;
}

export interface ComplaintAssignmentRecord {
  id: string;
  staffId: string;
  staffName: string;
  staffTrade: StaffSpecialty;
  assignedBy: string;
  assignedAt: string;
  action: 'assigned' | 'reassigned' | 'unassigned';
  remarks?: string;
}

export interface ComplaintResolutionDetails {
  summary: string;
  workPerformed: string;
  materialsUsed?: string;
  resolvedBy: string;
  resolvedAt: string;
}

export interface MaintenanceComplaint {
  id: string;
  ticketCode: string;
  studentId: string;
  registrationNumber: string;
  studentName: string;
  hostelId: string;
  hostelName: string;
  roomId: string;
  roomNumber: string;
  location: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  assignedStaffId?: string;
  assignedStaffName?: string;
  assignedStaffTrade?: StaffSpecialty;
  attachmentNote?: string;
  dueAt: string;
  isOverdue?: boolean;
  escalated: boolean;
  escalationReason?: string;
  escalatedBy?: string;
  escalatedAt?: string;
  rejectionReason?: string;
  reopenedCount: number;
  lastReopenReason?: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  startedAt?: string;
  startedBy?: string;
  holdReason?: string;
  holdDetails?: string;
  holdExpectedResumeDate?: string;
  holdTimestamp?: string;
  resolutionSubmittedAt?: string;
  resolutionSubmittedBy?: string;
  wardenReviewRemarks?: string;
  completedAt?: string;
  resolutionNotes?: string;
  resolutionDetails?: ComplaintResolutionDetails;
  comments: ComplaintComment[];
  internalNotes?: ComplaintInternalNote[];
  assignmentHistory: ComplaintAssignmentRecord[];
  statusHistory: ComplaintStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface StudentComplaintStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  pendingReview: number;
}

export interface WardenComplaintStats {
  total: number;
  submitted: number;
  underReview: number;
  assigned: number;
  acknowledged: number;
  unassigned: number;
  inProgress: number;
  onHold: number;
  resolutionSubmitted: number;
  resolved: number;
  overdue: number;
  urgent: number;
}

export interface AdminComplaintStats {
  total: number;
  open: number;
  submitted: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  urgent: number;
  overdue: number;
  escalated: number;
  avgResolutionHours: number;
  resolutionRate: number;
}

export interface AdminComplaintAnalytics {
  stats: AdminComplaintStats;
  byCategory: { category: string; count: number }[];
  byHostel: {
    hostelId: string;
    hostelCode: string;
    hostelName: string;
    total: number;
    open: number;
    resolved: number;
    overdue: number;
  }[];
  byStatus: { status: string; count: number }[];
  byPriority: { priority: string; count: number }[];
}

export type LeaveType = 'Home Visit' | 'Weekend Outpass' | 'Medical Leave' | 'Academic Event';
export type RequestApprovalStatus = 'pending' | 'approved' | 'rejected' | 'completed' | 'cancelled';

export interface LeaveRequest {
  id: string;
  requestCode: string;
  studentId: string;
  studentName: string;
  registrationNumber: string;
  hostelId: string;
  hostelName: string;
  roomNumber: string;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  departureTime?: string;
  returnTime?: string;
  destination: string;
  reason: string;
  status: RequestApprovalStatus;
  reviewedBy?: string;
  wardenRemarks?: string;
  createdAt: string;
}

export type VisitorStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'checked_in'
  | 'checked_out'
  | 'expired';

export interface VisitorHistoryEntry {
  id: string;
  action: string;
  timestamp: string;
  actor: string;
  actorRole: UserRole;
  note?: string;
}

export interface VisitorRequest {
  id: string;
  visitorCode: string;
  studentId: string;
  studentName: string;
  registrationNumber?: string;
  hostelId: string;
  hostelName: string;
  roomNumber: string;
  visitorName: string;
  relationship: string;
  visitorPhone: string;
  visitDate: string;
  expectedArrivalTime?: string;
  expectedDepartureTime?: string;
  timeSlot: string;
  visitorCount?: number;
  organization?: string;
  vehicleInfo?: string;
  purpose: string;
  notes?: string;
  status: VisitorStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  approvalDetails?: string;
  rejectionReason?: string;
  actualCheckInAt?: string;
  checkInActor?: string;
  actualCheckOutAt?: string;
  checkOutActor?: string;
  history?: VisitorHistoryEntry[];
  createdAt: string;
  updatedAt?: string;
}

export interface VisitorStats {
  total: number;
  pending: number;
  approved: number;
  checkedIn: number;
  checkedOut: number;
  rejected: number;
  cancelled: number;
  expectedToday: number;
}

export interface MessMeal {
  mealType: 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';
  timing: string;
  items: string[];
  dietaryTags?: string[];
  specialNote?: string;
  updatedAt?: string;
}

export interface MessMenuDay {
  day: string;
  meals: MessMeal[];
  publicationStatus?: 'published' | 'draft';
  messScope?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface MessOverview {
  messHallName: string;
  timings: { mealType: string; timing: string }[];
  todayDay: string;
  todayMenu: MessMeal[];
  weeklyMenu: MessMenuDay[];
  demoNotice?: string;
  allergenNotice?: string;
  searchMatches?: {
    day: string;
    mealType: MessMeal['mealType'];
    timing: string;
    items: string[];
    dietaryTags: string[];
    specialNote?: string;
  }[];
  dietaryTagsAvailable?: string[];
}

export interface MessFeedback {
  id: string;
  studentId: string;
  studentName: string;
  registrationNumber: string;
  hostelId: string;
  hostelName: string;
  messHallName: string;
  date: string;
  mealType: 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: string;
}

export interface MessFeedbackAnalytics {
  totalFeedback: number;
  averageRating: number;
  byMealType: { mealType: string; count: number; averageRating: number }[];
  ratingDistribution: { rating: string; stars: number; count: number }[];
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: 'General' | 'Maintenance' | 'Mess' | 'Security' | 'Events';
  priority: 'normal' | 'important' | 'urgent';
  targetHostelId: string | 'all';
  targetHostelName: string;
  authorName: string;
  authorRole: UserRole;
  publishedAt: string;
  pinned?: boolean;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'alert';
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  hostelId: string | 'system';
  hostelName: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  category: 'auth' | 'leave' | 'complaint' | 'visitor' | 'room' | 'mess' | 'announcement';
  timestamp: string;
}
