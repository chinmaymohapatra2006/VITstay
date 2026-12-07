import crypto from 'node:crypto';
import { canAccessHostel } from '../config/rbac.js';
import { store } from '../data/store.js';
import {
  AllocationRecord,
  Hostel,
  HostelBuilding,
  PublicUser,
  Room,
  RoomChangeRequest,
  RoomType,
  StudentRecord,
} from '../types/index.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../utils/errors.js';
import {
  getStudentUserId,
  notifyAdmins,
  notifyHostelWardens,
  pushNotificationOnce,
  recordActivityLog,
} from '../utils/notifications.js';
import {
  ensurePlainObject,
  optionalTrimmedString,
  requireEnumValue,
  requireFiniteInteger,
  requireNonEmptyString,
} from '../utils/validation.js';

const BED_LABELS = ['Bed A', 'Bed B', 'Bed C', 'Bed D', 'Bed E', 'Bed F'];
const ROOM_TYPES: RoomType[] = ['Single AC', 'Twin AC', 'Twin Non-AC', 'Triple Non-AC'];

export interface EnrichedRoom extends Room {
  hostelName: string;
  hostelCode: string;
  buildingName: string;
  availableBeds: number;
  occupants: {
    studentId: string;
    fullName: string;
    registrationNumber: string;
    bedNumber: string;
    program: string;
    yearOfStudy: number;
  }[];
}

export function syncRoomMetrics(room: Room): void {
  const uniqueIds = Array.from(new Set(room.occupantStudentIds));
  room.occupantStudentIds = uniqueIds;
  room.occupiedCount = uniqueIds.length;

  if (room.active === false) {
    room.status = 'inactive';
    return;
  }
  if (room.status === 'maintenance' && room.occupiedCount === 0) {
    return;
  }
  if (room.occupiedCount >= room.capacity) {
    room.status = 'occupied';
  } else if (room.occupiedCount > 0) {
    room.status = 'partial';
  } else {
    room.status = 'available';
  }
}

export function syncHostelMetrics(hostelId: string): void {
  const hostel = store.hostels.find((h) => h.id === hostelId);
  if (!hostel) return;
  const activeRooms = store.rooms.filter((r) => r.hostelId === hostelId && r.active !== false);
  hostel.totalRooms = activeRooms.length;
  hostel.totalCapacity = activeRooms.reduce((sum, r) => sum + r.capacity, 0);
}

export function enrichRoom(room: Room): EnrichedRoom {
  syncRoomMetrics(room);
  const hostel = store.hostels.find((h) => h.id === room.hostelId);
  const building = hostel?.buildings.find((b) => b.id === room.buildingId);
  const occupants = room.occupantStudentIds
    .map((id) => store.students.find((s) => s.id === id))
    .filter((s): s is StudentRecord => Boolean(s))
    .map((s) => ({
      studentId: s.id,
      fullName: s.fullName,
      registrationNumber: s.registrationNumber,
      bedNumber: s.bedNumber,
      program: s.program,
      yearOfStudy: s.yearOfStudy,
    }));

  const availableBeds =
    room.active === false || room.status === 'maintenance'
      ? 0
      : Math.max(0, room.capacity - room.occupiedCount);

  return {
    ...room,
    hostelName: hostel?.name ?? 'Unknown Hostel',
    hostelCode: hostel?.code ?? 'N/A',
    buildingName: building?.name ?? 'Main Wing',
    availableBeds,
    occupants,
  };
}

function chooseBedNumber(room: Room, requestedBed?: string): string {
  const takenBeds = new Set(
    store.students
      .filter((s) => s.roomId === room.id && room.occupantStudentIds.includes(s.id))
      .map((s) => s.bedNumber.trim())
  );

  const allowedBeds = Array.from({ length: room.capacity }, (_, i) => BED_LABELS[i] ?? `Bed ${i + 1}`);

  if (requestedBed && requestedBed.trim().length > 0) {
    const trimmed = requestedBed.trim();
    if (!allowedBeds.includes(trimmed)) {
      throw new ValidationError(
        `Invalid bed "${trimmed}" for Room ${room.roomNumber}. Valid options: ${allowedBeds.join(', ')}`
      );
    }
    if (takenBeds.has(trimmed)) {
      throw new ConflictError(`${trimmed} is already occupied in room ${room.roomNumber}`);
    }
    return trimmed;
  }

  for (const label of allowedBeds) {
    if (!takenBeds.has(label)) {
      return label;
    }
  }
  return `Bed ${room.occupiedCount + 1}`;
}

