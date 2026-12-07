import { ACTIVE_COMPLAINT_STATUSES } from '../config/complaints.js';
import {
  Announcement,
  LeaveRequest,
  MaintenanceComplaint,
  MessMeal,
  MessMenuDay,
  NotificationItem,
  PublicStudentComplaint,
  PublicUser,
  RoommatePreview,
  StudentProfileData,
  StudentRoomData,
  VisitorRequest,
} from '../types/index.js';
import { getLocalTodayIsoDate } from '../utils/validation.js';
import { createComplaint } from './complaintService.js';
import { getMessMenuOverview, submitMessFeedback } from './messService.js';
import {
  createRoomChangeRequest,
  listDetailedRoomsForUser,
  listRoomChangeRequestsForUser,
} from './roomManagementService.js';
import {
  getComplaintByIdForUser,
  getMessOverview,
  listAnnouncementsForUser,
  listComplaintsForUser,
  listLeaveRequestsForUser,
  listNotificationsForUser,
  listVisitorsForUser,
} from './serviceDataService.js';
import { getStudentProfile, getStudentRoom } from './studentService.js';
import { createVisitorRequestForStudent } from './visitorService.js';

export function getMyStudentProfile(user: PublicUser): StudentProfileData {
  return getStudentProfile(user);
}

export function getMyRoomDetails(user: PublicUser): StudentRoomData {
  return getStudentRoom(user);
}

export function getMyRoommates(user: PublicUser): {
  roomNumber: string;
  hostelName: string;
  roommates: RoommatePreview[];
} {
  const roomData = getStudentRoom(user);
  return {
    roomNumber: roomData.room.roomNumber,
    hostelName: roomData.hostel.name,
    roommates: roomData.roommates,
  };
}

export function getTodayMessMenu(user: PublicUser): {
  messHallName: string;
  day: string;
  meals: MessMeal[];
} {
  const overview = getMessOverview(user);
  return {
    messHallName: overview.messHallName,
    day: overview.todayDay,
    meals: overview.todayMenu,
  };
}

export function getLocalFutureIsoDate(daysAhead = 1): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export { getLocalTodayIsoDate };

export function getMessMenuForDay(
  user: PublicUser,
  dayName: string
): {
  messHallName: string;
  day: string;
  meals: MessMeal[];
  isToday: boolean;
  requestedUnavailable?: boolean;
} {
  const overview = getMessOverview(user);
  const found = overview.weeklyMenu.find(
    (d) => d.day.toLowerCase() === dayName.trim().toLowerCase()
  );
  if (!found) {
    return {
      messHallName: overview.messHallName,
      day: dayName.trim() || overview.todayDay,
      meals: [],
      isToday: dayName.trim().toLowerCase() === overview.todayDay.toLowerCase(),
      requestedUnavailable: true,
    };
  }
  return {
    messHallName: overview.messHallName,
    day: found.day,
    meals: found.meals,
    isToday: found.day === overview.todayDay,
    requestedUnavailable: false,
  };
}

export function getWeeklyMessMenu(user: PublicUser): {
  messHallName: string;
  todayDay: string;
  weeklyMenu: MessMenuDay[];
} {
  const overview = getMessOverview(user);
  return {
    messHallName: overview.messHallName,
    todayDay: overview.todayDay,
    weeklyMenu: overview.weeklyMenu,
  };
}

export function getMealTimings(user: PublicUser): {
  messHallName: string;
  timings: { mealType: string; timing: string }[];
} {
  const overview = getMessOverview(user);
  return {
    messHallName: overview.messHallName,
    timings: overview.timings,
  };
}

export function getMyComplaints(user: PublicUser): PublicStudentComplaint[] {
  return listComplaintsForUser(user) as PublicStudentComplaint[];
}

export function getPendingComplaints(user: PublicUser): PublicStudentComplaint[] {
  return (listComplaintsForUser(user) as PublicStudentComplaint[]).filter((c) =>
    ACTIVE_COMPLAINT_STATUSES.includes(c.status)
  );
}

