import crypto from 'node:crypto';
import { store } from '../data/store.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/errors.js';
import { processStudentQuery } from './assistantIntentEngine.js';
const MAX_MESSAGE_LENGTH = 1000;
// Simple in-memory per-user rate limiter (max 30 chat requests per 60s)
const rateBucket = new Map();
function checkAssistantRateLimit(userId) {
    const now = Date.now();
    const windowMs = 60_000;
    const recent = (rateBucket.get(userId) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= 30) {
        throw new ValidationError('Too many assistant messages sent in a short window. Please wait a moment.');
    }
    recent.push(now);
    rateBucket.set(userId, recent);
}
function assertStudentUser(user) {
    if (user.role !== 'student' || !user.studentId) {
        throw new ForbiddenError('VITStay Assistant is restricted to authenticated student accounts');
    }
    return user.studentId;
}
function buildWelcomeMessage(user) {
    const firstName = user.fullName.split(' ')[0];
    return {
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        role: 'assistant',
        content: `Hi ${firstName}! I'm **VITStay Assistant** 👋\n\nI can help you check your room and roommate details, today's mess menu, hostel announcements, complaints, visitors, leave requests, and campus hostel services.\n\nWhat would you like help with today?`,
        timestamp: new Date().toISOString(),
        intent: 'greeting',
        suggestedFollowUps: [
            "What is today's mess menu?",
            'Show my room details',
            'Show my pending complaints',
            'Are there any announcements?',
        ],
    };
}
export function createAssistantConversation(user) {
    const studentId = assertStudentUser(user);
    const now = new Date().toISOString();
    const conversation = {
        id: `conv-${crypto.randomUUID().slice(0, 12)}`,
        userId: user.id,
        studentId,
        title: 'New Hostel Conversation',
        messages: [buildWelcomeMessage(user)],
        context: {},
        createdAt: now,
        updatedAt: now,
    };
    store.assistantConversations.set(conversation.id, conversation);
    return conversation;
}
export function getAssistantConversation(user, conversationId) {
    assertStudentUser(user);
    const conversation = store.assistantConversations.get(conversationId);
    if (!conversation) {
        throw new NotFoundError('Assistant conversation not found');
    }
    if (conversation.userId !== user.id) {
        throw new ForbiddenError('Access denied: you do not own this conversation');
    }
    return conversation;
}
export function deleteAssistantConversation(user, conversationId) {
    const conversation = getAssistantConversation(user, conversationId);
    store.assistantConversations.delete(conversation.id);
}
export function sendAssistantChatMessage(user, rawMessage, conversationId) {
    assertStudentUser(user);
    checkAssistantRateLimit(user.id);
    if (typeof rawMessage !== 'string' || rawMessage.trim().length === 0) {
        throw new ValidationError('Message text is required');
    }
    const trimmedMessage = rawMessage.trim();
    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
        throw new ValidationError(`Message is too long. Please keep messages under ${MAX_MESSAGE_LENGTH} characters.`);
    }
    let conversation;
    if (typeof conversationId === 'string' && conversationId.trim().length > 0) {
        conversation = getAssistantConversation(user, conversationId.trim());
    }
    else {
        conversation = createAssistantConversation(user);
    }
    const now = new Date().toISOString();
    const userMessage = {
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        role: 'user',
        content: trimmedMessage,
        timestamp: now,
    };
    const result = processStudentQuery(user, trimmedMessage, conversation.context);
    const assistantMessage = {
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        role: 'assistant',
        content: result.content,
        timestamp: new Date().toISOString(),
        intent: result.intent,
        card: result.card,
        actions: result.actions,
        suggestedFollowUps: result.suggestedFollowUps,
    };
    conversation.messages.push(userMessage, assistantMessage);
    conversation.context = result.nextContext;
    if (conversation.title === 'New Hostel Conversation') {
        conversation.title =
            trimmedMessage.length > 48 ? `${trimmedMessage.slice(0, 48)}...` : trimmedMessage;
    }
    conversation.updatedAt = assistantMessage.timestamp;
    return {
        conversationId: conversation.id,
        userMessage,
        assistantMessage,
        conversation,
    };
}