export function executeStudentAllocationTransfer(params: {
  studentId: string;
  targetRoomId: string;
  bedNumber?: string;
  actor: PublicUser;
  action?: AllocationRecord['action'];
  remarks?: string;
}): AllocationRecord {
  const { actor, remarks } = params;
  const studentId = requireNonEmptyString(params.studentId, 'Student ID');
  const targetRoomId = requireNonEmptyString(params.targetRoomId, 'Target room ID');
  const bedNumber = optionalTrimmedString(params.bedNumber, 'Bed number');

  const student = store.students.find((s) => s.id === studentId);
  if (!student) {
    throw new NotFoundError('Student record not found');
  }

  const targetRoom = store.rooms.find((r) => r.id === targetRoomId);
  if (!targetRoom) {
    throw new NotFoundError('Destination room not found');
  }

  const targetHostel = store.hostels.find((h) => h.id === targetRoom.hostelId);
  if (!targetHostel) {
    throw new NotFoundError('Destination hostel not found');
  }

  const previousRoom = student.roomId
    ? store.rooms.find((r) => r.id === student.roomId)
    : undefined;
  const previousHostel = student.hostelId
    ? store.hostels.find((h) => h.id === student.hostelId)
    : undefined;

  if (previousHostel && previousHostel.category !== targetHostel.category) {
    throw new ValidationError(
      `Cannot allocate student from ${previousHostel.category}'s hostel to ${targetHostel.category}'s hostel`
    );
  }

  if (targetRoom.active === false || targetRoom.status === 'inactive') {
    throw new ValidationError(`Room ${targetRoom.roomNumber} is currently inactive`);
  }
  if (targetRoom.status === 'maintenance') {
    throw new ValidationError(`Room ${targetRoom.roomNumber} is currently under maintenance`);
  }

  syncRoomMetrics(targetRoom);

  const isSameRoom = student.roomId === targetRoom.id;
  if (isSameRoom && (!bedNumber || bedNumber === student.bedNumber)) {
    throw new ValidationError(
      `${student.fullName} is already allocated to room ${targetRoom.roomNumber} (${student.bedNumber})`
    );
  }

  if (!isSameRoom && targetRoom.occupiedCount >= targetRoom.capacity) {
    throw new ConflictError(
      `Destination room ${targetRoom.roomNumber} is already at full capacity (${targetRoom.occupiedCount}/${targetRoom.capacity})`
    );
  }

  if (previousRoom && !isSameRoom) {
    previousRoom.occupantStudentIds = previousRoom.occupantStudentIds.filter(
      (id) => id !== student.id
    );
    syncRoomMetrics(previousRoom);
  }

  const assignedBed = isSameRoom
    ? chooseBedNumber(
        {
          ...targetRoom,
          occupantStudentIds: targetRoom.occupantStudentIds.filter((id) => id !== student.id),
        },
        bedNumber
      )
    : chooseBedNumber(targetRoom, bedNumber);

  if (!targetRoom.occupantStudentIds.includes(student.id)) {
    targetRoom.occupantStudentIds.push(student.id);
  }
  syncRoomMetrics(targetRoom);

  student.hostelId = targetHostel.id;
  student.roomId = targetRoom.id;
  student.bedNumber = assignedBed;

  const userRecord = store.users.find((u) => u.id === student.userId || u.studentId === student.id);
  if (userRecord) {
    userRecord.hostelId = targetHostel.id;
    userRecord.roomId = targetRoom.id;
  }

  if (previousHostel && previousHostel.id !== targetHostel.id) {
    syncHostelMetrics(previousHostel.id);
  }
  syncHostelMetrics(targetHostel.id);

  const resolvedAction: AllocationRecord['action'] =
    params.action ?? (previousRoom ? 'reassigned' : 'allocated');

  const record: AllocationRecord = {
    id: `alloc-${crypto.randomUUID().slice(0, 8)}`,
    studentId: student.id,
    studentName: student.fullName,
    registrationNumber: student.registrationNumber,
    hostelId: targetHostel.id,
    hostelName: targetHostel.name,
    roomId: targetRoom.id,
    roomNumber: targetRoom.roomNumber,
    bedNumber: assignedBed,
    fromHostelId: previousHostel?.id,
    fromHostelName: previousHostel?.name,
    fromRoomId: previousRoom?.id,
    fromRoomNumber: previousRoom?.roomNumber,
    action: resolvedAction,
    actorName: actor.fullName,
    actorRole: actor.role,
    remarks: remarks?.trim() || undefined,
    allocatedAt: new Date().toISOString(),
  };

  store.allocations.unshift(record);

  pushNotificationOnce(
    student.userId,
    previousRoom ? 'Room Allocation Updated' : 'Room Allocated',
    `You have been assigned to ${targetHostel.name}, Room ${targetRoom.roomNumber} (${assignedBed}).`,
    'success',
    '/student/room'
  );

  recordActivityLog(
    targetHostel.id,
    targetHostel.name,
    actor.fullName,
    actor.role,
    previousRoom
      ? `Transferred ${student.fullName} (${student.registrationNumber}) from ${previousRoom.roomNumber} to ${targetRoom.roomNumber} (${assignedBed})`
      : `Allocated ${student.fullName} (${student.registrationNumber}) to ${targetRoom.roomNumber} (${assignedBed})`,
    'room'
  );

  return record;
}

export function releaseStudentAllocation(
  actor: PublicUser,
  studentId: string,
  remarks?: string
): AllocationRecord {
  if (actor.role !== 'admin') {
    throw new ForbiddenError('Only hostel administrators can release student allocations');
  }
  const student = store.students.find((s) => s.id === studentId);
  if (!student) {
    throw new NotFoundError('Student record not found');
  }
  if (!student.roomId) {
    throw new ValidationError(`${student.fullName} does not currently have an active room allocation`);
  }

  const prevRoom = store.rooms.find((r) => r.id === student.roomId);
  const prevHostel = store.hostels.find((h) => h.id === student.hostelId);
  const prevBed = student.bedNumber;

  if (prevRoom) {
    prevRoom.occupantStudentIds = prevRoom.occupantStudentIds.filter((id) => id !== student.id);
    syncRoomMetrics(prevRoom);
  }

  student.hostelId = '';
  student.roomId = '';
  student.bedNumber = '';

  const userRecord = store.users.find((u) => u.id === student.userId || u.studentId === student.id);
  if (userRecord) {
    userRecord.hostelId = undefined;
    userRecord.roomId = undefined;
  }

  const record: AllocationRecord = {
    id: `alloc-${crypto.randomUUID().slice(0, 8)}`,
    studentId: student.id,
    studentName: student.fullName,
    registrationNumber: student.registrationNumber,
    hostelId: prevHostel?.id ?? '',
    hostelName: prevHostel?.name ?? 'Unassigned',
    roomId: prevRoom?.id ?? '',
    roomNumber: prevRoom?.roomNumber ?? 'Unassigned',
    bedNumber: prevBed,
    fromHostelId: prevHostel?.id,
    fromHostelName: prevHostel?.name,
    fromRoomId: prevRoom?.id,
    fromRoomNumber: prevRoom?.roomNumber,
    action: 'released',
    actorName: actor.fullName,
    actorRole: actor.role,
    remarks: remarks?.trim() || 'Room allocation released by admin',
    allocatedAt: new Date().toISOString(),
  };

  store.allocations.unshift(record);

  pushNotificationOnce(
    student.userId,
    'Room Allocation Released',
    `Your allocation for Room ${prevRoom?.roomNumber ?? ''} has been released by administration.`,
    'warning',
    '/student/room'
  );

  recordActivityLog(
    prevHostel?.id ?? 'system',
    prevHostel?.name ?? 'Campus Wide',
    actor.fullName,
    actor.role,
    `Released ${student.fullName} from Room ${prevRoom?.roomNumber ?? 'N/A'}`,
    'room'
  );

  return record;
}

