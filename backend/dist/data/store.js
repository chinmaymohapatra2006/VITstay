import { SEED_ACTIVITY_LOGS, SEED_ALLOCATIONS, SEED_ANNOUNCEMENTS, SEED_COMPLAINTS, SEED_HOSTELS, SEED_LEAVES, SEED_MESS_FEEDBACK, SEED_MESS_MENU, SEED_MESS_TIMINGS, SEED_NOTIFICATIONS, SEED_ROOMS, SEED_ROOM_CHANGE_REQUESTS, SEED_STAFF, SEED_STUDENTS, SEED_USERS, SEED_VISITORS, } from './seedData.js';
function clone(value) {
    return JSON.parse(JSON.stringify(value));
}
class InMemoryStore {
    users = clone(SEED_USERS);
    hostels = clone(SEED_HOSTELS);
    rooms = clone(SEED_ROOMS).map((r) => ({ ...r, active: r.active ?? true }));
    students = clone(SEED_STUDENTS);
    allocations = clone(SEED_ALLOCATIONS);
    roomChangeRequests = clone(SEED_ROOM_CHANGE_REQUESTS);
    staff = clone(SEED_STAFF);
    complaints = clone(SEED_COMPLAINTS);
    leaveRequests = clone(SEED_LEAVES);
    visitorRequests = clone(SEED_VISITORS);
    messTimings = clone(SEED_MESS_TIMINGS);
    messMenu = clone(SEED_MESS_MENU).map((day) => ({
        ...day,
        publicationStatus: day.publicationStatus ?? 'published',
        messScope: day.messScope ?? 'All Hostels',
    }));
    messFeedback = clone(SEED_MESS_FEEDBACK);
    announcements = clone(SEED_ANNOUNCEMENTS);
    notifications = clone(SEED_NOTIFICATIONS);
    activityLogs = clone(SEED_ACTIVITY_LOGS);
    sessions = new Map();
    assistantConversations = new Map();
}
export const store = new InMemoryStore();
