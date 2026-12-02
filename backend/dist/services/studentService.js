import { store } from '../data/store.js';
import { toPublicUser } from '../middleware/authMiddleware.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/errors.js';
const PROTECTED_PROFILE_FIELDS = [
    'role',
    'studentId',
    'registrationNumber',
    'hostelId',
    'roomId',
    'bedNumber',
    'feeStatus',
    'status',
    'email',
    'program',
    'yearOfStudy',
    'permissions',
];
function getAuthenticatedStudentContext(user) {
    if (user.role !== 'student' || !user.studentId) {
        throw new ForbiddenError('This resource is restricted to authenticated student accounts');
    }
    const student = store.students.find((s) => s.id === user.studentId);
    if (!student) {
        throw new NotFoundError('Student profile not found');
    }
    if (!student.hostelId || !student.roomId) {
        const fallbackHostel = {
            id: 'unassigned',
            code: 'UNASSIGNED',
            name: 'Pending Room Allocation',
            category: 'Men',
            totalFloors: 0,
            buildings: [],
            totalRooms: 0,
            totalCapacity: 0,
            wardenIds: [],
            wardenName: 'Administration',
            messHallName: 'Central Campus Dining Network',
            status: 'operational',
            facilities: [],
        };
        const fallbackRoom = {
            id: 'unassigned',
            hostelId: 'unassigned',
            buildingId: 'unassigned',
            roomNumber: 'Unassigned',
            floor: 0,
            type: 'Twin AC',
            capacity: 0,
            occupiedCount: 0,
            occupantStudentIds: [],
            status: 'inactive',
            amenities: [],
            active: false,
        };
        return { student, hostel: fallbackHostel, room: fallbackRoom };
    }
    const hostel = store.hostels.find((h) => h.id === student.hostelId);
    const room = store.rooms.find((r) => r.id === student.roomId);
    if (!hostel || !room) {
        throw new NotFoundError('Assigned hostel or room record not found');
    }
    return { student, hostel, room };
}
export function getStudentProfile(user) {
    const { student, hostel, room } = getAuthenticatedStudentContext(user);
    return {
        user,
        student,
        hostel,
        room,
    };
}
export function updateStudentProfile(user, rawPayload) {
    const { student, hostel, room } = getAuthenticatedStudentContext(user);
    if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
        throw new ValidationError('Invalid request body');
    }
    for (const field of PROTECTED_PROFILE_FIELDS) {
        if (field in rawPayload) {
            throw new ForbiddenError(`Field "${field}" cannot be modified by students`);
        }
    }
    const { phone, guardianName, guardianPhone } = rawPayload;
    if (phone !== undefined) {
        if (typeof phone !== 'string' || phone.trim().length < 8 || phone.trim().length > 20) {
            throw new ValidationError('Phone number must be between 8 and 20 characters');
        }
        if (!/^[+\d\s()-]+$/.test(phone.trim())) {
            throw new ValidationError('Phone number contains invalid characters');
        }
    }
    if (guardianName !== undefined) {
        if (typeof guardianName !== 'string' ||
            guardianName.trim().length < 2 ||
            guardianName.trim().length > 80) {
            throw new ValidationError('Emergency contact name must be between 2 and 80 characters');
        }
    }
    if (guardianPhone !== undefined) {
        if (typeof guardianPhone !== 'string' ||
            guardianPhone.trim().length < 8 ||
            guardianPhone.trim().length > 20) {
            throw new ValidationError('Emergency contact phone must be between 8 and 20 characters');
        }
        if (!/^[+\d\s()-]+$/.test(guardianPhone.trim())) {
            throw new ValidationError('Emergency contact phone contains invalid characters');
        }
    }
    if (phone === undefined && guardianName === undefined && guardianPhone === undefined) {
        throw new ValidationError('Provide at least one editable profile field to update');
    }
    if (typeof phone === 'string') {
        const cleanPhone = phone.trim();
        student.phone = cleanPhone;
        const userRecord = store.users.find((u) => u.id === user.id);
        if (userRecord) {
            userRecord.phone = cleanPhone;
        }
    }
    if (typeof guardianName === 'string') {
        student.guardianName = guardianName.trim();
    }
    if (typeof guardianPhone === 'string') {
        student.guardianPhone = guardianPhone.trim();
    }
    const updatedUserRecord = store.users.find((u) => u.id === user.id);
    const publicUser = updatedUserRecord ? toPublicUser(updatedUserRecord) : user;
    return {
        user: publicUser,
        student,
        hostel,
        room,
    };
}
export function getStudentRoom(user) {
    const { student, hostel, room } = getAuthenticatedStudentContext(user);
    const building = hostel.buildings.find((b) => b.id === room.buildingId);
    const roommates = store.students
        .filter((s) => s.roomId === room.id && s.id !== student.id)
        .map((s) => ({
        studentId: s.id,
        fullName: s.fullName,
        registrationNumber: s.registrationNumber,
        program: s.program,
        yearOfStudy: s.yearOfStudy,
        bedNumber: s.bedNumber,
    }));
    return {
        hostel,
        buildingName: building?.name ?? 'Main Wing',
        room,
        assignedBed: student.bedNumber,
        checkInDate: student.checkInDate,
        roommates,
    };
}
export function buildUnifiedStudentRequests(studentId) {
    const complaints = store.complaints
        .filter((c) => c.studentId === studentId)
        .map((c) => ({
        id: c.id,
        requestCode: c.ticketCode,
        type: 'maintenance',
        categoryLabel: `Maintenance • ${c.category}`,
        title: c.title,
        description: c.description,
        status: c.status,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
    }));
    const leaves = store.leaveRequests
        .filter((l) => l.studentId === studentId)
        .map((l) => ({
        id: l.id,
        requestCode: l.requestCode,
        type: 'leave',
        categoryLabel: `Leave / Outpass • ${l.leaveType}`,
        title: `${l.leaveType} — ${l.destination}`,
        description: l.reason,
        status: l.status,
        createdAt: l.createdAt,
        updatedAt: l.createdAt,
    }));
    const visitors = store.visitorRequests
        .filter((v) => v.studentId === studentId)
        .map((v) => ({
        id: v.id,
        requestCode: v.visitorCode,
        type: 'visitor',
        categoryLabel: `Visitor • ${v.relationship}`,
        title: `${v.visitorName} (${v.visitDate})`,
        description: v.purpose,
        status: v.status,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt ?? v.createdAt,
    }));
    const roomChanges = store.roomChangeRequests
        .filter((r) => r.studentId === studentId)
        .map((r) => ({
        id: r.id,
        requestCode: r.requestCode,
        type: 'room_change',
        categoryLabel: `Room Change • ${r.preferredRoomNumber ? `To ${r.preferredRoomNumber}` : r.preferredRoomType ?? 'Transfer'}`,
        title: `Transfer from ${r.currentRoomNumber}${r.preferredRoomNumber ? ` → ${r.preferredRoomNumber}` : ''}`,
        description: r.reason,
        status: r.status,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
    }));
    return [...complaints, ...leaves, ...visitors, ...roomChanges].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}
export function getStudentRequests(user, filters) {
    const { student } = getAuthenticatedStudentContext(user);
    let items = buildUnifiedStudentRequests(student.id);
    if (filters.type && filters.type !== 'all') {
        const allowedTypes = ['maintenance', 'leave', 'visitor', 'room_change'];
        if (!allowedTypes.includes(filters.type)) {
            throw new ValidationError('Invalid request type filter');
        }
        items = items.filter((item) => item.type === filters.type);
    }
    if (filters.status && filters.status !== 'all') {
        const normalized = filters.status.toLowerCase();
        items = items.filter((item) => {
            if (normalized === 'pending') {
                return (item.status === 'pending' ||
                    item.status === 'submitted' ||
                    item.status === 'under_review');
            }
            if (normalized === 'completed') {
                return item.status === 'resolved' || item.status === 'closed' || item.status === 'completed';
            }
            return item.status === normalized;
        });
    }
    return items;
}