export function listDetailedRoomsForUser(
  user: PublicUser,
  filters?: {
    hostelId?: string;
    buildingId?: string;
    status?: string;
    type?: string;
    floor?: number;
    availableOnly?: boolean;
    q?: string;
  }
): EnrichedRoom[] {
  if (filters?.hostelId && filters.hostelId !== 'all') {
    const canQueryCompatibleStudentRooms =
      user.role === 'student' &&
      Boolean(filters.availableOnly) &&
      (() => {
        const ownHostel = store.hostels.find((h) => h.id === user.hostelId);
        const requestedHostel = store.hostels.find((h) => h.id === filters.hostelId);
        return Boolean(ownHostel && requestedHostel && ownHostel.category === requestedHostel.category);
      })();

    if (!canQueryCompatibleStudentRooms && !canAccessHostel(user, filters.hostelId)) {
      throw new ForbiddenError('Access denied: requested hostel is outside your assigned scope');
    }
  }

  let rooms: Room[];
  if (user.role === 'admin') {
    rooms = store.rooms;
  } else if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    rooms = store.rooms.filter((r) => scope.includes(r.hostelId));
  } else if (user.role === 'student') {
    // Student can see own room, plus available rooms in compatible hostel category if querying availableOnly
    if (filters?.availableOnly) {
      const ownHostel = store.hostels.find((h) => h.id === user.hostelId);
      const compatibleHostelIds = ownHostel
        ? store.hostels.filter((h) => h.category === ownHostel.category).map((h) => h.id)
        : [];
      rooms = store.rooms.filter(
        (r) =>
          compatibleHostelIds.includes(r.hostelId) &&
          r.id !== user.roomId &&
          r.active !== false &&
          r.status !== 'maintenance' &&
          r.occupiedCount < r.capacity
      );
    } else {
      rooms = store.rooms.filter((r) => r.id === user.roomId);
    }
  } else {
    rooms = [];
  }

  let enriched = rooms.map(enrichRoom);

  if (filters?.hostelId && filters.hostelId !== 'all') {
    enriched = enriched.filter((r) => r.hostelId === filters.hostelId);
  }
  if (filters?.buildingId && filters.buildingId !== 'all') {
    enriched = enriched.filter((r) => r.buildingId === filters.buildingId);
  }
  if (filters?.status && filters.status !== 'all') {
    enriched = enriched.filter((r) => r.status === filters.status);
  }
  if (filters?.type && filters.type !== 'all') {
    enriched = enriched.filter((r) => r.type === filters.type);
  }
  if (typeof filters?.floor === 'number' && !Number.isNaN(filters.floor)) {
    enriched = enriched.filter((r) => r.floor === filters.floor);
  }
  if (filters?.availableOnly) {
    enriched = enriched.filter((r) => r.availableBeds > 0 && r.active !== false && r.status !== 'maintenance');
  }
  if (filters?.q && filters.q.trim()) {
    const term = filters.q.trim().toLowerCase();
    enriched = enriched.filter(
      (r) =>
        r.roomNumber.toLowerCase().includes(term) ||
        r.hostelName.toLowerCase().includes(term) ||
        r.buildingName.toLowerCase().includes(term) ||
        r.type.toLowerCase().includes(term) ||
        r.occupants.some(
          (o) =>
            o.fullName.toLowerCase().includes(term) ||
            o.registrationNumber.toLowerCase().includes(term)
        )
    );
  }

  return enriched;
}

export function getRoomOccupancyAnalytics(user: PublicUser, hostelIdFilter?: string) {
  if (hostelIdFilter && hostelIdFilter !== 'all' && !canAccessHostel(user, hostelIdFilter)) {
    throw new ForbiddenError('Access denied: requested hostel is outside your assigned scope');
  }

  let hostels =
    user.role === 'admin'
      ? store.hostels
      : user.role === 'warden'
        ? store.hostels.filter((h) => (user.assignedHostelIds ?? []).includes(h.id))
        : [];

  if (hostelIdFilter && hostelIdFilter !== 'all') {
    hostels = hostels.filter((h) => h.id === hostelIdFilter);
  }

  const hostelBreakdown = hostels.map((h) => {
    const rooms = store.rooms.filter((r) => r.hostelId === h.id && r.active !== false);
    rooms.forEach(syncRoomMetrics);
    const totalCapacity = rooms.reduce((sum, r) => sum + r.capacity, 0);
    const occupiedBeds = rooms.reduce((sum, r) => sum + r.occupiedCount, 0);
    const availableBeds = rooms
      .filter((r) => r.status !== 'maintenance')
      .reduce((sum, r) => sum + Math.max(0, r.capacity - r.occupiedCount), 0);
    const occupiedRooms = rooms.filter((r) => r.status === 'occupied').length;
    const partialRooms = rooms.filter((r) => r.status === 'partial').length;
    const availableRooms = rooms.filter((r) => r.status === 'available').length;
    const maintenanceRooms = rooms.filter((r) => r.status === 'maintenance').length;
    const occupancyRate = totalCapacity > 0 ? Math.round((occupiedBeds / totalCapacity) * 100) : 0;

    return {
      hostelId: h.id,
      hostelCode: h.code,
      hostelName: h.name,
      category: h.category,
      status: h.status,
      totalRooms: rooms.length,
      totalCapacity,
      occupiedBeds,
      availableBeds,
      occupiedRooms,
      partialRooms,
      availableRooms,
      maintenanceRooms,
      occupancyRate,
    };
  });

  const scopedRooms = store.rooms.filter((r) => hostels.some((h) => h.id === r.hostelId));
  scopedRooms.forEach(syncRoomMetrics);

  const byRoomType = ROOM_TYPES.map((type) => {
    const matching = scopedRooms.filter((r) => r.type === type && r.active !== false);
    const totalCapacity = matching.reduce((s, r) => s + r.capacity, 0);
    const occupiedBeds = matching.reduce((s, r) => s + r.occupiedCount, 0);
    return {
      type,
      rooms: matching.length,
      totalCapacity,
      occupiedBeds,
      availableBeds: Math.max(0, totalCapacity - occupiedBeds),
    };
  });

  const totalCapacity = hostelBreakdown.reduce((s, h) => s + h.totalCapacity, 0);
  const occupiedBeds = hostelBreakdown.reduce((s, h) => s + h.occupiedBeds, 0);
  const availableBeds = hostelBreakdown.reduce((s, h) => s + h.availableBeds, 0);
  const pendingRoomChanges = store.roomChangeRequests.filter(
    (rc) =>
      (rc.status === 'pending' || rc.status === 'under_review') &&
      hostels.some((h) => h.id === rc.currentHostelId)
  ).length;

  return {
    summary: {
      totalHostels: hostelBreakdown.length,
      totalRooms: hostelBreakdown.reduce((s, h) => s + h.totalRooms, 0),
      totalCapacity,
      occupiedBeds,
      availableBeds,
      occupancyRate: totalCapacity > 0 ? Math.round((occupiedBeds / totalCapacity) * 100) : 0,
      maintenanceRooms: hostelBreakdown.reduce((s, h) => s + h.maintenanceRooms, 0),
      pendingRoomChanges,
    },
    hostelBreakdown,
    byRoomType,
  };
}

