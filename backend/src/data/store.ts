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
}

export const store = new InMemoryStore();
