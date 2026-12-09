import {
  ActivityLog,
  AllocationRecord,
  Announcement,
  AssistantConversation,
  AuthSession,
  Hostel,
  LeaveRequest,
  MaintenanceComplaint,
  MessFeedback,
  MessMenuDay,
  NotificationItem,
  Room,
  RoomChangeRequest,
  StaffMember,
  StudentRecord,
  UserRecord,
  VisitorRequest,
} from '../types/index.js';
import {
  SEED_ACTIVITY_LOGS,
  SEED_ALLOCATIONS,
  SEED_ANNOUNCEMENTS,
  SEED_COMPLAINTS,
  SEED_HOSTELS,
  SEED_LEAVES,
  SEED_MESS_FEEDBACK,
  SEED_MESS_MENU,
  SEED_MESS_TIMINGS,
  SEED_NOTIFICATIONS,
  SEED_ROOMS,
  SEED_ROOM_CHANGE_REQUESTS,
  SEED_STAFF,
  SEED_STUDENTS,
  SEED_USERS,
  SEED_VISITORS,
} from './seedData.js';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function formatLocalIsoDateOffset(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isoHoursFromNow(hoursOffset: number): string {
  return new Date(Date.now() + hoursOffset * 60 * 60 * 1000).toISOString();
}

function applyDynamicDemoDates(store: {
  complaints: MaintenanceComplaint[];
  leaveRequests: LeaveRequest[];
  visitorRequests: VisitorRequest[];
}): void {
  const complaintOffsets: Record<string, { dueHours?: number; completedDaysAgo?: number }> = {
    'cmp-1': { dueHours: -2 },
    'cmp-2': { dueHours: 30 },
    'cmp-3': { dueHours: 20 },
    'cmp-4': { completedDaysAgo: 3 },
    'cmp-5': { dueHours: -4 },
    'cmp-6': { dueHours: 48 },
    'cmp-7': { completedDaysAgo: 5 },
    'cmp-8': { dueHours: 5 },
    'cmp-9': { dueHours: 36 },
  };

  for (const complaint of store.complaints) {
    const cfg = complaintOffsets[complaint.id];
    if (!cfg) continue;
    if (cfg.dueHours !== undefined) {
      complaint.dueAt = isoHoursFromNow(cfg.dueHours);
    }
    if (cfg.completedDaysAgo !== undefined) {
      const completedIso = isoHoursFromNow(-cfg.completedDaysAgo * 24);
      complaint.completedAt = completedIso;
      if (complaint.resolutionDetails) {
        complaint.resolutionDetails.resolvedAt = completedIso;
      }
    }
  }

  const leaveDateOffsets: Record<string, { fromDays: number; toDays: number }> = {
    'lv-1': { fromDays: 4, toDays: 6 },
    'lv-2': { fromDays: 1, toDays: 3 },
    'lv-4': { fromDays: 2, toDays: 3 },
  };

  for (const leave of store.leaveRequests) {
    const cfg = leaveDateOffsets[leave.id];
    if (!cfg) continue;
    leave.fromDate = formatLocalIsoDateOffset(cfg.fromDays);
    leave.toDate = formatLocalIsoDateOffset(cfg.toDays);
  }

  const visitorDateOffsets: Record<string, number> = {
    'vis-1': 0,
    'vis-2': 1,
    'vis-3': 0,
    'vis-4': 0,
    'vis-5': 0,
  };

  for (const visitor of store.visitorRequests) {
    const offset = visitorDateOffsets[visitor.id];
    if (offset !== undefined) {
      visitor.visitDate = formatLocalIsoDateOffset(offset);
    }
  }
}

class InMemoryStore {
  public users: UserRecord[] = clone(SEED_USERS);
  public hostels: Hostel[] = clone(SEED_HOSTELS);
  public rooms: Room[] = clone(SEED_ROOMS).map((r) => ({ ...r, active: r.active ?? true }));
  public students: StudentRecord[] = clone(SEED_STUDENTS);
  public allocations: AllocationRecord[] = clone(SEED_ALLOCATIONS);
  public roomChangeRequests: RoomChangeRequest[] = clone(SEED_ROOM_CHANGE_REQUESTS);
  public staff: StaffMember[] = clone(SEED_STAFF);
  public complaints: MaintenanceComplaint[] = clone(SEED_COMPLAINTS);
  public leaveRequests: LeaveRequest[] = clone(SEED_LEAVES);
  public visitorRequests: VisitorRequest[] = clone(SEED_VISITORS);
  public messTimings: { mealType: string; timing: string }[] = clone(SEED_MESS_TIMINGS);
  public messMenu: MessMenuDay[] = clone(SEED_MESS_MENU).map((day) => ({
    ...day,
    publicationStatus: day.publicationStatus ?? 'published',
    messScope: day.messScope ?? 'All Hostels',
  }));
  public messFeedback: MessFeedback[] = clone(SEED_MESS_FEEDBACK);
  public announcements: Announcement[] = clone(SEED_ANNOUNCEMENTS);
  public notifications: NotificationItem[] = clone(SEED_NOTIFICATIONS);
  public activityLogs: ActivityLog[] = clone(SEED_ACTIVITY_LOGS);
  public sessions: Map<string, AuthSession> = new Map();
  public assistantConversations: Map<string, AssistantConversation> = new Map();

  constructor() {
    applyDynamicDemoDates(this);
  }
}

export const store = new InMemoryStore();
