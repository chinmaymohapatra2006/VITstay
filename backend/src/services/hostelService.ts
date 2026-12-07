import { canAccessHostel } from '../config/rbac.js';
import { store } from '../data/store.js';
import { toPublicUser } from '../middleware/authMiddleware.js';
import { Hostel, PublicUser, Room, StudentRecord } from '../types/index.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';

export function listHostelsForUser(user: PublicUser): Hostel[] {
  if (user.role === 'admin') {
    return store.hostels;
  }
  if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    return store.hostels.filter((h) => scope.includes(h.id));
  }
  if (user.role === 'student' && user.hostelId) {
    return store.hostels.filter((h) => h.id === user.hostelId);
  }
  return [];
}

export function getHostelByIdForUser(user: PublicUser, hostelId: string): Hostel {
  const hostel = store.hostels.find((h) => h.id === hostelId);
  if (!hostel) {
    throw new NotFoundError('Hostel not found');
  }
  if (!canAccessHostel(user, hostelId)) {
    throw new ForbiddenError('Access denied: this hostel is outside your assigned scope');
  }
  return hostel;
}

export function listRoomsForUser(user: PublicUser, hostelIdFilter?: string): Room[] {
  if (hostelIdFilter && !canAccessHostel(user, hostelIdFilter)) {
    throw new ForbiddenError('Access denied: requested hostel is outside your assigned scope');
  }

  let rooms: Room[];
  if (user.role === 'admin') {
    rooms = store.rooms;
  } else if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    rooms = store.rooms.filter((r) => scope.includes(r.hostelId));
  } else if (user.role === 'student') {
    rooms = store.rooms.filter((r) => r.id === user.roomId);
  } else {
    rooms = [];
  }

  if (hostelIdFilter) {
    return rooms.filter((r) => r.hostelId === hostelIdFilter);
  }
  return rooms;
}

export function listStudentsForUser(user: PublicUser, hostelIdFilter?: string): StudentRecord[] {
  if (hostelIdFilter && !canAccessHostel(user, hostelIdFilter)) {
    throw new ForbiddenError('Access denied: requested hostel is outside your assigned scope');
  }

  let students: StudentRecord[];
  if (user.role === 'admin') {
    students = store.students;
  } else if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    students = store.students.filter((s) => scope.includes(s.hostelId));
  } else if (user.role === 'student') {
    students = store.students.filter((s) => s.id === user.studentId);
  } else {
    students = [];
  }

  if (hostelIdFilter) {
    return students.filter((s) => s.hostelId === hostelIdFilter);
  }
  return students;
}

export function getStudentByIdForUser(user: PublicUser, studentId: string): StudentRecord {
  const student = store.students.find((s) => s.id === studentId);
  if (!student) {
    throw new NotFoundError('Student not found');
  }

  if (user.role === 'student' && user.studentId !== student.id) {
    throw new ForbiddenError('Access denied: students cannot view another student’s private record');
  }

  if (user.role === 'warden' && !(user.assignedHostelIds ?? []).includes(student.hostelId)) {
    throw new ForbiddenError('Access denied: student belongs to a hostel outside your assigned scope');
  }

  return student;
}

export function getOccupancySummaryForUser(user: PublicUser) {
  const hostels = listHostelsForUser(user);
  return hostels.map((hostel) => {
    const rooms = store.rooms.filter((r) => r.hostelId === hostel.id && r.active !== false);
    const totalCapacity = rooms.reduce((sum, r) => sum + r.capacity, 0);
    const occupiedBeds = rooms.reduce((sum, r) => sum + r.occupiedCount, 0);
    return {
      hostelId: hostel.id,
      hostelCode: hostel.code,
      hostelName: hostel.name,
      totalRooms: rooms.length,
      occupiedRooms: rooms.filter((r) => r.occupiedCount > 0).length,
      availableRooms: rooms.filter((r) => r.occupiedCount === 0 && r.status !== 'maintenance')
        .length,
      totalCapacity,
      occupiedBeds,
      occupancyRate: totalCapacity > 0 ? Math.round((occupiedBeds / totalCapacity) * 100) : 0,
    };
  });
}

export function listAllUsersForAdmin(): PublicUser[] {
  return store.users.map(toPublicUser);
}
