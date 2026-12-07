import { ACTIVE_COMPLAINT_STATUSES } from '../config/complaints.js';
import { store } from '../data/store.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import { sanitizeComplaintForUser } from './complaintService.js';
import { buildUnifiedStudentRequests } from './studentService.js';
function getTodayDayName() {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date().getDay()] || 'Monday';
}
export function getStudentDashboard(user) {
    if (user.role !== 'student' || !user.studentId) {
        throw new ForbiddenError('Student dashboard is only accessible to student accounts');
    }
    const student = store.students.find((s) => s.id === user.studentId);
    if (!student) {
        throw new NotFoundError('Student profile not found');
    }
    const hostel = store.hostels.find((h) => h.id === student.hostelId) ?? {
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
    };
    const room = store.rooms.find((r) => r.id === student.roomId) ?? {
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
    };
    if (student.hostelId && student.roomId && (!store.hostels.some((h) => h.id === student.hostelId) || !store.rooms.some((r) => r.id === student.roomId))) {
        throw new NotFoundError('Assigned hostel or room record not found');
    }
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
    const studentComplaints = store.complaints.filter((c) => c.studentId === student.id);
    const studentLeaves = store.leaveRequests.filter((l) => l.studentId === student.id);
    const studentVisitors = store.visitorRequests.filter((v) => v.studentId === student.id);
    const unreadNotifications = store.notifications.filter((n) => n.userId === user.id && !n.read).length;
    const announcements = store.announcements
        .filter((a) => a.targetHostelId === 'all' || a.targetHostelId === hostel.id)
        .slice(0, 4);
    const todayName = getTodayDayName();
    const publishedMenu = store.messMenu.filter((m) => m.publicationStatus !== 'draft');
    const todayMessMenu = publishedMenu.find((m) => m.day === todayName) ??
        publishedMenu[0] ?? {
        day: todayName,
        publicationStatus: 'draft',
        meals: [],
    };
    const allUnifiedRequests = buildUnifiedStudentRequests(student.id);
    const pendingRequestsOverview = allUnifiedRequests
        .filter((req) => req.status === 'pending' ||
        ACTIVE_COMPLAINT_STATUSES.includes(req.status))
        .slice(0, 5);
    const sortedComplaints = [...studentComplaints].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    const sortedLeaves = [...studentLeaves].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const sortedVisitors = [...studentVisitors].sort((a, b) => new Date(b.updatedAt ?? b.createdAt).getTime() - new Date(a.updatedAt ?? a.createdAt).getTime());
    const latestLeave = sortedLeaves[0];
    const latestLeaveStatus = latestLeave ? latestLeave.status : 'none';
    return {
        student,
        hostel,
        room,
        roommates,
        stats: {
            pendingLeaveRequests: studentLeaves.filter((l) => l.status === 'pending').length,
            pendingTotalRequests: pendingRequestsOverview.length,
            activeComplaints: studentComplaints.filter((c) => ACTIVE_COMPLAINT_STATUSES.includes(c.status)).length,
            upcomingVisitors: studentVisitors.filter((v) => v.status === 'approved' || v.status === 'pending' || v.status === 'under_review' || v.status === 'checked_in').length,
            unreadNotifications,
            latestLeaveStatus,
        },
        pendingRequestsOverview,
        recentComplaints: sortedComplaints
            .slice(0, 4)
            .map((c) => sanitizeComplaintForUser(c, user)),
        pendingRequests: sortedLeaves.filter((l) => l.status === 'pending').slice(0, 4),
        upcomingVisitorRequests: sortedVisitors
            .filter((v) => v.status === 'approved' ||
            v.status === 'pending' ||
            v.status === 'under_review' ||
            v.status === 'checked_in')
            .slice(0, 4),
        announcements,
        todayMessMenu,
    };
}
export function getWardenDashboard(user) {
    if (user.role !== 'warden') {
        throw new ForbiddenError('Warden dashboard is only accessible to warden accounts');
    }
    const scopeIds = user.assignedHostelIds ?? [];
    const assignedHostels = store.hostels.filter((h) => scopeIds.includes(h.id));
    const scopedRooms = store.rooms.filter((r) => scopeIds.includes(r.hostelId) && r.active !== false);
    const scopedStudents = store.students.filter((s) => scopeIds.includes(s.hostelId));
    const scopedComplaints = [...store.complaints]
        .filter((c) => scopeIds.includes(c.hostelId))
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    const scopedLeaves = [...store.leaveRequests]
        .filter((l) => scopeIds.includes(l.hostelId))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const scopedVisitors = [...store.visitorRequests]
        .filter((v) => scopeIds.includes(v.hostelId))
        .sort((a, b) => new Date(b.updatedAt ?? b.createdAt).getTime() -
        new Date(a.updatedAt ?? a.createdAt).getTime());
    const totalRooms = scopedRooms.length;
    const occupiedRooms = scopedRooms.filter((r) => r.occupiedCount > 0).length;
    const availableRooms = scopedRooms.filter((r) => r.occupiedCount === 0 && r.status !== 'maintenance').length;
    const totalCapacity = scopedRooms.reduce((sum, r) => sum + r.capacity, 0);
    const occupiedBeds = scopedRooms.reduce((sum, r) => sum + r.occupiedCount, 0);
    const occupancyRate = totalCapacity > 0 ? Math.round((occupiedBeds / totalCapacity) * 100) : 0;
    const pendingLeaves = scopedLeaves.filter((l) => l.status === 'pending');
    const pendingVisitors = scopedVisitors.filter((v) => v.status === 'pending');
    const activeComplaintsList = scopedComplaints.filter((c) => ACTIVE_COMPLAINT_STATUSES.includes(c.status));
    const roomDistribution = [
        {
            label: 'Fully Occupied',
            count: scopedRooms.filter((r) => r.status === 'occupied').length,
            color: '#4338ca',
        },
        {
            label: 'Partially Occupied',
            count: scopedRooms.filter((r) => r.status === 'partial').length,
            color: '#0ea5e9',
        },
        {
            label: 'Available',
            count: scopedRooms.filter((r) => r.status === 'available').length,
            color: '#10b981',
        },
        {
            label: 'Maintenance',
            count: scopedRooms.filter((r) => r.status === 'maintenance').length,
            color: '#f59e0b',
        },
    ];
    const categoryCounts = new Map();
    for (const complaint of scopedComplaints) {
        categoryCounts.set(complaint.category, (categoryCounts.get(complaint.category) ?? 0) + 1);
    }
    const complaintsByCategory = Array.from(categoryCounts.entries()).map(([category, count]) => ({
        category,
        count,
    }));
    const announcements = store.announcements
        .filter((a) => a.targetHostelId === 'all' || scopeIds.includes(a.targetHostelId))
        .slice(0, 4);
    const recentActivity = store.activityLogs
        .filter((log) => log.hostelId !== 'system' && scopeIds.includes(log.hostelId))
        .slice(0, 5);
    return {
        assignedHostels,
        stats: {
            totalStudents: scopedStudents.length,
            totalRooms,
            occupiedRooms,
            availableRooms,
            occupancyRate,
            pendingApprovals: pendingLeaves.length + pendingVisitors.length,
            activeComplaints: activeComplaintsList.length,
            expectedVisitorsToday: scopedVisitors.filter((v) => v.status === 'approved' || v.status === 'pending').length,
        },
        roomDistribution,
        complaintsByCategory,
        pendingLeaves,
        recentComplaints: scopedComplaints
            .slice(0, 5)
            .map((c) => sanitizeComplaintForUser(c, user)),
        recentVisitors: scopedVisitors.slice(0, 5),
        announcements,
        recentActivity,
    };
}
export function getAdminDashboard(user) {
    if (user.role !== 'admin') {
        throw new ForbiddenError('Admin dashboard is only accessible to administrator accounts');
    }
    const totalHostels = store.hostels.length;
    const totalStudents = store.students.length;
    const totalWardens = store.users.filter((u) => u.role === 'warden').length;
    const activeRooms = store.rooms.filter((r) => r.active !== false);
    const totalRooms = activeRooms.length;
    const occupiedRooms = activeRooms.filter((r) => r.occupiedCount > 0).length;
    const availableRooms = activeRooms.filter((r) => r.occupiedCount === 0 && r.status !== 'maintenance').length;
    const totalCapacity = activeRooms.reduce((sum, r) => sum + r.capacity, 0);
    const occupiedBeds = activeRooms.reduce((sum, r) => sum + r.occupiedCount, 0);
    const overallOccupancyRate = totalCapacity > 0 ? Math.round((occupiedBeds / totalCapacity) * 100) : 0;
    const pendingLeaves = store.leaveRequests.filter((l) => l.status === 'pending').length;
    const pendingVisitors = store.visitorRequests.filter((v) => v.status === 'pending').length;
    const activeComplaints = store.complaints.filter((c) => ACTIVE_COMPLAINT_STATUSES.includes(c.status)).length;
    const hostelOccupancyBreakdown = store.hostels.map((hostel) => {
        const rooms = activeRooms.filter((r) => r.hostelId === hostel.id);
        const cap = rooms.reduce((sum, r) => sum + r.capacity, 0);
        const occBeds = rooms.reduce((sum, r) => sum + r.occupiedCount, 0);
        const occRooms = rooms.filter((r) => r.occupiedCount > 0).length;
        const hComplaints = store.complaints.filter((c) => c.hostelId === hostel.id && ACTIVE_COMPLAINT_STATUSES.includes(c.status)).length;
        return {
            hostelId: hostel.id,
            hostelCode: hostel.code,
            hostelName: hostel.name,
            totalRooms: rooms.length,
            occupiedRooms: occRooms,
            totalCapacity: cap,
            occupiedBeds: occBeds,
            occupancyRate: cap > 0 ? Math.round((occBeds / cap) * 100) : 0,
            activeComplaints: hComplaints,
        };
    });
    const complaintTrends = [
        {
            status: 'Submitted',
            count: store.complaints.filter((c) => c.status === 'submitted' || c.status === 'under_review').length,
        },
        {
            status: 'Assigned',
            count: store.complaints.filter((c) => c.status === 'assigned' || c.status === 'acknowledged').length,
        },
        {
            status: 'In Progress',
            count: store.complaints.filter((c) => c.status === 'in_progress' ||
                c.status === 'on_hold' ||
                c.status === 'resolution_submitted').length,
        },
        {
            status: 'Resolved',
            count: store.complaints.filter((c) => c.status === 'resolved' || c.status === 'closed').length,
        },
    ];
    return {
        stats: {
            totalHostels,
            totalStudents,
            totalWardens,
            totalRooms,
            occupiedRooms,
            availableRooms,
            overallOccupancyRate,
            pendingApprovals: pendingLeaves + pendingVisitors,
            activeComplaints,
        },
        hostelOccupancyBreakdown,
        complaintTrends,
        recentActivity: store.activityLogs.slice(0, 6),
        announcements: store.announcements.slice(0, 4),
    };
}