export function setRoomMaintenanceState(
  user: PublicUser,
  roomId: string,
  maintenance: boolean,
  note?: string
): EnrichedRoom {
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room) throw new NotFoundError('Room not found');
  if (user.role === 'warden' && !(user.assignedHostelIds ?? []).includes(room.hostelId)) {
    throw new ForbiddenError('Access denied: room is outside your assigned hostel scope');
  }
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Insufficient permissions to update room maintenance state');
  }
  if (room.active === false) {
    throw new ValidationError('Inactive rooms must be reactivated before changing maintenance status');
  }
  syncRoomMetrics(room);
  if (maintenance && room.occupiedCount > 0) {
    throw new ConflictError(
      `Cannot place Room ${room.roomNumber} under maintenance while ${room.occupiedCount} student(s) are allocated to it`
    );
  }

  room.status = maintenance ? 'maintenance' : 'available';
  syncRoomMetrics(room);
  syncHostelMetrics(room.hostelId);

  const hostel = store.hostels.find((h) => h.id === room.hostelId);
  recordActivityLog(
    room.hostelId,
    hostel?.name ?? 'Hostel',
    user.fullName,
    user.role,
    maintenance
      ? `Placed Room ${room.roomNumber} under maintenance${note ? `: ${note}` : ''}`
      : `Marked Room ${room.roomNumber} ready for allocation`,
    'room'
  );

  return enrichRoom(room);
}

// ---------- Student & Warden Room-Change Requests ----------