export function getComplaintByCodeOrId(
  user: PublicUser,
  codeOrId: string
): PublicStudentComplaint | null {
  const normalized = codeOrId.trim().toLowerCase();
  const mine = listComplaintsForUser(user);
  const match = mine.find(
    (c) => c.id.toLowerCase() === normalized || c.ticketCode.toLowerCase() === normalized
  );
  if (!match) return null;
  return getComplaintByIdForUser(user, match.id) as PublicStudentComplaint;
}

export function submitComplaintFromAssistant(
  user: PublicUser,
  payload: Record<string, unknown>
): PublicStudentComplaint {
  return createComplaint(user, payload);
}

export function getMyRoomChangeRequestsTool(user: PublicUser) {
  return listRoomChangeRequestsForUser(user);
}

export function getAvailableRoomsForStudentTool(user: PublicUser) {
  return listDetailedRoomsForUser(user, { availableOnly: true });
}

export function submitRoomChangeFromAssistant(
  user: PublicUser,
  payload: Record<string, unknown>
) {
  return createRoomChangeRequest(user, {
    preferredHostelId:
      typeof payload.preferredHostelId === 'string' ? payload.preferredHostelId : undefined,
    preferredRoomId:
      typeof payload.preferredRoomId === 'string' ? payload.preferredRoomId : undefined,
    preferredRoomType:
      typeof payload.preferredRoomType === 'string'
        ? (payload.preferredRoomType as 'Single AC' | 'Twin AC' | 'Twin Non-AC' | 'Triple Non-AC')
        : undefined,
    reason: String(payload.reason ?? ''),
  });
}

export function submitVisitorFromAssistant(user: PublicUser, payload: Record<string, unknown>) {
  return createVisitorRequestForStudent(user, {
    visitorName: String(payload.visitorName ?? ''),
    relationship: String(payload.relationship ?? ''),
    visitorPhone: String(payload.visitorPhone ?? ''),
    visitDate: String(payload.visitDate ?? ''),
    expectedArrivalTime:
      typeof payload.expectedArrivalTime === 'string' ? payload.expectedArrivalTime : undefined,
    expectedDepartureTime:
      typeof payload.expectedDepartureTime === 'string' ? payload.expectedDepartureTime : undefined,
    purpose: String(payload.purpose ?? ''),
  });
}

export function searchMessItemsTool(user: PublicUser, q: string, dietaryTag?: string) {
  return getMessMenuOverview(user, { q, dietaryTag });
}

export function submitMessFeedbackFromAssistant(
  user: PublicUser,
  payload: Record<string, unknown>
) {
  return submitMessFeedback(user, {
    date: typeof payload.date === 'string' ? payload.date : undefined,
    mealType: String(payload.mealType ?? 'Lunch') as 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner',
    rating: Number(payload.rating ?? 4),
    comment: String(payload.comment ?? ''),
  });
}

export function getMyLeaveRequests(user: PublicUser): LeaveRequest[] {
  return listLeaveRequestsForUser(user);
}

export function getMyVisitorRequests(user: PublicUser): VisitorRequest[] {
  return listVisitorsForUser(user);
}

export function getHostelAnnouncements(
  user: PublicUser,
  category?: string
): Announcement[] {
  return listAnnouncementsForUser(user, { category });
}

export function getImportantAnnouncements(user: PublicUser): Announcement[] {
  return listAnnouncementsForUser(user, { priority: 'urgent_important' });
}

export function searchAnnouncementsTool(user: PublicUser, q: string): Announcement[] {
  return listAnnouncementsForUser(user, { q });
}

export function getMyNotificationsTool(user: PublicUser): NotificationItem[] {
  return listNotificationsForUser(user);
}

