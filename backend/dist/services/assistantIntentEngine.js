import { getAvailableHostelServices, getAvailableRoomsForStudentTool, getComplaintByCodeOrId, getHostelAnnouncements, getHostelGuidance, getImportantAnnouncements, getLocalFutureIsoDate, getLocalTodayIsoDate, getMealTimings, getMessMenuForDay, getMyComplaints, getMyLeaveRequests, getMyNotificationsTool, getMyRoomChangeRequestsTool, getMyRoomDetails, getMyRoommates, getMyStudentProfile, getMyVisitorRequests, getPendingComplaints, getTodayMessMenu, getWeeklyMessMenu, searchAnnouncementsTool, searchMessItemsTool, submitComplaintFromAssistant, submitMessFeedbackFromAssistant, submitRoomChangeFromAssistant, submitVisitorFromAssistant, } from './assistantTools.js';
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
function capitalize(word) {
    return word.charAt(0).toUpperCase() + word.slice(1);
}
function getDayFromText(text) {
    if (/\btoday\b/.test(text)) {
        return capitalize(WEEKDAYS[new Date().getDay()] || 'monday');
    }
    if (/\btomorrow\b/.test(text)) {
        return capitalize(WEEKDAYS[(new Date().getDay() + 1) % 7] || 'tuesday');
    }
    for (const day of WEEKDAYS) {
        if (new RegExp(`\\b${day}\\b`, 'i').test(text)) {
            return capitalize(day);
        }
    }
    return undefined;
}
function getMealTypeFromText(text) {
    if (/\b(breakfast|morning meal)\b/.test(text))
        return 'Breakfast';
    if (/\b(lunch|afternoon meal)\b/.test(text))
        return 'Lunch';
    if (/\b(snacks|evening snacks|tea time|tiffin)\b/.test(text))
        return 'Snacks';
    if (/\b(dinner|supper|night meal)\b/.test(text))
        return 'Dinner';
    return undefined;
}
function detectIssueCategory(text) {
    if (/\b(fan|ac|air condition|light|bulb|tube|switch|socket|power|wiring|electrical|thermostat)\b/.test(text)) {
        return 'Electrical';
    }
    if (/\b(tap|leak|leaking|pipe|water|sink|washbasin|flush|drain|drainage|bathroom|plumbing)\b/.test(text)) {
        return 'Plumbing';
    }
    if (/\b(wifi|wi-fi|internet|network|router|lan|signal|connectivity)\b/.test(text)) {
        return 'Internet & Connectivity';
    }
    if (/\b(chair|table|desk|bed|mattress|cupboard|wardrobe|hinge|furniture)\b/.test(text)) {
        return 'Furniture';
    }
    if (/\b(clean|cleaning|hygiene|dirty|dust|garbage|pest|housekeeping|sweep)\b/.test(text)) {
        return 'Cleaning & Hygiene';
    }
    if (/\b(lock|door lock|window lock|latch|security|safety|unsafe|emergency light)\b/.test(text)) {
        return 'Security & Safety';
    }
    return null;
}
function detectSuggestedPriority(text) {
    if (/\b(urgent|emergency|spark|short circuit|fire|flooding|flood|unsafe|broken lock)\b/.test(text)) {
        return 'urgent';
    }
    if (/\b(major|no water|no power|completely out|serious|high)\b/.test(text)) {
        return 'high';
    }
    return 'medium';
}
function detectAnnouncementCategory(text) {
    if (/\bmaintenance\b/.test(text))
        return 'Maintenance';
    if (/\b(mess|dining|food)\b/.test(text))
        return 'Mess';
    if (/\b(event|events|cultural|sports)\b/.test(text))
        return 'Events';
    if (/\b(security|curfew|biometric)\b/.test(text))
        return 'Security';
    if (/\bgeneral\b/.test(text))
        return 'General';
    return undefined;
}
function formatStatus(status) {
    return status
        .split('_')
        .map((p) => capitalize(p))
        .join(' ');
}
export function processStudentQuery(user, rawMessage, prevContext = {}) {
    const text = rawMessage.trim().toLowerCase();
    const firstName = user.fullName.split(' ')[0];
    const ticketMatch = rawMessage.match(/\b(TKT-\d+|COM-\d+)\b/i);
    const dayEntity = getDayFromText(text);
    const mealEntity = getMealTypeFromText(text);
    const issueCategory = detectIssueCategory(text);
    const annCategory = detectAnnouncementCategory(text);
    // 0. Pending Action Confirmation (Complaint / Room Change / Visitor / Mess Feedback)
    if (prevContext.pendingConfirmation) {
        const { actionType, payload: draftPayload } = prevContext.pendingConfirmation;
        const isConfirm = /^(confirm|confirm & submit|yes|yes submit|submit|submit it|go ahead|ok submit)[\s!.,]*$/i.test(text);
        const isCancel = /^(cancel|no|nevermind|never mind|stop|abort|don't submit)[\s!.,]*$/i.test(text);
        if (isCancel) {
            return {
                intent: prevContext.lastIntent ?? 'hostel_services',
                content: 'Okay, I cancelled that pending draft — nothing was submitted. Let me know what you would like to do next.',
                nextContext: {
                    lastIntent: prevContext.lastIntent,
                    pendingConfirmation: null,
                },
            };
        }
        if (isConfirm && actionType === 'create_complaint') {
            try {
                const created = submitComplaintFromAssistant(user, draftPayload);
                return {
                    intent: 'complaint_issue_guidance',
                    content: `Complaint **${created.ticketCode}** has been submitted successfully!\n\n• **Title:** ${created.title}\n• **Category:** ${created.category}\n• **Priority:** ${formatStatus(created.priority)}\n• **Status:** ${formatStatus(created.status)}\n\nYour Block Warden has been notified and you can track live progress anytime.`,
                    card: {
                        kind: 'complaints',
                        title: `Submitted Ticket ${created.ticketCode}`,
                        items: [
                            {
                                ticketCode: created.ticketCode,
                                title: created.title,
                                category: created.category,
                                priority: created.priority,
                                status: created.status,
                                updatedAt: created.updatedAt,
                            },
                        ],
                    },
                    actions: [
                        {
                            id: 'act-view-cmp',
                            label: 'View Complaint',
                            type: 'navigate',
                            targetRoute: `/student/complaints?ticket=${created.ticketCode}`,
                        },
                        {
                            id: 'act-another-cmp',
                            label: 'Submit Another Complaint',
                            type: 'query',
                            promptText: 'How do I submit a maintenance complaint?',
                        },
                    ],
                    suggestedFollowUps: ['Show my pending complaints', 'What is today’s mess menu?'],
                    nextContext: {
                        lastIntent: 'complaints_list',
                        lastEntity: { ticketCode: created.ticketCode },
                        pendingConfirmation: null,
                    },
                };
            }
            catch (err) {
                return {
                    intent: 'complaint_issue_guidance',
                    content: `Could not submit the complaint: ${err instanceof Error ? err.message : 'Validation error'}. You can also review and submit on the Complaints page.`,
                    actions: [
                        {
                            id: 'act-open-cmp-err',
                            label: 'Open Complaints Page',
                            type: 'navigate',
                            targetRoute: '/student/complaints?new=1',
                        },
                    ],
                    nextContext: { lastIntent: 'complaint_issue_guidance', pendingConfirmation: null },
                };
            }
        }
        if (isConfirm && actionType === 'create_room_change') {
            try {
                const created = submitRoomChangeFromAssistant(user, draftPayload);
                return {
                    intent: 'room_change_status',
                    content: `Room-change request **${created.requestCode}** has been submitted to your hostel warden!\n\n• **Current Room:** ${created.currentRoomNumber} (${created.currentHostelName})\n• **Preference:** ${created.preferredRoomNumber ? `Room ${created.preferredRoomNumber}` : created.preferredRoomType ?? 'Any available compatible room'}\n• **Status:** Pending Review`,
                    card: {
                        kind: 'room_changes',
                        title: `Submitted Request ${created.requestCode}`,
                        items: [{ ...created }],
                    },
                    actions: [
                        { id: 'act-room-pg', label: 'Open My Room', type: 'navigate', targetRoute: '/student/room' },
                    ],
                    suggestedFollowUps: ['Check my room change status', 'Show available rooms'],
                    nextContext: { lastIntent: 'room_change_status', pendingConfirmation: null },
                };
            }
            catch (err) {
                return {
                    intent: 'room_change_guidance',
                    content: `Could not submit the room-change request: ${err instanceof Error ? err.message : 'Validation error'}.`,
                    actions: [{ id: 'act-room-pg', label: 'Open My Room', type: 'navigate', targetRoute: '/student/room' }],
                    nextContext: { lastIntent: 'room_change_guidance', pendingConfirmation: null },
                };
            }
        }
        if (isConfirm && actionType === 'create_visitor') {
            try {
                const created = submitVisitorFromAssistant(user, draftPayload);
                return {
                    intent: 'visitor_status',
                    content: `Visitor request **${created.visitorCode}** has been registered for **${created.visitorName}** on **${created.visitDate}** (${created.timeSlot}).\n\nYour hostel warden will review and issue the gate pass shortly.`,
                    card: {
                        kind: 'visitors',
                        title: `Registered Visitor ${created.visitorCode}`,
                        items: [
                            {
                                visitorCode: created.visitorCode,
                                visitorName: created.visitorName,
                                relationship: created.relationship,
                                visitDate: created.visitDate,
                                timeSlot: created.timeSlot,
                                status: created.status,
                            },
                        ],
                    },
                    actions: [{ id: 'act-vis-pg', label: 'View Visitor Passes', type: 'navigate', targetRoute: '/student/visitors' }],
                    suggestedFollowUps: ['Check my visitor passes', "What is today's mess menu?"],
                    nextContext: { lastIntent: 'visitor_status', pendingConfirmation: null },
                };
            }
            catch (err) {
                return {
                    intent: 'visitor_guidance',
                    content: `Could not register that visitor pass: ${err instanceof Error ? err.message : 'Validation error'}. You can also review and submit on the Visitors page.`,
                    actions: [{ id: 'act-vis-pg', label: 'Open Visitor Form', type: 'navigate', targetRoute: '/student/visitors' }],
                    nextContext: { lastIntent: 'visitor_guidance', pendingConfirmation: null },
                };
            }
        }
        if (isConfirm && actionType === 'create_mess_feedback') {
            try {
                const created = submitMessFeedbackFromAssistant(user, draftPayload);
                return {
                    intent: 'mess_feedback_guidance',
                    content: `Thank you! Your **${created.rating}/5** rating for **${created.mealType}** (${created.date}) has been recorded for **${created.messHallName}**.`,
                    actions: [{ id: 'act-mess-pg', label: 'Open Mess Portal', type: 'navigate', targetRoute: '/student/mess-menu' }],
                    suggestedFollowUps: ["What is today's dinner?", 'Show mess timings'],
                    nextContext: { lastIntent: 'mess_menu', pendingConfirmation: null },
                };
            }
            catch (err) {
                return {
                    intent: 'mess_feedback_guidance',
                    content: `Could not submit meal feedback: ${err instanceof Error ? err.message : 'Validation error'}.`,
                    actions: [{ id: 'act-mess-pg', label: 'Open Mess Portal', type: 'navigate', targetRoute: '/student/mess-menu' }],
                    nextContext: { lastIntent: 'mess_feedback_guidance', pendingConfirmation: null },
                };
            }
        }
    }
    // 1. Contextual Follow-Ups (based on previous turn)
    if (prevContext.lastIntent === 'roommates_info' ||
        prevContext.lastIntent === 'room_info') {
        if (/\b(their|his|her|roommate'?s?)\s*(branch|course|program|department|year|bed|details)\b/.test(text) ||
            /^(branch|course|program|year|bed)\??$/.test(text)) {
            const { roommates, roomNumber, hostelName } = getMyRoommates(user);
            if (roommates.length === 0) {
                return {
                    intent: 'roommates_info',
                    content: `You don't currently have a roommate assigned in Room ${roomNumber} (${hostelName}).`,
                    actions: [{ id: 'act-room', label: 'View My Room', type: 'navigate', targetRoute: '/student/room' }],
                    nextContext: { lastIntent: 'roommates_info' },
                };
            }
            const lines = roommates.map((m) => `• **${m.fullName}** (${m.registrationNumber}) — ${m.program}, Year ${m.yearOfStudy} (${m.bedNumber})`);
            return {
                intent: 'roommates_info',
                content: `Here are the academic and bed details for your roommate${roommates.length > 1 ? 's' : ''} in Room ${roomNumber}:\n\n${lines.join('\n')}`,
                card: {
                    kind: 'roommates',
                    title: `Roommate Details • Room ${roomNumber}`,
                    items: roommates.map((m) => ({ ...m })),
                },
                actions: [{ id: 'act-room', label: 'View My Room', type: 'navigate', targetRoute: '/student/room' }],
                nextContext: { lastIntent: 'roommates_info' },
            };
        }
    }
    const mentionsOtherDomain = /\b(announcement|announcements|notice|notices|visitor|visitors|guest|complaint|complaints|ticket|tickets|leave|outpass|roommate|room change|profile|notification|notifications|rule|rules)\b/.test(text);
    if (!mentionsOtherDomain &&
        (prevContext.lastIntent === 'mess_menu' || prevContext.lastIntent === 'mess_timings')) {
        const asksTimingOrWeekly = /\b(timing|timings|when is|what time|when are|served|weekly|week menu|full menu)\b/.test(text);
        const isShortFollowUp = !asksTimingOrWeekly &&
            text.length < 45 &&
            (Boolean(mealEntity) || Boolean(dayEntity) || /\b(what about|how about|and)\b/.test(text));
        if (isShortFollowUp && (mealEntity || dayEntity)) {
            const targetDay = dayEntity ?? prevContext.lastEntity?.day;
            const isFullDayAsk = /\bfull\b.*\bmenu\b/.test(text);
            const targetMeal = isFullDayAsk ? undefined : mealEntity ?? prevContext.lastEntity?.mealType;
            return handleMessMenuQuery(user, targetDay, targetMeal);
        }
    }
    if ((prevContext.lastIntent === 'complaints_list' ||
        prevContext.lastIntent === 'complaint_detail') &&
        !/\b(leave|outpass|visitor|visitors|room change|announcement|announcements|notice)\b/.test(text)) {
        if (/\b(pending|active|open|in progress|unresolved)\b/.test(text) && text.length < 55) {
            return handleComplaintsQuery(user, true);
        }
    }
    if (prevContext.lastIntent === 'announcements' &&
        !/\b(complaint|complaints|ticket|leave|outpass|visitor|visitors)\b/.test(text)) {
        if (/\b(important|urgent|pinned|priority)\b/.test(text) && text.length < 50) {
            return handleAnnouncementsQuery(user, true, annCategory);
        }
        if (annCategory && text.length < 50) {
            return handleAnnouncementsQuery(user, false, annCategory);
        }
    }
    if (prevContext.lastIntent === 'leave_status' &&
        /\b(how do i|how to|apply|submit new|create new|want to apply|need to apply|process)\b/.test(text) &&
        !/\b(show|check|status|list|my leave|my outpass)\b/.test(text)) {
        return handleLeaveGuidance();
    }
    if (prevContext.lastIntent === 'visitor_status' &&
        /\b(how do i|how to|register|new|add|process)\b/.test(text) &&
        !/\b(show|check|status|list|my visitor)\b/.test(text)) {
        return handleVisitorGuidance();
    }
    // 2. Greetings, Thanks, Farewell
    if (/^(hi|hello|hey|good morning|good afternoon|good evening|hola|namaste)[\s!.,?]*$/i.test(text)) {
        return {
            intent: 'greeting',
            content: `Hi ${firstName}! 👋 I'm **VITStay Assistant**, your smart hostel companion. Ask me about your room, roommates, today's mess menu, complaints, outpasses, visitors, or hostel announcements.`,
            suggestedFollowUps: [
                "What is today's mess menu?",
                'Show my room details',
                'Show my pending complaints',
                'Any hostel announcements?',
            ],
            nextContext: { lastIntent: 'greeting' },
        };
    }
    if (/\b(thank you|thanks|thx|appreciate it)\b/.test(text)) {
        return {
            intent: 'thanks',
            content: `You're welcome, ${firstName}! Let me know anytime you need help with hostel information or services.`,
            suggestedFollowUps: ["What is today's lunch?", 'Check my leave status', 'View hostel services'],
            nextContext: { lastIntent: 'thanks' },
        };
    }
    if (/^(bye|goodbye|see you|take care)[\s!.,]*$/i.test(text)) {
        return {
            intent: 'farewell',
            content: `Goodbye, ${firstName}! Have a great day on campus.`,
            nextContext: { lastIntent: 'farewell' },
        };
    }
    // 3. Specific Complaint Ticket Lookup
    if (ticketMatch) {
        const code = ticketMatch[1].toUpperCase();
        const cmp = getComplaintByCodeOrId(user, code);
        if (!cmp) {
            return {
                intent: 'complaint_detail',
                content: `I couldn't find complaint **${code}** under your student account. Note that for privacy, I can only look up tickets you submitted.`,
                actions: [
                    {
                        id: 'act-complaints',
                        label: 'View My Complaints',
                        type: 'navigate',
                        targetRoute: '/student/complaints',
                    },
                ],
                nextContext: { lastIntent: 'complaint_detail', lastEntity: { ticketCode: code } },
            };
        }
        return {
            intent: 'complaint_detail',
            content: `Here are the details for **${cmp.ticketCode}** (${cmp.title}):\n\n• **Category:** ${cmp.category}\n• **Priority:** ${formatStatus(cmp.priority)}\n• **Status:** ${formatStatus(cmp.status)}\n• **Assigned To:** ${cmp.assignedStaffName || 'Pending assignment'}\n• **Description:** ${cmp.description}`,
            card: {
                kind: 'complaints',
                title: `Ticket ${cmp.ticketCode}`,
                items: [
                    {
                        ticketCode: cmp.ticketCode,
                        title: cmp.title,
                        category: cmp.category,
                        priority: cmp.priority,
                        status: cmp.status,
                        assignedStaffName: cmp.assignedStaffName,
                        updatedAt: cmp.updatedAt,
                    },
                ],
            },
            actions: [
                {
                    id: 'act-complaints',
                    label: 'View My Complaints',
                    type: 'navigate',
                    targetRoute: '/student/complaints',
                },
            ],
            suggestedFollowUps: ['Show all my complaints', 'Which complaints are pending?'],
            nextContext: { lastIntent: 'complaint_detail', lastEntity: { ticketCode: cmp.ticketCode } },
        };
    }
    // 4. Roommates
    if (/\b(roommate|roommates|room mate|sharing my room|who lives with me)\b/.test(text)) {
        const { roommates, roomNumber, hostelName } = getMyRoommates(user);
        if (roommates.length === 0) {
            return {
                intent: 'roommates_info',
                content: `You currently have no roommates assigned in Room **${roomNumber}** (${hostelName}).`,
                actions: [
                    { id: 'act-room', label: 'View My Room', type: 'navigate', targetRoute: '/student/room' },
                ],
                nextContext: { lastIntent: 'roommates_info' },
            };
        }
        const summary = roommates
            .map((m) => `• **${m.fullName}** (${m.registrationNumber}) — ${m.bedNumber}, ${m.program} (Year ${m.yearOfStudy})`)
            .join('\n');
        return {
            intent: 'roommates_info',
            content: `Your roommate${roommates.length > 1 ? 's' : ''} in **Room ${roomNumber}** (${hostelName}):\n\n${summary}`,
            card: {
                kind: 'roommates',
                title: `Roommate Preview • Room ${roomNumber}`,
                items: roommates.map((m) => ({ ...m })),
            },
            actions: [
                { id: 'act-room', label: 'View My Room', type: 'navigate', targetRoute: '/student/room' },
            ],
            suggestedFollowUps: ["What's their branch?", 'Show my room details'],
            nextContext: { lastIntent: 'roommates_info' },
        };
    }
    // 4.5. Room-Change Requests & Available Rooms Lookup
    if (/\b(room change|change room|change my room|room transfer|switch room|available rooms|vacant rooms)\b/.test(text)) {
        const wantsSubmit = /\b(request|apply|submit|want|need|prefer|switch|move)\b/.test(text) &&
            !/\b(status|track|check|existing|my request|show|how)\b/.test(text);
        if (wantsSubmit) {
            return handleRoomChangeDraft(user, rawMessage);
        }
        const requests = getMyRoomChangeRequestsTool(user);
        const available = getAvailableRoomsForStudentTool(user);
        if (/\b(available|vacant)\b/.test(text)) {
            const lines = available
                .slice(0, 5)
                .map((r) => `• **Room ${r.roomNumber}** (${r.hostelName} • ${r.type}) — **${r.availableBeds} bed(s) free** (Floor ${r.floor})`);
            return {
                intent: 'room_change_status',
                content: available.length > 0
                    ? `Here are the available compatible rooms right now:\n\n${lines.join('\n')}`
                    : 'There are currently no vacant compatible rooms open for immediate transfer.',
                actions: [
                    { id: 'act-room-pg', label: 'Request Room Change', type: 'navigate', targetRoute: '/student/room' },
                ],
                suggestedFollowUps: ['Request a room change to Single AC', 'Check my room change status'],
                nextContext: { lastIntent: 'room_change_status' },
            };
        }
        const lines = requests.map((r) => `• **${r.requestCode}** (${r.currentRoomNumber}${r.preferredRoomNumber ? ` → ${r.preferredRoomNumber}` : ''}) — **${formatStatus(r.status)}**`);
        return {
            intent: 'room_change_status',
            content: requests.length > 0
                ? `Your room-change requests (${requests.length}):\n\n${lines.join('\n')}\n\nThere are currently **${available.length} compatible room(s)** with open beds.`
                : `You have no room-change requests on file. There are **${available.length} compatible room(s)** currently available if you'd like to request a transfer.`,
            card: requests.length > 0
                ? {
                    kind: 'room_changes',
                    title: 'Your Room-Change Requests',
                    items: requests.map((r) => ({ ...r })),
                }
                : undefined,
            actions: [
                { id: 'act-room-pg', label: 'Manage on My Room', type: 'navigate', targetRoute: '/student/room' },
            ],
            suggestedFollowUps: ['Show available rooms', 'Request a room change'],
            nextContext: { lastIntent: 'room_change_status' },
        };
    }
    // 5. Room Information (only when not reporting a room maintenance issue)
    const isMaintenanceProblemReport = Boolean(issueCategory &&
        /\b(not working|broken|leaking|leak|slow|problem|issue|fault|damaged|tripping|flickering|stopped|loose|clogged|choked|dirty|what should i do)\b/.test(text));
    if (!isMaintenanceProblemReport &&
        !/\b(service|services|rule|rules|announcement|announcements|notice|notices)\b/.test(text) &&
        /\b(my room|what room|which room|room details|room number|room assignment|assigned room|assigned to|room am i|what hostel|which hostel|hostel name|my block|my bed|my floor|room capacity)\b/.test(text)) {
        const roomData = getMyRoomDetails(user);
        const { hostel, buildingName, room, assignedBed, roommates } = roomData;
        const roommateLine = roommates.length > 0
            ? `Your roommate${roommates.length > 1 ? 's' : ''}: ${roommates
                .map((m) => `${m.fullName} (${m.registrationNumber}, ${m.bedNumber})`)
                .join(', ')}.`
            : 'You currently occupy this room individually.';
        return {
            intent: 'room_info',
            content: `You're currently assigned to:\n\n🏠 **Hostel:** ${hostel.name} (${buildingName})\n🚪 **Room:** ${room.roomNumber} (${room.type})\n🛏️ **Bed:** ${assignedBed} (${room.occupiedCount}/${room.capacity} beds occupied)\n📍 **Floor:** Floor ${room.floor}\n\n${roommateLine}`,
            card: {
                kind: 'room',
                title: `Room ${room.roomNumber} • ${hostel.code}`,
                subtitle: `${hostel.name} (${buildingName})`,
                items: [
                    {
                        hostelName: hostel.name,
                        buildingName,
                        roomNumber: room.roomNumber,
                        floor: room.floor,
                        type: room.type,
                        assignedBed,
                        occupancy: `${room.occupiedCount}/${room.capacity}`,
                        status: room.status,
                        amenities: room.amenities,
                    },
                ],
            },
            actions: [
                { id: 'act-room', label: 'View My Room', type: 'navigate', targetRoute: '/student/room' },
            ],
            suggestedFollowUps: ['Who is my roommate?', "What is today's mess menu?"],
            nextContext: { lastIntent: 'room_info' },
        };
    }
    // 6. Mess Timings
    if (/\b(mess timing|mess timings|meal timing|meal timings|when is|what time is|when are|served)\b/.test(text) &&
        /\b(breakfast|lunch|snacks|dinner|mess|food|dining|meals)\b/.test(text)) {
        const { messHallName, timings } = getMealTimings(user);
        if (mealEntity) {
            const target = timings.find((t) => t.mealType.toLowerCase() === mealEntity.toLowerCase() ||
                (mealEntity === 'Snacks' && t.mealType === 'Snacks'));
            if (target) {
                return {
                    intent: 'mess_timings',
                    content: `At **${messHallName}**, **${target.mealType === 'Snacks' ? 'Evening Snacks' : target.mealType}** is served from **${target.timing}**.`,
                    actions: [
                        { id: 'act-mess', label: 'View Mess Menu', type: 'navigate', targetRoute: '/student/mess-menu' },
                    ],
                    suggestedFollowUps: [`What is on today's ${mealEntity.toLowerCase()} menu?`, 'Show all mess timings'],
                    nextContext: { lastIntent: 'mess_timings', lastEntity: { mealType: mealEntity } },
                };
            }
        }
        const list = timings
            .map((t) => `• **${t.mealType === 'Snacks' ? 'Evening Snacks' : t.mealType}:** ${t.timing}`)
            .join('\n');
        return {
            intent: 'mess_timings',
            content: `Standard dining hours at **${messHallName}**:\n\n${list}`,
            actions: [
                { id: 'act-mess', label: 'View Mess Menu', type: 'navigate', targetRoute: '/student/mess-menu' },
            ],
            suggestedFollowUps: ["What is today's menu?", "What's for dinner?"],
            nextContext: { lastIntent: 'mess_timings' },
        };
    }
    // 7. Weekly Mess Menu
    if (/\b(weekly menu|week menu|full menu|all days)\b/.test(text)) {
        const weekly = getWeeklyMessMenu(user);
        const summary = weekly.weeklyMenu
            .map((d) => {
            const lunch = d.meals.find((m) => m.mealType === 'Lunch')?.items.slice(0, 3).join(', ');
            return `• **${d.day}${d.day === weekly.todayDay ? ' (Today)' : ''}:** Lunch includes ${lunch}...`;
        })
            .join('\n');
        return {
            intent: 'mess_menu',
            content: `Here's a quick overview of the **7-day Mess Menu** for **${weekly.messHallName}**:\n\n${summary}\n\nOpen the Mess Menu page or ask me for a specific day (for example, *"What is Friday's menu?"*).`,
            actions: [
                { id: 'act-mess', label: 'View Full Mess Menu', type: 'navigate', targetRoute: '/student/mess-menu' },
            ],
            suggestedFollowUps: ["What is today's menu?", "What is Friday's lunch?"],
            nextContext: { lastIntent: 'mess_menu', lastEntity: { day: weekly.todayDay } },
        };
    }
    // 7.5. Mess Feedback Draft & Guidance
    if (/\b(rate|rating|feedback|review|comment)\b/.test(text) &&
        /\b(mess|breakfast|lunch|snacks|dinner|food|meal)\b/.test(text)) {
        if (/\b(how do i|how to|show|view|check|list|can i)\b/.test(text)) {
            return {
                intent: 'mess_feedback_guidance',
                content: 'You can submit meal ratings and feedback right here in chat or on the **Mess Menu** page:\n\n• Example in chat: *"Rate lunch 5/5 — paneer and dal were fresh today"* or *"Submit mess feedback for dinner 4 stars"*.\n• Or open the **Mess Menu** page to rate any meal and see dining feedback.',
                actions: [
                    { id: 'act-mess-pg', label: 'Open Mess Portal', type: 'navigate', targetRoute: '/student/mess-menu' },
                ],
                suggestedFollowUps: ['Rate today lunch 5/5 — food was great', "What is today's menu?"],
                nextContext: { lastIntent: 'mess_feedback_guidance' },
            };
        }
        return handleMessFeedbackDraft(user, rawMessage, mealEntity);
    }
    // 7.6. Mess Item Search ("when do we have biryani", "search menu for paneer")
    const messSearchMatch = text.match(/(?:when\s+(?:do\s+we\s+have|is)|search\s+(?:mess\s+)?menu\s+for|find\s+(?:in\s+mess\s+)?|do\s+we\s+have)\s+([a-z\s]{3,30})/i);
    if (messSearchMatch &&
        (/\b(mess|menu|food|meal|biryani|dosa|paneer|idli|paratha|samosa|halwa|rajma|chole|jain|egg)\b/.test(text) ||
            text.includes('mess'))) {
        const keyword = messSearchMatch[1]
            .replace(/\b(in\s+mess|on\s+menu|today|tomorrow|this\s+week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi, '')
            .trim();
        if (keyword.length >= 3) {
            const res = searchMessItemsTool(user, keyword);
            if (res.searchMatches.length === 0) {
                return {
                    intent: 'mess_search',
                    content: `I searched the weekly published menu at **${res.messHallName}** for **"${keyword}"**, but didn't find an exact match.\n\n*${res.allergenNotice}*`,
                    actions: [{ id: 'act-mess', label: 'Browse Weekly Menu', type: 'navigate', targetRoute: '/student/mess-menu' }],
                    nextContext: { lastIntent: 'mess_search' },
                };
            }
            const lines = res.searchMatches
                .slice(0, 6)
                .map((m) => `• **${m.day} • ${m.mealType}** (${m.timing}): ${m.items.join(', ')}`);
            return {
                intent: 'mess_search',
                content: `Found **"${keyword}"** on the weekly menu at **${res.messHallName}**:\n\n${lines.join('\n')}\n\n*${res.allergenNotice}*`,
                actions: [{ id: 'act-mess', label: 'Open Mess Portal', type: 'navigate', targetRoute: '/student/mess-menu' }],
                suggestedFollowUps: ["What is today's menu?", 'Show mess timings'],
                nextContext: { lastIntent: 'mess_search' },
            };
        }
    }
    // 8. Today's / Specific Day / Specific Meal Mess Menu
    if (/\b(mess|menu|food|meal|breakfast|lunch|dinner|snacks|eating|dining)\b/.test(text)) {
        const isFullDayMenuAsk = /\bfull\b.*\bmenu\b/.test(text) && Boolean(dayEntity);
        return handleMessMenuQuery(user, dayEntity, isFullDayMenuAsk ? undefined : mealEntity);
    }
    // 9. Maintenance Announcements ("Is there any maintenance work happening in my hostel?")
    if (/\b(maintenance work|scheduled maintenance|repair work|wifi upgrade|any maintenance)\b/.test(text) && /\b(hostel|block|happening|scheduled|notice|announcement)\b/.test(text)) {
        return handleAnnouncementsQuery(user, false, 'Maintenance');
    }
    // 10. Complaint / Maintenance Issue Creation & Guidance
    if (/\b(how do i|how to)\s*(submit|report|raise|file|create).*?(complaint|maintenance|issue|ticket)\b/.test(text)) {
        const guidance = getHostelGuidance('maintenance');
        return {
            intent: 'complaint_issue_guidance',
            content: `**${guidance.title}**\n${guidance.summary}\n\n${guidance.points
                .map((p) => `• ${p}`)
                .join('\n')}`,
            actions: [
                {
                    id: 'act-open-new-cmp',
                    label: 'Open Complaint Form',
                    type: 'navigate',
                    targetRoute: '/student/complaints?new=1',
                },
            ],
            suggestedFollowUps: ['My bathroom tap is leaking', 'Show my pending complaints'],
            nextContext: { lastIntent: 'complaint_issue_guidance' },
        };
    }
    if ((issueCategory &&
        /\b(not working|broken|leaking|leak|slow|problem|issue|fault|damaged|tripping|flickering|stopped|loose|clogged|choked|dirty)\b/.test(text) &&
        !/\b(is my|resolved|status|what happened)\b/.test(text)) ||
        /\b(report|submit|file|raise|create)\s*(a|new)?\s*(maintenance|electrical|plumbing|wifi|furniture|cleaning|security)?\s*(complaint|ticket|issue)\b/.test(text)) {
        return handleMaintenanceIssueDraft(user, rawMessage, issueCategory);
    }
    // 11. Complaints List / Pending / Longest / Keyword Lookup
    if (/\b(complaint|complaints|ticket|tickets|maintenance)\b/.test(text)) {
        if (/\b(longest|oldest|taking the longest|delayed|overdue)\b/.test(text)) {
            return handleLongestComplaintQuery(user);
        }
        if (/\b(is my|resolved|status of my)\b/.test(text) && issueCategory) {
            return handleCategoryComplaintLookup(user, issueCategory);
        }
        const pendingOnly = /\b(pending|active|open|unresolved|in progress)\b/.test(text);
        return handleComplaintsQuery(user, pendingOnly);
    }
    // 12. Leave / Outpass Guidance ("I need to go home this weekend. How do I apply...")
    if (/\b(how do i|how to|want to|need to|apply for|submit|request)\b/.test(text) &&
        /\b(leave|outpass|go home|home visit|out pass)\b/.test(text)) {
        return handleLeaveGuidance();
    }
    // 13. Leave / Outpass Status
    if (/\b(leave|outpass|out pass|outpasses)\b/.test(text)) {
        const leaves = getMyLeaveRequests(user);
        if (leaves.length === 0) {
            return {
                intent: 'leave_status',
                content: 'You have no leave or outpass requests on file right now.',
                actions: [
                    {
                        id: 'act-leave',
                        label: 'View Leave / Outpass',
                        type: 'navigate',
                        targetRoute: '/student/leave-outpass',
                    },
                ],
                suggestedFollowUps: ['How do I apply for leave?'],
                nextContext: { lastIntent: 'leave_status' },
            };
        }
        const lines = leaves.map((l) => `• **${l.requestCode}** (${l.leaveType} to ${l.destination}) — **${formatStatus(l.status)}** (${l.fromDate} to ${l.toDate})`);
        return {
            intent: 'leave_status',
            content: `Here is your Leave / Outpass summary (${leaves.length} total):\n\n${lines.join('\n')}`,
            card: {
                kind: 'leaves',
                title: 'Your Leave & Outpass Requests',
                items: leaves.map((l) => ({
                    requestCode: l.requestCode,
                    leaveType: l.leaveType,
                    destination: l.destination,
                    fromDate: l.fromDate,
                    toDate: l.toDate,
                    status: l.status,
                    wardenRemarks: l.wardenRemarks,
                })),
            },
            actions: [
                {
                    id: 'act-leave',
                    label: 'View Leave / Outpass',
                    type: 'navigate',
                    targetRoute: '/student/leave-outpass',
                },
            ],
            suggestedFollowUps: ['How do I apply for leave?', 'Show my visitor status'],
            nextContext: { lastIntent: 'leave_status' },
        };
    }
    // 14. Visitor Registration Action Draft vs Guidance
    if (/\b(how do i|how to)\b/.test(text) &&
        /\b(visitor|visitors|guest|parents)\b/.test(text)) {
        return handleVisitorGuidance();
    }
    if (/\b(register|add|invite|schedule|create|book)\b/.test(text) &&
        /\b(visitor|visitors|guest|mother|father|parent|sister|brother|friend)\b/.test(text)) {
        return handleVisitorDraft(user, rawMessage);
    }
    // 15. Visitor Status
    if (/\b(visitor|visitors|guest|guests)\b/.test(text)) {
        const visitors = getMyVisitorRequests(user);
        if (visitors.length === 0) {
            return {
                intent: 'visitor_status',
                content: 'No visitor requests were found under your student account.',
                actions: [
                    {
                        id: 'act-visitors',
                        label: 'View Visitors',
                        type: 'navigate',
                        targetRoute: '/student/visitors',
                    },
                ],
                suggestedFollowUps: ['How do I register a visitor?'],
                nextContext: { lastIntent: 'visitor_status' },
            };
        }
        const lines = visitors.map((v) => `• **${v.visitorCode}** — **${v.visitorName}** (${v.relationship}) on ${v.visitDate} (${v.timeSlot}): **${formatStatus(v.status)}**`);
        return {
            intent: 'visitor_status',
            content: `Here are your visitor requests (${visitors.length} total):\n\n${lines.join('\n')}`,
            card: {
                kind: 'visitors',
                title: 'Your Visitor Passes',
                items: visitors.map((v) => ({
                    visitorCode: v.visitorCode,
                    visitorName: v.visitorName,
                    relationship: v.relationship,
                    visitDate: v.visitDate,
                    timeSlot: v.timeSlot,
                    status: v.status,
                    approvalDetails: v.approvalDetails,
                })),
            },
            actions: [
                {
                    id: 'act-visitors',
                    label: 'View Visitors',
                    type: 'navigate',
                    targetRoute: '/student/visitors',
                },
            ],
            suggestedFollowUps: ['How do I register a visitor?', 'Show my leave requests'],
            nextContext: { lastIntent: 'visitor_status' },
        };
    }
    // 16. Announcements
    if (/\b(announcement|announcements|notice|notices|news|updates|alerts)\b/.test(text)) {
        const importantOnly = /\b(important|urgent|pinned|priority)\b/.test(text);
        return handleAnnouncementsQuery(user, importantOnly, annCategory);
    }
    // 17. Notifications
    if (/\b(notification|notifications|unread)\b/.test(text)) {
        const notifs = getMyNotificationsTool(user);
        const unread = notifs.filter((n) => !n.read);
        if (notifs.length === 0) {
            return {
                intent: 'notifications_info',
                content: 'You have no notifications right now.',
                nextContext: { lastIntent: 'notifications_info' },
            };
        }
        const list = notifs
            .slice(0, 4)
            .map((n) => `• ${n.read ? '[Read]' : '**[Unread]**'} **${n.title}** — ${n.message}`)
            .join('\n');
        return {
            intent: 'notifications_info',
            content: `You have **${unread.length} unread** notification${unread.length === 1 ? '' : 's'} (${notifs.length} total):\n\n${list}`,
            nextContext: { lastIntent: 'notifications_info' },
        };
    }
    // 18. Student Profile
    if (/\b(my profile|student id|registration number|my phone|guardian|emergency contact)\b/.test(text)) {
        const profile = getMyStudentProfile(user);
        const { student, hostel, room } = profile;
        return {
            intent: 'profile_info',
            content: `Here is your verified student profile:\n\n• **Name:** ${student.fullName} (${student.registrationNumber})\n• **Program:** ${student.program} (Year ${student.yearOfStudy})\n• **Hostel & Room:** ${hostel.name}, Room ${room.roomNumber} (${student.bedNumber})\n• **Phone:** ${student.phone}\n• **Emergency Contact:** ${student.guardianName} (${student.guardianPhone})`,
            card: {
                kind: 'profile',
                title: `${student.fullName} • ${student.registrationNumber}`,
                items: [
                    {
                        fullName: student.fullName,
                        registrationNumber: student.registrationNumber,
                        email: student.email,
                        phone: student.phone,
                        program: student.program,
                        hostelName: hostel.name,
                        roomNumber: room.roomNumber,
                        feeStatus: student.feeStatus,
                    },
                ],
            },
            actions: [
                { id: 'act-profile', label: 'View My Profile', type: 'navigate', targetRoute: '/student/profile' },
            ],
            nextContext: { lastIntent: 'profile_info' },
        };
    }
    // 19. Hostel Rules
    if (/\b(hostel rule|hostel rules|curfew|rules|regulations|policy|guidelines)\b/.test(text)) {
        const guidance = getHostelGuidance('rules');
        return {
            intent: 'hostel_rules',
            content: `**${guidance.title}**\n${guidance.summary}\n\n${guidance.points.map((p) => `• ${p}`).join('\n')}`,
            actions: [
                {
                    id: 'act-ann',
                    label: 'View Announcements',
                    type: 'navigate',
                    targetRoute: '/student/announcements',
                },
            ],
            suggestedFollowUps: ['What services are available in VITStay?', 'Any important announcements?'],
            nextContext: { lastIntent: 'hostel_rules' },
        };
    }
    // 20. Hostel Services & General Help
    if (/\b(service|services|what can you do|help|features|vitstay|how to use|contact)\b/.test(text)) {
        const services = getAvailableHostelServices();
        return {
            intent: 'hostel_services',
            content: `Here are the services available in the **VITStay Student Portal**:\n\n${services
                .map((s) => `• **${s.name}** (${s.status}) — ${s.description}`)
                .join('\n')}`,
            card: {
                kind: 'services',
                title: 'Available VITStay Student Services',
                items: services,
            },
            actions: [
                { id: 'act-room', label: 'View My Room', type: 'navigate', targetRoute: '/student/room' },
                { id: 'act-mess', label: 'View Mess Menu', type: 'navigate', targetRoute: '/student/mess-menu' },
            ],
            suggestedFollowUps: ['Show my room details', "What is today's menu?", 'Show my pending complaints'],
            nextContext: { lastIntent: 'hostel_services' },
        };
    }
    // 21. Unknown / Clarification Fallback
    return {
        intent: 'unknown',
        content: "I'm not completely sure what you're asking. I can help with your **room & roommates**, **mess menu & timings**, **complaints**, **leave/outpass status**, **visitors**, **announcements**, and **hostel services**. Could you rephrase or pick one of the suggestions below?",
        suggestedFollowUps: [
            "What is today's lunch?",
            'Show my room details',
            'Show my pending complaints',
            'Are there any announcements?',
        ],
        nextContext: prevContext,
    };
}
function handleMessMenuQuery(user, dayName, mealType) {
    const menuData = dayName ? getMessMenuForDay(user, dayName) : { ...getTodayMessMenu(user), isToday: true };
    if (menuData.meals.length === 0) {
        return {
            intent: 'mess_menu',
            content: menuData.requestedUnavailable
                ? `The mess menu for **${menuData.day}** is currently not published yet. Please check back later or browse published days on the Mess Menu page.`
                : `No published meals are currently available for **${menuData.day}** at **${menuData.messHallName}**.`,
            actions: [
                { id: 'act-mess', label: 'View Mess Menu', type: 'navigate', targetRoute: '/student/mess-menu' },
            ],
            suggestedFollowUps: ['Show mess timings', 'View weekly menu'],
            nextContext: { lastIntent: 'mess_menu', lastEntity: { day: menuData.day } },
        };
    }
    if (mealType) {
        const meal = menuData.meals.find((m) => m.mealType === mealType);
        if (!meal) {
            return {
                intent: 'mess_menu',
                content: `I couldn't find ${mealType} listed for ${menuData.day}.`,
                actions: [
                    { id: 'act-mess', label: 'View Mess Menu', type: 'navigate', targetRoute: '/student/mess-menu' },
                ],
                nextContext: { lastIntent: 'mess_menu', lastEntity: { day: menuData.day } },
            };
        }
        const label = meal.mealType === 'Snacks' ? 'Evening Snacks' : meal.mealType;
        return {
            intent: 'mess_menu',
            content: `**${menuData.day}'s ${label}** (${meal.timing}) at **${menuData.messHallName}**:\n\n• ${meal.items.join('\n• ')}`,
            card: {
                kind: 'mess',
                title: `${menuData.day} • ${label}`,
                subtitle: `${menuData.messHallName} (${meal.timing})`,
                items: [{ ...meal }],
            },
            actions: [
                { id: 'act-mess', label: 'View Mess Menu', type: 'navigate', targetRoute: '/student/mess-menu' },
            ],
            suggestedFollowUps: [
                mealType !== 'Dinner' ? 'What about dinner?' : 'What about lunch?',
                mealType !== 'Breakfast' ? 'What about breakfast?' : 'What about snacks?',
                `Show full ${menuData.day} menu`,
            ],
            nextContext: { lastIntent: 'mess_menu', lastEntity: { day: menuData.day, mealType } },
        };
    }
    const emojiMap = {
        Breakfast: '🍳',
        Lunch: '🍛',
        Snacks: '☕',
        Dinner: '🍽️',
    };
    const lines = menuData.meals.map((m) => `${emojiMap[m.mealType] || '•'} **${m.mealType === 'Snacks' ? 'Evening Snacks' : m.mealType}** (${m.timing}) — ${m.items.join(', ')}`);
    return {
        intent: 'mess_menu',
        content: `Here's **${menuData.isToday ? "today's" : `${menuData.day}'s`} mess menu** (${menuData.day}) at **${menuData.messHallName}**:\n\n${lines.join('\n')}`,
        card: {
            kind: 'mess',
            title: `${menuData.day} Mess Menu`,
            subtitle: menuData.messHallName,
            items: menuData.meals.map((m) => ({ ...m })),
        },
        actions: [
            { id: 'act-mess', label: 'View Mess Menu', type: 'navigate', targetRoute: '/student/mess-menu' },
        ],
        suggestedFollowUps: ['What about dinner?', 'When is breakfast served?', 'Show tomorrow menu'],
        nextContext: { lastIntent: 'mess_menu', lastEntity: { day: menuData.day } },
    };
}
function handleComplaintsQuery(user, pendingOnly) {
    const all = getMyComplaints(user);
    const active = getPendingComplaints(user);
    const list = pendingOnly ? active : all;
    if (list.length === 0) {
        return {
            intent: 'complaints_list',
            content: pendingOnly
                ? `Good news — you have **0 pending complaints** right now (${all.length} total resolved/closed).`
                : 'You have not submitted any maintenance complaints yet.',
            actions: [
                {
                    id: 'act-complaints',
                    label: 'View My Complaints',
                    type: 'navigate',
                    targetRoute: '/student/complaints',
                },
            ],
            suggestedFollowUps: ['How do I submit a complaint?'],
            nextContext: { lastIntent: 'complaints_list', lastEntity: { statusFilter: pendingOnly ? 'pending' : 'all' } },
        };
    }
    const lines = list.map((c) => `• **${c.ticketCode}** — ${c.title} (${c.category}, Priority: ${formatStatus(c.priority)}, Status: **${formatStatus(c.status)}**)`);
    return {
        intent: 'complaints_list',
        content: pendingOnly
            ? `You have **${active.length} active/pending complaint${active.length === 1 ? '' : 's'}**:\n\n${lines.join('\n')}`
            : `You have **${all.length} complaint${all.length === 1 ? '' : 's'}** (${active.length} active):\n\n${lines.join('\n')}`,
        card: {
            kind: 'complaints',
            title: pendingOnly ? 'Your Active Complaints' : 'Your Maintenance Complaints',
            items: list.map((c) => ({
                ticketCode: c.ticketCode,
                title: c.title,
                category: c.category,
                priority: c.priority,
                status: c.status,
                assignedStaffName: c.assignedStaffName,
                updatedAt: c.updatedAt,
            })),
        },
        actions: [
            {
                id: 'act-complaints',
                label: 'View My Complaints',
                type: 'navigate',
                targetRoute: '/student/complaints',
            },
        ],
        suggestedFollowUps: pendingOnly
            ? ['Show all my complaints', `Details for ${list[0].ticketCode}`]
            : ['Which one is still pending?', `Details for ${list[0].ticketCode}`],
        nextContext: { lastIntent: 'complaints_list', lastEntity: { statusFilter: pendingOnly ? 'pending' : 'all' } },
    };
}
function handleMaintenanceIssueDraft(user, rawMessage, issueCategory) {
    const category = issueCategory ?? 'Other';
    const cleanIssue = rawMessage.trim().replace(/[.!?]+$/, '');
    const isGenericRequest = /^(report|submit|file|raise|create)\s*(a|new)?\s*(maintenance|electrical|plumbing|wifi|furniture|cleaning|security)?\s*(complaint|ticket|issue)$/i.test(cleanIssue);
    if (isGenericRequest) {
        return {
            intent: 'complaint_issue_guidance',
            content: 'Sure! Tell me briefly what the problem is (for example: *"My bathroom tap is leaking"* or *"Room ceiling fan is not working"*), or open the New Complaint form directly.',
            actions: [
                {
                    id: 'act-new-cmp',
                    label: 'Open Complaint Form',
                    type: 'navigate',
                    targetRoute: '/student/complaints?new=1',
                },
            ],
            suggestedFollowUps: ['My bathroom tap is leaking', 'My room fan is not working'],
            nextContext: { lastIntent: 'complaint_issue_guidance' },
        };
    }
    const roomData = getMyRoomDetails(user);
    const location = `Room ${roomData.room.roomNumber}, ${roomData.hostel.name}`;
    const suggestedPriority = detectSuggestedPriority(rawMessage.toLowerCase());
    const title = cleanIssue.length > 80 ? `${cleanIssue.slice(0, 77)}...` : capitalize(cleanIssue);
    const rawDescription = cleanIssue.length >= 12
        ? `${capitalize(cleanIssue)} (Reported via VITStay Assistant for ${location}).`
        : `${capitalize(cleanIssue)} reported in ${location}. Please inspect and resolve.`;
    const description = rawDescription.slice(0, 1000);
    const payload = {
        title,
        category,
        description,
        location,
        priority: suggestedPriority,
    };
    const editParams = new URLSearchParams({
        new: '1',
        title,
        category,
        priority: suggestedPriority,
        description,
    });
    return {
        intent: 'complaint_issue_guidance',
        content: `I can help you report this **${category}** issue. Here is what I prepared:\n\n• **Issue:** ${title}\n• **Category:** ${category}\n• **Location:** ${location}\n• **Suggested Priority:** ${formatStatus(suggestedPriority)}\n\nWould you like me to submit this complaint now?`,
        card: {
            kind: 'complaint_draft',
            title: 'Complaint Submission Preview',
            subtitle: 'Awaiting your confirmation',
            items: [payload],
        },
        actions: [
            {
                id: 'act-confirm-cmp',
                label: 'Confirm & Submit',
                type: 'query',
                promptText: 'Confirm & Submit',
            },
            {
                id: 'act-edit-cmp',
                label: 'Edit Details',
                type: 'navigate',
                targetRoute: `/student/complaints?${editParams.toString()}`,
            },
            {
                id: 'act-cancel-cmp',
                label: 'Cancel',
                type: 'query',
                promptText: 'Cancel',
            },
        ],
        nextContext: {
            lastIntent: 'complaint_issue_guidance',
            lastEntity: { issueCategory: category },
            pendingConfirmation: {
                actionType: 'create_complaint',
                summary: `${title} (${category})`,
                payload,
            },
        },
    };
}
function handleLongestComplaintQuery(user) {
    const active = getPendingComplaints(user);
    if (active.length === 0) {
        return {
            intent: 'complaints_list',
            content: 'You have no active or overdue complaints right now.',
            actions: [
                {
                    id: 'act-complaints',
                    label: 'View My Complaints',
                    type: 'navigate',
                    targetRoute: '/student/complaints',
                },
            ],
            nextContext: { lastIntent: 'complaints_list' },
        };
    }
    const oldest = [...active].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())[0];
    return {
        intent: 'complaint_detail',
        content: `Your longest-running active complaint is **${oldest.ticketCode}** — *${oldest.title}* (${oldest.category}), submitted on ${oldest.createdAt.slice(0, 10)} and currently **${formatStatus(oldest.status)}**${oldest.isOverdue ? ' (**Overdue vs. demo SLA**)' : ''}.`,
        card: {
            kind: 'complaints',
            title: `Oldest Active Ticket • ${oldest.ticketCode}`,
            items: [
                {
                    ticketCode: oldest.ticketCode,
                    title: oldest.title,
                    category: oldest.category,
                    priority: oldest.priority,
                    status: oldest.status,
                    assignedStaffName: oldest.assignedStaffName,
                    updatedAt: oldest.updatedAt,
                },
            ],
        },
        actions: [
            {
                id: 'act-complaints',
                label: 'View My Complaints',
                type: 'navigate',
                targetRoute: '/student/complaints',
            },
        ],
        nextContext: { lastIntent: 'complaint_detail', lastEntity: { ticketCode: oldest.ticketCode } },
    };
}
function handleCategoryComplaintLookup(user, category) {
    const matches = getMyComplaints(user).filter((c) => c.category === category);
    if (matches.length === 0) {
        return {
            intent: 'complaints_list',
            content: `You don't have any **${category}** complaints under your account.`,
            actions: [
                {
                    id: 'act-complaints',
                    label: 'View My Complaints',
                    type: 'navigate',
                    targetRoute: '/student/complaints',
                },
            ],
            nextContext: { lastIntent: 'complaints_list' },
        };
    }
    const lines = matches.map((c) => `• **${c.ticketCode}** — ${c.title}: **${formatStatus(c.status)}**`);
    return {
        intent: 'complaints_list',
        content: `Here are your **${category}** complaints:\n\n${lines.join('\n')}`,
        card: {
            kind: 'complaints',
            title: `${category} Complaints`,
            items: matches.map((c) => ({
                ticketCode: c.ticketCode,
                title: c.title,
                category: c.category,
                priority: c.priority,
                status: c.status,
                assignedStaffName: c.assignedStaffName,
                updatedAt: c.updatedAt,
            })),
        },
        actions: [
            {
                id: 'act-complaints',
                label: 'View My Complaints',
                type: 'navigate',
                targetRoute: '/student/complaints',
            },
        ],
        nextContext: { lastIntent: 'complaints_list' },
    };
}
function handleLeaveGuidance() {
    const guidance = getHostelGuidance('leave');
    return {
        intent: 'leave_guidance',
        content: `**${guidance.title}**\n${guidance.summary}\n\n${guidance.points
            .map((p) => `• ${p}`)
            .join('\n')}`,
        actions: [
            {
                id: 'act-leave',
                label: 'Apply on Leave / Outpass',
                type: 'navigate',
                targetRoute: '/student/leave-outpass',
            },
        ],
        suggestedFollowUps: ['What is the status of my outpass?', 'Show my profile'],
        nextContext: { lastIntent: 'leave_guidance' },
    };
}
function handleVisitorGuidance() {
    const guidance = getHostelGuidance('visitor');
    const sampleDate = getLocalFutureIsoDate(1);
    return {
        intent: 'visitor_guidance',
        content: `**${guidance.title}**\n${guidance.summary}\n\n${guidance.points
            .map((p) => `• ${p}`)
            .join('\n')}`,
        actions: [
            {
                id: 'act-visitors',
                label: 'Open Visitor Registration',
                type: 'navigate',
                targetRoute: '/student/visitors',
            },
        ],
        suggestedFollowUps: [
            'Has my visitor request been approved?',
            `Register visitor Sanjay Rao (Father, +91 9811199887) on ${sampleDate} from 10:00 to 13:00 for family visit`,
        ],
        nextContext: { lastIntent: 'visitor_guidance' },
    };
}
function handleRoomChangeDraft(user, rawMessage) {
    const existing = getMyRoomChangeRequestsTool(user).find((r) => r.status === 'pending' || r.status === 'under_review');
    if (existing) {
        return {
            intent: 'room_change_status',
            content: `You already have an active room-change request (**${existing.requestCode}**, currently **${formatStatus(existing.status)}**). Wait for warden review or manage it on My Room.`,
            actions: [{ id: 'act-room', label: 'Open My Room', type: 'navigate', targetRoute: '/student/room' }],
            nextContext: { lastIntent: 'room_change_status' },
        };
    }
    const available = getAvailableRoomsForStudentTool(user);
    const lower = rawMessage.toLowerCase();
    const matchedRoom = available.find((r) => lower.includes(r.roomNumber.toLowerCase()));
    const preferredRoomType = /single\s*ac/i.test(rawMessage)
        ? 'Single AC'
        : /twin\s*ac/i.test(rawMessage)
            ? 'Twin AC'
            : /twin\s*non/i.test(rawMessage)
                ? 'Twin Non-AC'
                : /triple/i.test(rawMessage)
                    ? 'Triple Non-AC'
                    : matchedRoom?.type;
    const targetRoom = matchedRoom ??
        (preferredRoomType
            ? available.find((r) => r.type === preferredRoomType)
            : available[0]);
    const reasonMatch = rawMessage.match(/(?:because|reason[:\s]+)\s*(.+)$/i);
    const extractedReason = reasonMatch?.[1]?.trim();
    const cleanReason = extractedReason && extractedReason.length >= 8
        ? extractedReason
        : rawMessage.trim().length >= 25 && !/^(request|apply|submit)\s+a?\s*room\s*change$/i.test(rawMessage.trim())
            ? rawMessage.trim()
            : 'Requesting quieter study environment and compatible room allocation';
    const payload = {
        preferredHostelId: targetRoom?.hostelId ?? user.hostelId,
        preferredRoomId: targetRoom?.id,
        preferredRoomType: preferredRoomType ?? targetRoom?.type,
        reason: cleanReason,
    };
    return {
        intent: 'room_change_guidance',
        content: `I prepared a **room-change request draft** for you:\n\n• **Preferred Room:** ${targetRoom ? `Room ${targetRoom.roomNumber} (${targetRoom.type}, ${targetRoom.availableBeds} bed(s) free)` : preferredRoomType ?? 'Any available room'}\n• **Reason:** ${cleanReason}\n\nClick **Confirm & Submit** or reply **"confirm"** to send it to your Block Warden.`,
        card: {
            kind: 'room_change_draft',
            title: 'Room-Change Request Preview',
            subtitle: 'Review before submitting to your warden',
            items: [payload],
        },
        actions: [
            { id: 'act-confirm-rcr', label: 'Confirm & Submit', type: 'query', promptText: 'confirm' },
            { id: 'act-cancel-rcr', label: 'Cancel', type: 'query', promptText: 'cancel' },
            { id: 'act-room-pg', label: 'Open My Room Form', type: 'navigate', targetRoute: '/student/room' },
        ],
        nextContext: {
            lastIntent: 'room_change_guidance',
            pendingConfirmation: {
                actionType: 'create_room_change',
                summary: `Room-change request: ${cleanReason}`,
                payload,
            },
        },
    };
}
function handleVisitorDraft(user, rawMessage) {
    const dateMatch = rawMessage.match(/\b(\d{4}-\d{2}-\d{2})\b/);
    const messageWithoutDateOrTime = rawMessage
        .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
        .replace(/\b\d{2}:\d{2}\s*(?:to|-)\s*\d{2}:\d{2}\b/gi, ' ');
    const phoneMatch = messageWithoutDateOrTime.match(/(\+?\d[\d\s-]{7,15}\d)/);
    const timeMatch = rawMessage.match(/(\d{2}:\d{2})\s*(?:to|-)\s*(\d{2}:\d{2})/i);
    const relMatch = rawMessage.match(/\b(Mother|Father|Sister|Brother|Guardian|Uncle|Aunt|Parent|Friend)\b/i);
    const nameMatch = rawMessage.match(/\bvisitor\s+([a-zA-Z][a-zA-Z.\s]{1,50}?)(?=\s*(?:\(|,|\bon\b|\bfrom\b|\bfor\b|\d|$))/i);
    const purposeMatch = rawMessage.match(/\bfor\s+([^,.;]+?)(?=\s+(?:on|from|at)\b|$)/i);
    const sampleDate = getLocalFutureIsoDate(1);
    if (!nameMatch || !dateMatch || !phoneMatch) {
        return {
            intent: 'visitor_guidance',
            content: `I can register a visitor pass for you right here! Please include the **visitor name, relationship, phone number, and date (YYYY-MM-DD)** — for example:\n\n*"Register visitor Anita Sharma (Mother, +91 9811122334) on ${sampleDate} from 10:00 to 13:00 for family visit"*`,
            actions: [
                { id: 'act-vis-pg', label: 'Open Visitor Form', type: 'navigate', targetRoute: '/student/visitors' },
            ],
            suggestedFollowUps: [
                `Register visitor Sanjay Rao (Father, +91 9811199887) on ${sampleDate} from 10:00 to 13:00 for family visit`,
            ],
            nextContext: { lastIntent: 'visitor_guidance' },
        };
    }
    const payload = {
        visitorName: nameMatch[1].trim(),
        relationship: relMatch ? capitalize(relMatch[1].toLowerCase()) : 'Family Guest',
        visitorPhone: phoneMatch[1].trim(),
        visitDate: dateMatch[1],
        expectedArrivalTime: timeMatch?.[1] ?? '10:00',
        expectedDepartureTime: timeMatch?.[2] ?? '13:00',
        purpose: purposeMatch?.[1]?.trim() || 'Family visit during approved campus hours',
    };
    return {
        intent: 'visitor_guidance',
        content: `Here is your **Visitor Pass Draft**:\n\n• **Visitor:** ${payload.visitorName} (${payload.relationship})\n• **Phone:** ${payload.visitorPhone}\n• **Date & Time:** ${payload.visitDate} • ${payload.expectedArrivalTime} – ${payload.expectedDepartureTime}\n• **Purpose:** ${payload.purpose}\n\nClick **Confirm & Submit** or reply **"confirm"** to send it to your hostel warden.`,
        card: {
            kind: 'visitor_draft',
            title: 'Visitor Registration Preview',
            subtitle: 'Review before submitting to reception & warden',
            items: [payload],
        },
        actions: [
            { id: 'act-confirm-vis', label: 'Confirm & Submit', type: 'query', promptText: 'confirm' },
            { id: 'act-cancel-vis', label: 'Cancel', type: 'query', promptText: 'cancel' },
            { id: 'act-vis-pg', label: 'Edit on Visitors Page', type: 'navigate', targetRoute: '/student/visitors' },
        ],
        nextContext: {
            lastIntent: 'visitor_guidance',
            pendingConfirmation: {
                actionType: 'create_visitor',
                summary: `Visitor pass for ${payload.visitorName} on ${payload.visitDate}`,
                payload,
            },
        },
    };
}
function handleMessFeedbackDraft(user, rawMessage, mealEntity) {
    const ratingMatch = rawMessage.match(/\b([1-5])\s*(?:\/\s*5|stars?|out\s+of\s+5)?\b/i);
    const mealType = mealEntity ?? 'Lunch';
    const rating = ratingMatch ? Number(ratingMatch[1]) : 4;
    const comment = rawMessage
        .replace(/\b(submit|rate|rating|give|mess|feedback|review)\b/gi, '')
        .trim();
    const finalComment = comment.length >= 8
        ? capitalize(comment)
        : `Good overall quality and hygiene during ${mealType} service.`;
    const todayStr = getLocalTodayIsoDate();
    const room = getMyRoomDetails(user);
    const payload = {
        date: todayStr,
        mealType,
        rating,
        comment: finalComment,
        messHallName: room.hostel.messHallName,
    };
    return {
        intent: 'mess_feedback_guidance',
        content: `I prepared your **Mess Meal Feedback** for **${room.hostel.messHallName}**:\n\n• **Meal:** ${mealType} (${todayStr})\n• **Rating:** ${rating}/5 stars\n• **Comment:** ${finalComment}\n\nReply **"confirm"** or click **Confirm & Submit** to record your feedback.`,
        card: {
            kind: 'mess_feedback_draft',
            title: 'Mess Feedback Preview',
            items: [payload],
        },
        actions: [
            { id: 'act-confirm-mfb', label: 'Confirm & Submit', type: 'query', promptText: 'confirm' },
            { id: 'act-cancel-mfb', label: 'Cancel', type: 'query', promptText: 'cancel' },
            { id: 'act-mess-pg', label: 'Open Mess Portal', type: 'navigate', targetRoute: '/student/mess-menu' },
        ],
        nextContext: {
            lastIntent: 'mess_feedback_guidance',
            pendingConfirmation: {
                actionType: 'create_mess_feedback',
                summary: `${rating}/5 ${mealType} feedback`,
                payload,
            },
        },
    };
}
function handleAnnouncementsQuery(user, importantOnly, category) {
    let list = importantOnly
        ? getImportantAnnouncements(user)
        : getHostelAnnouncements(user, category);
    if (importantOnly && category) {
        list = list.filter((a) => a.category.toLowerCase() === category.toLowerCase());
    }
    if (list.length === 0) {
        const fallbackSearch = category ? searchAnnouncementsTool(user, category) : [];
        list = fallbackSearch;
    }
    if (list.length === 0) {
        return {
            intent: 'announcements',
            content: `There are currently no ${importantOnly ? 'important/urgent ' : ''}${category ? `${category} ` : ''}announcements visible for your hostel.`,
            actions: [
                {
                    id: 'act-ann',
                    label: 'View Announcements',
                    type: 'navigate',
                    targetRoute: '/student/announcements',
                },
            ],
            nextContext: { lastIntent: 'announcements', lastEntity: { importantOnly, category } },
        };
    }
    const lines = list.map((a) => `• **[${formatStatus(a.priority)}] ${a.title}** (${a.category} • ${a.targetHostelName}) — ${a.content}`);
    return {
        intent: 'announcements',
        content: `Here are the ${importantOnly ? 'important & urgent ' : ''}${category ? `${category} ` : ''}announcements for your hostel:\n\n${lines.join('\n')}`,
        card: {
            kind: 'announcements',
            title: importantOnly
                ? 'Important Hostel Announcements'
                : category
                    ? `${category} Announcements`
                    : 'Latest Hostel Announcements',
            items: list.map((a) => ({
                id: a.id,
                title: a.title,
                category: a.category,
                priority: a.priority,
                targetHostelName: a.targetHostelName,
                authorName: a.authorName,
                publishedAt: a.publishedAt,
            })),
        },
        actions: [
            {
                id: 'act-ann',
                label: 'View Announcements',
                type: 'navigate',
                targetRoute: '/student/announcements',
            },
        ],
        suggestedFollowUps: importantOnly
            ? ['Show all announcements', 'Any maintenance notices?']
            : ['Show the important ones', 'Any maintenance notices?'],
        nextContext: { lastIntent: 'announcements', lastEntity: { importantOnly, category } },
    };
}