export function listRoomChangeRequestsForUser(
  user: PublicUser,
  filters?: { status?: string; hostelId?: string; q?: string }
): RoomChangeRequest[] {
  let items: RoomChangeRequest[];
  if (user.role === 'admin') {
    items = [...store.roomChangeRequests];
  } else if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    items = store.roomChangeRequests.filter(
      (r) =>
        scope.includes(r.currentHostelId) ||
        (r.preferredHostelId ? scope.includes(r.preferredHostelId) : false)
    );
  } else if (user.role === 'student') {
    items = store.roomChangeRequests.filter((r) => r.studentId === user.studentId);
  } else {
    items = [];
  }

  if (filters?.hostelId && filters.hostelId !== 'all') {
    if (!canAccessHostel(user, filters.hostelId)) {
      throw new ForbiddenError('Access denied: requested hostel is outside your scope');
    }
    items = items.filter((r) => r.currentHostelId === filters.hostelId);
  }

  if (filters?.status && filters.status !== 'all') {
    items = items.filter((r) => r.status === filters.status);
  }

  if (filters?.q && filters.q.trim()) {
    const term = filters.q.trim().toLowerCase();
    items = items.filter(
      (r) =>
        r.requestCode.toLowerCase().includes(term) ||
        r.studentName.toLowerCase().includes(term) ||
        r.registrationNumber.toLowerCase().includes(term) ||
        r.currentRoomNumber.toLowerCase().includes(term) ||
        (r.preferredRoomNumber ?? '').toLowerCase().includes(term) ||
        r.reason.toLowerCase().includes(term)
    );
  }

  return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function createRoomChangeRequest(
  user: PublicUser,
  rawPayload: unknown
): RoomChangeRequest {
  if (user.role !== 'student' || !user.studentId) {
    throw new ForbiddenError('Only students can submit room-change requests');
  }

  const payload = ensurePlainObject(rawPayload);
  const student = store.students.find((s) => s.id === user.studentId);
  if (!student) throw new NotFoundError('Student record not found');
  if (!student.roomId || !student.hostelId) {
    throw new ValidationError('You must have an active room allocation before requesting a room change');
  }

  const currentHostel = store.hostels.find((h) => h.id === student.hostelId);
  const currentRoom = store.rooms.find((r) => r.id === student.roomId);
  if (!currentHostel || !currentRoom) {
    throw new NotFoundError('Current room allocation could not be located');
  }

  const reason = requireNonEmptyString(payload.reason, 'Reason');
  if (reason.length < 8) {
    throw new ValidationError('Please provide a clear reason (at least 8 characters)');
  }

  const hasActiveRequest = store.roomChangeRequests.some(
    (rc) => rc.studentId === student.id && (rc.status === 'pending' || rc.status === 'under_review')
  );
  if (hasActiveRequest) {
    throw new ConflictError(
      'You already have an active room-change request pending review. Cancel or wait for resolution first.'
    );
  }

  const preferredHostelId = optionalTrimmedString(payload.preferredHostelId, 'Preferred hostel');
  const preferredRoomId = optionalTrimmedString(payload.preferredRoomId, 'Preferred room');
  const preferredRoomType =
    payload.preferredRoomType !== undefined && payload.preferredRoomType !== ''
      ? requireEnumValue(payload.preferredRoomType, ROOM_TYPES, 'Preferred room type')
      : undefined;

  let preferredHostel: Hostel | undefined;
  if (preferredHostelId) {
    preferredHostel = store.hostels.find((h) => h.id === preferredHostelId);
    if (!preferredHostel) {
      throw new NotFoundError('Selected preferred hostel was not found');
    }
  }
  let preferredRoom: Room | undefined;

  if (preferredRoomId) {
    preferredRoom = store.rooms.find((r) => r.id === preferredRoomId);
    if (!preferredRoom) {
      throw new NotFoundError('Selected preferred room was not found');
    }
    if (preferredRoom.id === currentRoom.id) {
      throw new ValidationError('Preferred room cannot be your current room');
    }
    if (preferredRoom.active === false || preferredRoom.status === 'maintenance') {
      throw new ValidationError(`Room ${preferredRoom.roomNumber} is currently unavailable`);
    }
    syncRoomMetrics(preferredRoom);
    if (preferredRoom.occupiedCount >= preferredRoom.capacity) {
      throw new ValidationError(`Room ${preferredRoom.roomNumber} is currently full`);
    }
    preferredHostel = store.hostels.find((h) => h.id === preferredRoom?.hostelId);
  }

  if (preferredHostel && preferredHostel.category !== currentHostel.category) {
    throw new ValidationError(
      `Cannot request transfer to ${preferredHostel.name} (${preferredHostel.category}'s hostel)`
    );
  }

  const maxCode = store.roomChangeRequests.reduce((max, item) => {
    const num = Number.parseInt(item.requestCode.replace('RCR-', ''), 10);
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 300);

  const now = new Date().toISOString();
  const request: RoomChangeRequest = {
    id: `rcr-${crypto.randomUUID().slice(0, 8)}`,
    requestCode: `RCR-${maxCode + 1}`,
    studentId: student.id,
    studentName: student.fullName,
    registrationNumber: student.registrationNumber,
    currentHostelId: currentHostel.id,
    currentHostelName: currentHostel.name,
    currentRoomId: currentRoom.id,
    currentRoomNumber: currentRoom.roomNumber,
    currentBedNumber: student.bedNumber,
    preferredHostelId: preferredHostel?.id ?? currentHostel.id,
    preferredHostelName: preferredHostel?.name ?? currentHostel.name,
    preferredRoomId: preferredRoom?.id,
    preferredRoomNumber: preferredRoom?.roomNumber,
    preferredRoomType: preferredRoomType ?? preferredRoom?.type,
    reason,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  store.roomChangeRequests.unshift(request);

  notifyHostelWardens(
    currentHostel.id,
    'New Room-Change Request',
    `${student.fullName} (${currentRoom.roomNumber}) requested a room transfer (${request.requestCode}).`,
    'info',
    '/warden/rooms'
  );

  notifyAdmins(
    'Room-Change Request Logged',
    `${request.requestCode}: ${student.fullName} (${currentHostel.code} ${currentRoom.roomNumber}) requested transfer.`,
    'info',
    '/admin/rooms-allocations'
  );

  recordActivityLog(
    currentHostel.id,
    currentHostel.name,
    student.fullName,
    'student',
    `Submitted room-change request ${request.requestCode}${preferredRoom ? ` targeting Room ${preferredRoom.roomNumber}` : ''}`,
    'room'
  );

  return request;
}

export function cancelRoomChangeRequest(user: PublicUser, requestId: string): RoomChangeRequest {
  const request = store.roomChangeRequests.find((r) => r.id === requestId);
  if (!request) throw new NotFoundError('Room-change request not found');

  if (user.role !== 'student' || request.studentId !== user.studentId) {
    throw new ForbiddenError('Access denied: you can only cancel your own room-change requests');
  }
  if (request.status !== 'pending' && request.status !== 'under_review') {
    throw new ValidationError(`Cannot cancel a request with status '${request.status}'`);
  }

  request.status = 'cancelled';
  request.updatedAt = new Date().toISOString();

  recordActivityLog(
    request.currentHostelId,
    request.currentHostelName,
    user.fullName,
    user.role,
    `Cancelled room-change request ${request.requestCode}`,
    'room'
  );

  return request;
}

export function reviewRoomChangeRequest(
  user: PublicUser,
  requestId: string,
  payload: {
    decision: 'under_review' | 'approve' | 'reject';
    targetRoomId?: string;
    bedNumber?: string;
    remarks?: string;
    rejectionReason?: string;
  }
): RoomChangeRequest {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can review room-change requests');
  }

  const request = store.roomChangeRequests.find((r) => r.id === requestId);
  if (!request) throw new NotFoundError('Room-change request not found');

  if (user.role === 'warden' && !(user.assignedHostelIds ?? []).includes(request.currentHostelId)) {
    throw new ForbiddenError('Access denied: room-change request belongs to another hostel');
  }

  if (request.status !== 'pending' && request.status !== 'under_review') {
    throw new ValidationError(`Request ${request.requestCode} has already been ${request.status}`);
  }

  const decision = requireEnumValue(
    payload.decision,
    ['under_review', 'approve', 'reject'] as const,
    'Decision'
  );

  const now = new Date().toISOString();

  if (decision === 'under_review') {
    request.status = 'under_review';
    request.reviewedBy = user.fullName;
    request.reviewedByRole = user.role;
    request.reviewNotes = payload.remarks?.trim() || request.reviewNotes;
    request.updatedAt = now;

    pushNotificationOnce(
      getStudentUserId(request.studentId),
      'Room-Change Request Under Review',
      `Your request ${request.requestCode} is being reviewed by ${user.fullName}.`,
      'info',
      '/student/room'
    );
    return request;
  }

  if (decision === 'reject') {
    const reason = (payload.rejectionReason ?? payload.remarks ?? '').trim();
    if (reason.length < 5) {
      throw new ValidationError('Please provide a clear rejection reason (at least 5 characters)');
    }
    request.status = 'rejected';
    request.reviewedBy = user.fullName;
    request.reviewedByRole = user.role;
    request.reviewedAt = now;
    request.rejectionReason = reason;
    request.reviewNotes = payload.remarks?.trim() || reason;
    request.updatedAt = now;

    pushNotificationOnce(
      getStudentUserId(request.studentId),
      'Room-Change Request Declined',
      `Request ${request.requestCode} was declined: ${reason}`,
      'warning',
      '/student/room'
    );

    recordActivityLog(
      request.currentHostelId,
      request.currentHostelName,
      user.fullName,
      user.role,
      `Rejected room-change request ${request.requestCode}`,
      'room'
    );

    return request;
  }

  // Approve & transfer allocation synchronously
  const destinationRoomId = payload.targetRoomId ?? request.preferredRoomId;
  if (!destinationRoomId) {
    throw new ValidationError(
      'Please select an available destination room to approve and complete this transfer'
    );
  }

  const destRoom = store.rooms.find((r) => r.id === destinationRoomId);
  if (!destRoom) throw new NotFoundError('Selected destination room not found');

  if (user.role === 'warden' && !(user.assignedHostelIds ?? []).includes(destRoom.hostelId)) {
    throw new ForbiddenError(
      'Cross-hostel transfers outside your assigned hostel must be approved by an Admin'
    );
  }

  const student = store.students.find((s) => s.id === request.studentId);
  const currentHostel = store.hostels.find((h) => h.id === request.currentHostelId);
  const destHostel = store.hostels.find((h) => h.id === destRoom.hostelId);
  if (currentHostel && destHostel && currentHostel.category !== destHostel.category) {
    throw new ValidationError('Cannot transfer student across Men’s and Women’s hostel categories');
  }
  if (!student) throw new NotFoundError('Student record not found');

  const allocRecord = executeStudentAllocationTransfer({
    studentId: student.id,
    targetRoomId: destRoom.id,
    bedNumber: payload.bedNumber,
    actor: user,
    action: 'room_change_approved',
    remarks: payload.remarks?.trim() || `Approved room-change request ${request.requestCode}`,
  });

  request.status = 'approved';
  request.reviewedBy = user.fullName;
  request.reviewedByRole = user.role;
  request.reviewedAt = now;
  request.reviewNotes = payload.remarks?.trim() || `Transferred to Room ${allocRecord.roomNumber}`;
  request.allocatedRoomId = allocRecord.roomId;
  request.allocatedRoomNumber = allocRecord.roomNumber;
  request.allocatedBedNumber = allocRecord.bedNumber;
  request.updatedAt = now;

  pushNotificationOnce(
    student.userId,
    'Room-Change Approved',
    `Request ${request.requestCode} approved! You are now assigned to Room ${allocRecord.roomNumber} (${allocRecord.bedNumber}).`,
    'success',
    '/student/room'
  );

  return request;
}

// ---------- Admin Hostel / Block / Room Inventory Management ----------

export function createHostelForAdmin(
  user: PublicUser,
  rawPayload: unknown
): Hostel {
  if (user.role !== 'admin') throw new ForbiddenError('Admin access required');
  const payload = ensurePlainObject(rawPayload);

  const code = requireNonEmptyString(payload.code, 'Hostel code').toUpperCase();
  const name = requireNonEmptyString(payload.name, 'Hostel name');
  const messHallName = requireNonEmptyString(payload.messHallName, 'Mess hall name');
  if (store.hostels.some((h) => h.code.toUpperCase() === code)) {
    throw new ConflictError(`Hostel code ${code} already exists`);
  }

  const category = requireEnumValue(payload.category, ['Men', 'Women'] as const, 'Category');
  const status =
    payload.status !== undefined
      ? requireEnumValue(payload.status, ['operational', 'maintenance'] as const, 'Hostel status')
      : 'operational';
  const floors =
    payload.totalFloors !== undefined
      ? requireFiniteInteger(payload.totalFloors, 'Total floors', 1, 20)
      : 1;
  const id = `hostel-${crypto.randomUUID().slice(0, 6)}`;
  const buildingName =
    optionalTrimmedString(payload.initialBuildingName, 'Initial building name') ?? 'Main Wing';
  const location =
    optionalTrimmedString(payload.location, 'Location') ?? 'VITStay Central Campus';

  const hostel: Hostel = {
    id,
    code,
    name,
    category,
    totalFloors: floors,
    buildings: [
      {
        id: `bld-${crypto.randomUUID().slice(0, 6)}`,
        name: buildingName,
        floors,
        capacity: 0,
        active: true,
      },
    ],
    totalRooms: 0,
    totalCapacity: 0,
    wardenIds: [],
    wardenName: 'Unassigned',
    messHallName,
    status,
    location,
    facilities:
      Array.isArray(payload.facilities) && payload.facilities.length > 0
        ? payload.facilities.filter((f): f is string => typeof f === 'string' && f.trim().length > 0).map((f) => f.trim())
        : ['24/7 Wi-Fi Mesh', 'RO Water Dispensers', 'Study Room'],
  };

  store.hostels.push(hostel);
  recordActivityLog(hostel.id, hostel.name, user.fullName, user.role, `Created hostel ${hostel.name} (${hostel.code})`, 'room');
  return hostel;
}

export function updateHostelForAdmin(
  user: PublicUser,
  hostelId: string,
  rawPayload: unknown
): Hostel {
  if (user.role !== 'admin') throw new ForbiddenError('Admin access required');
  const hostel = store.hostels.find((h) => h.id === hostelId);
  if (!hostel) throw new NotFoundError('Hostel not found');
  const payload = ensurePlainObject(rawPayload);

  const name = optionalTrimmedString(payload.name, 'Hostel name');
  const messHallName = optionalTrimmedString(payload.messHallName, 'Mess hall name');
  const wardenName = optionalTrimmedString(payload.wardenName, 'Warden name');
  const location = optionalTrimmedString(payload.location, 'Location');

  if (name) hostel.name = name;
  if (messHallName) hostel.messHallName = messHallName;
  if (wardenName) hostel.wardenName = wardenName;
  if (location) hostel.location = location;
  if (payload.status !== undefined) {
    hostel.status = requireEnumValue(
      payload.status,
      ['operational', 'maintenance'] as const,
      'Hostel status'
    );
  }
  if (payload.totalFloors !== undefined) {
    hostel.totalFloors = requireFiniteInteger(payload.totalFloors, 'Total floors', 1, 20);
  }
  if (Array.isArray(payload.facilities)) {
    hostel.facilities = payload.facilities
      .filter((f): f is string => typeof f === 'string')
      .map((f) => f.trim())
      .filter(Boolean);
  }

  recordActivityLog(hostel.id, hostel.name, user.fullName, user.role, `Updated hostel details for ${hostel.name}`, 'room');
  return hostel;
}

export function addBuildingForAdmin(
  user: PublicUser,
  hostelId: string,
  rawPayload: unknown
): Hostel {
  if (user.role !== 'admin') throw new ForbiddenError('Admin access required');
  const hostel = store.hostels.find((h) => h.id === hostelId);
  if (!hostel) throw new NotFoundError('Hostel not found');
  const payload = ensurePlainObject(rawPayload);

  const name = requireNonEmptyString(payload.name, 'Block/Wing name');
  if (hostel.buildings.some((b) => b.name.toLowerCase() === name.toLowerCase())) {
    throw new ConflictError(`Block '${name}' already exists in ${hostel.name}`);
  }

  const floors =
    payload.floors !== undefined
      ? requireFiniteInteger(payload.floors, 'Floors', 1, 20)
      : 1;
  const capacity =
    payload.capacity !== undefined
      ? requireFiniteInteger(payload.capacity, 'Capacity', 0, 5000)
      : 0;

  const building: HostelBuilding = {
    id: `bld-${crypto.randomUUID().slice(0, 6)}`,
    name,
    floors,
    capacity,
    active: true,
  };
  hostel.buildings.push(building);

  recordActivityLog(hostel.id, hostel.name, user.fullName, user.role, `Added block ${name} to ${hostel.name}`, 'room');
  return hostel;
}

export function updateBuildingForAdmin(
  user: PublicUser,
  hostelId: string,
  buildingId: string,
  rawPayload: unknown
): Hostel {
  if (user.role !== 'admin') throw new ForbiddenError('Admin access required');
  const hostel = store.hostels.find((h) => h.id === hostelId);
  if (!hostel) throw new NotFoundError('Hostel not found');
  const building = hostel.buildings.find((b) => b.id === buildingId);
  if (!building) throw new NotFoundError('Block/Wing not found');
  const payload = ensurePlainObject(rawPayload);

  if (payload.active === false) {
    const hasOccupiedRoom = store.rooms.some(
      (r) => r.buildingId === building.id && r.occupiedCount > 0
    );
    if (hasOccupiedRoom) {
      throw new ConflictError(`Cannot deactivate ${building.name} while rooms inside it are occupied`);
    }
    building.active = false;
    for (const r of store.rooms) {
      if (r.buildingId === building.id) {
        r.active = false;
        syncRoomMetrics(r);
      }
    }
    syncHostelMetrics(hostel.id);
  } else if (payload.active === true) {
    building.active = true;
  }
  const nextName = optionalTrimmedString(payload.name, 'Block/Wing name');
  if (nextName) building.name = nextName;
  if (payload.floors !== undefined) {
    building.floors = requireFiniteInteger(payload.floors, 'Floors', 1, 20);
  }

  return hostel;
}

export function createRoomForAdmin(
  user: PublicUser,
  rawPayload: unknown
): EnrichedRoom {
  if (user.role !== 'admin') throw new ForbiddenError('Admin access required');
  const payload = ensurePlainObject(rawPayload);

  const hostelId = requireNonEmptyString(payload.hostelId, 'Hostel ID');
  const buildingId = requireNonEmptyString(payload.buildingId, 'Building ID');
  const hostel = store.hostels.find((h) => h.id === hostelId);
  if (!hostel) throw new NotFoundError('Target hostel not found');

  const building = hostel.buildings.find((b) => b.id === buildingId);
  if (!building) throw new NotFoundError('Target block/wing not found in this hostel');
  if (!building.active) {
    throw new ValidationError(`Cannot create a room inside inactive block "${building.name}"`);
  }

  const roomNumber = requireNonEmptyString(payload.roomNumber, 'Room number').toUpperCase();

  const duplicate = store.rooms.some(
    (r) => r.hostelId === hostel.id && r.roomNumber.toUpperCase() === roomNumber
  );
  if (duplicate) {
    throw new ConflictError(`Room ${roomNumber} already exists in ${hostel.name}`);
  }

  const type = requireEnumValue(payload.type, ROOM_TYPES, 'Room type');
  const capacity = requireFiniteInteger(payload.capacity ?? 2, 'Capacity', 1, 6);
  const floor = requireFiniteInteger(payload.floor ?? 1, 'Floor', 1, Math.max(building.floors, hostel.totalFloors, 20));

  const room: Room = {
    id: `room-${crypto.randomUUID().slice(0, 6)}`,
    hostelId: hostel.id,
    buildingId: building.id,
    roomNumber,
    floor,
    type,
    capacity,
    occupiedCount: 0,
    occupantStudentIds: [],
    status: 'available',
    amenities:
      Array.isArray(payload.amenities) && payload.amenities.length > 0
        ? payload.amenities.filter((a): a is string => typeof a === 'string' && a.trim().length > 0).map((a) => a.trim())
        : ['High-Speed Wi-Fi', 'Study Desk', 'Wardrobe'],
    active: true,
  };

  store.rooms.push(room);
  syncHostelMetrics(hostel.id);

  recordActivityLog(hostel.id, hostel.name, user.fullName, user.role, `Added Room ${room.roomNumber} (${type}, Cap ${capacity})`, 'room');
  return enrichRoom(room);
}

export function updateRoomForAdmin(
  user: PublicUser,
  roomId: string,
  rawPayload: unknown
): EnrichedRoom {
  if (user.role !== 'admin') throw new ForbiddenError('Admin access required');
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room) throw new NotFoundError('Room not found');
  const payload = ensurePlainObject(rawPayload);
  syncRoomMetrics(room);

  if (payload.active === false && room.occupiedCount > 0) {
    throw new ConflictError(
      `Cannot deactivate Room ${room.roomNumber} while ${room.occupiedCount} student(s) are allocated to it`
    );
  }
  if (payload.capacity !== undefined) {
    const cap = requireFiniteInteger(payload.capacity, 'Capacity', 1, 6);
    if (cap < room.occupiedCount) {
      throw new ConflictError(
        `Cannot reduce capacity of Room ${room.roomNumber} below current occupancy (${room.occupiedCount})`
      );
    }
    room.capacity = cap;
  }
  const nextRoomNum = optionalTrimmedString(payload.roomNumber, 'Room number');
  if (nextRoomNum) {
    const nextNum = nextRoomNum.toUpperCase();
    const conflict = store.rooms.some(
      (r) => r.id !== room.id && r.hostelId === room.hostelId && r.roomNumber.toUpperCase() === nextNum
    );
    if (conflict) throw new ConflictError(`Room ${nextNum} already exists in this hostel`);
    room.roomNumber = nextNum;
  }
  if (payload.floor !== undefined) {
    room.floor = requireFiniteInteger(payload.floor, 'Floor', 1, 20);
  }
  if (payload.type !== undefined) {
    room.type = requireEnumValue(payload.type, ROOM_TYPES, 'Room type');
  }
  if (Array.isArray(payload.amenities)) {
    room.amenities = payload.amenities
      .filter((a): a is string => typeof a === 'string')
      .map((a) => a.trim())
      .filter(Boolean);
  }
  if (typeof payload.active === 'boolean') room.active = payload.active;

  if (payload.status === 'maintenance') {
    if (room.occupiedCount > 0) {
      throw new ConflictError(`Cannot mark Room ${room.roomNumber} as maintenance while occupied`);
    }
    room.status = 'maintenance';
  } else if (payload.status !== undefined && payload.status !== 'inactive') {
    const validStatus = requireEnumValue(
      payload.status,
      ['available', 'occupied', 'partial', 'maintenance', 'inactive'] as const,
      'Room status'
    );
    room.status = validStatus;
  }

  syncRoomMetrics(room);
  syncHostelMetrics(room.hostelId);

  return enrichRoom(room);
}