export function getAvailableHostelServices() {
  return [
    {
      name: 'Room & Allocation / Room-Change Requests',
      description: 'Inspect room facilities, roommates, browse available rooms, and submit a room-change request.',
      status: 'Available Now',
      route: '/student/room',
    },
    {
      name: 'Profile & Emergency Contacts',
      description: 'View academic residency records and update phone & emergency guardian details.',
      status: 'Available Now',
      route: '/student/profile',
    },
    {
      name: 'Mess Menu, Timings & Dining Feedback',
      description: 'Search weekly meals, filter by dietary tags, check timings, and submit meal ratings.',
      status: 'Available Now',
      route: '/student/mess-menu',
    },
    {
      name: 'Visitor Registration & Gate Passes',
      description: 'Register family or academic visitors, track gate pass approvals, and monitor check-in/out.',
      status: 'Available Now',
      route: '/student/visitors',
    },
    {
      name: 'Announcements & Notices',
      description: 'Search and filter block-specific and campus-wide hostel notices.',
      status: 'Available Now',
      route: '/student/announcements',
    },
    {
      name: 'Complaints & Maintenance Management',
      description: 'Submit new maintenance tickets, track status timelines, add comments, or reopen resolved issues.',
      status: 'Available Now',
      route: '/student/complaints',
    },
    {
      name: 'Leave / Outpass & Approvals',
      description: 'Apply for weekend outpasses, home visits, or academic leaves and track approval status.',
      status: 'Available Now',
      route: '/student/leave-outpass',
    },
  ];
}

export function getHostelGuidance(topic: 'rules' | 'maintenance' | 'leave' | 'visitor'): {
  title: string;
  summary: string;
  points: string[];
} {
  switch (topic) {
    case 'rules':
      return {
        title: 'VITStay Campus Hostel Guidelines (Demo Policy)',
        summary: 'Standard residential guidelines followed across VITStay hostel blocks:',
        points: [
          'Residents must carry their digital/physical Student ID when entering or exiting hostel gates.',
          'Overnight absences require an approved Leave / Outpass before departure.',
          'All parents and guests must have an approved Visitor Pass and verify photo ID at block reception.',
          'Quiet study hours are observed after 10:30 PM; maintenance emergencies can be flagged immediately.',
          'Note: Official campus rule updates are published under Announcements by your Block Warden.',
        ],
      };
    case 'maintenance':
      return {
        title: 'How to Report Maintenance Issues',
        summary: 'You can submit a complaint directly on Complaints & Maintenance or right here in chat:',
        points: [
          'Describe the issue in chat (e.g., "My bathroom tap is leaking") and confirm the preview to submit.',
          'Or open Complaints & Maintenance and click "New Complaint" to choose a category, priority, and location.',
          'Demo SLA target guidelines: Urgent (6h), High (24h), Medium (48h), Low (72h) — these are demo targets, not official policy.',
          'For urgent safety or electrical hazards, inform your Block Warden reception desk immediately.',
        ],
      };
    case 'leave':
      return {
        title: 'How to Apply for Leave / Outpass',
        summary: 'You can submit an outpass request directly on the Leave / Outpass page:',
        points: [
          'Choose Leave Type (Weekend Outpass, Home Visit, Medical Leave, or Academic Event).',
          'Provide departure date/time, return date/time, destination, and reason.',
          'Your Block Warden reviews the request and notifies you with approval or remarks.',
        ],
      };
    case 'visitor':
      return {
        title: 'Visitor Registration & Gate Pass Process',
        summary: 'You can register a visitor right here in chat or on the Visitors page:',
        points: [
          'Provide visitor full name, relationship, phone number, visit date, time window, and purpose.',
          `Example in chat: "Register visitor Anita Sharma (Mother, +91 9811122334) on ${getLocalFutureIsoDate(1)} from 10:00 to 13:00 for family visit".`,
          'Your hostel warden reviews requests, and reception verifies photo ID upon check-in & check-out.',
        ],
      };
  }
}