export function deleteOrDeactivateRoomForAdmin(
  user: PublicUser,
  roomId: string,
  mode: 'deactivate' | 'delete' = 'deactivate'
): { roomId: string; mode: string; active: boolean } {
  if (user.role !== 'admin') throw new ForbiddenError('Admin access required');
  const roomIdx = store.rooms.findIndex((r) => r.id === roomId);
  if (roomIdx === -1) throw new NotFoundError('Room not found');

  const room = store.rooms[roomIdx];
  syncRoomMetrics(room);
  if (room.occupiedCount > 0) {
    throw new ConflictError(
      `Cannot ${mode} Room ${room.roomNumber} because ${room.occupiedCount} student(s) are currently allocated. Release or reassign occupants first.`
    );
  }

  const hostel = store.hostels.find((h) => h.id === room.hostelId);

  for (const rcr of store.roomChangeRequests) {
    if (
      (rcr.status === 'pending' || rcr.status === 'under_review') &&
      rcr.preferredRoomId === room.id
    ) {
      rcr.preferredRoomId = undefined;
      rcr.preferredRoomNumber = undefined;
    }
  }

  if (mode === 'delete') {
    store.rooms.splice(roomIdx, 1);
    syncHostelMetrics(room.hostelId);
    recordActivityLog(room.hostelId, hostel?.name ?? 'Hostel', user.fullName, user.role, `Deleted empty Room ${room.roomNumber}`, 'room');
    return { roomId, mode: 'delete', active: false };
  }

  room.active = false;
  syncRoomMetrics(room);
  syncHostelMetrics(room.hostelId);
  recordActivityLog(room.hostelId, hostel?.name ?? 'Hostel', user.fullName, user.role, `Deactivated Room ${room.roomNumber}`, 'room');
  return { roomId, mode: 'deactivate', active: false };
}

export function listAllocationsForUser(user: PublicUser, filters?: { hostelId?: string; studentId?: string }) {
  if (filters?.hostelId && filters.hostelId !== 'all' && !canAccessHostel(user, filters.hostelId)) {
    throw new ForbiddenError('Access denied: hostel is outside your scope');
  }

  let items = [...store.allocations];
  if (user.role === 'student') {
    items = items.filter((a) => a.studentId === user.studentId);
  } else if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    items = items.filter(
      (a) => scope.includes(a.hostelId) || (a.fromHostelId ? scope.includes(a.fromHostelId) : false)
    );
  }

  if (filters?.hostelId && filters.hostelId !== 'all') {
    items = items.filter((a) => a.hostelId === filters.hostelId);
  }
  if (filters?.studentId) {
    items = items.filter((a) => a.studentId === filters.studentId);
  }

  return items.sort((a, b) => new Date(b.allocatedAt).getTime() - new Date(a.allocatedAt).getTime());
}
