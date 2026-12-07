import crypto from 'node:crypto';
import { canAccessHostel } from '../config/rbac.js';
import { store } from '../data/store.js';
import {
  Announcement,
  MessFeedback,
  MessMeal,
  MessMenuDay,
  MessOverview,
  PublicUser,
} from '../types/index.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/errors.js';
import {
  notifyHostelWardens,
  pushNotificationOnce,
  recordActivityLog,
} from '../utils/notifications.js';
import {
  ensurePlainObject,
  getLocalTodayIsoDate,
  optionalTrimmedString,
  requireEnumValue,
  requireFiniteInteger,
  requireNonEmptyString,
  requireValidCalendarDate,
} from '../utils/validation.js';

export const MESS_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const MEAL_TYPES: MessMeal['mealType'][] = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];

export const DEMO_TIMINGS_NOTICE =
  'Demo meal timings & weekly schedule are configured for demonstration. Official dining schedules are published by the Hostel Office.';
export const ALLERGEN_NOTICE =
  'Allergen notice: Confirm specific ingredients or allergen details directly with dining hall staff if not listed under dietary tags.';

function getTodayDayName(): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[new Date().getDay()] || 'Monday';
}

function resolveMessHallName(user: PublicUser): string {
  if (user.hostelId) {
    const hostel = store.hostels.find((h) => h.id === user.hostelId);
    if (hostel?.messHallName) return hostel.messHallName;
  }
  if (user.assignedHostelIds?.length) {
    const hostel = store.hostels.find((h) => h.id === user.assignedHostelIds?.[0]);
    if (hostel?.messHallName) return hostel.messHallName;
  }
  return 'Central Campus Dining Network';
}

export function getMessMenuOverview(
  user: PublicUser,
  options?: { day?: string; dietaryTag?: string; q?: string }
): MessOverview & {
  searchMatches: {
    day: string;
    mealType: MessMeal['mealType'];
    timing: string;
    items: string[];
    dietaryTags: string[];
    specialNote?: string;
  }[];
  dietaryTagsAvailable: string[];
} {
  const todayDay = getTodayDayName();
  const visibleMenu =
    user.role === 'student'
      ? store.messMenu.filter((d) => d.publicationStatus !== 'draft')
      : store.messMenu;

  const fallbackDay = visibleMenu[0];
  const todayEntry = visibleMenu.find((m) => m.day === todayDay) ?? fallbackDay;

  const allTags = new Set<string>();
  for (const day of visibleMenu) {
    for (const meal of day.meals) {
      for (const tag of meal.dietaryTags ?? []) {
        allTags.add(tag);
      }
    }
  }

  const term = options?.q?.trim().toLowerCase() ?? '';
  const tagFilter = options?.dietaryTag?.trim().toLowerCase() ?? '';
  const dayFilter = options?.day?.trim().toLowerCase() ?? '';

  const searchMatches: {
    day: string;
    mealType: MessMeal['mealType'];
    timing: string;
    items: string[];
    dietaryTags: string[];
    specialNote?: string;
  }[] = [];

  for (const dayEntry of visibleMenu) {
    if (dayFilter && dayFilter !== 'all' && dayEntry.day.toLowerCase() !== dayFilter) {
      continue;
    }
    for (const meal of dayEntry.meals) {
      const mealTags = meal.dietaryTags ?? [];
      if (tagFilter && tagFilter !== 'all') {
        const hasTag = mealTags.some((t) => t.toLowerCase().includes(tagFilter));
        if (!hasTag) continue;
      }
      if (term) {
        const matchesTerm =
          meal.items.some((item) => item.toLowerCase().includes(term)) ||
          meal.mealType.toLowerCase().includes(term) ||
          dayEntry.day.toLowerCase().includes(term) ||
          mealTags.some((t) => t.toLowerCase().includes(term)) ||
          (meal.specialNote ?? '').toLowerCase().includes(term);
        if (!matchesTerm) continue;
      }
      searchMatches.push({
        day: dayEntry.day,
        mealType: meal.mealType,
        timing: meal.timing,
        items: meal.items,
        dietaryTags: mealTags,
        specialNote: meal.specialNote,
      });
    }
  }

  return {
    messHallName: resolveMessHallName(user),
    timings: store.messTimings,
    todayDay: todayEntry?.day ?? todayDay,
    todayMenu: todayEntry?.meals ?? [],
    weeklyMenu: visibleMenu,
    demoNotice: DEMO_TIMINGS_NOTICE,
    allergenNotice: ALLERGEN_NOTICE,
    searchMatches,
    dietaryTagsAvailable: Array.from(allTags),
  };
}

export function submitMessFeedback(
  user: PublicUser,
  rawPayload: unknown
): MessFeedback {
  if (user.role !== 'student' || !user.studentId) {
    throw new ForbiddenError('Only students can submit dining feedback');
  }
  const payload = ensurePlainObject(rawPayload);
  const student = store.students.find((s) => s.id === user.studentId);
  if (!student) throw new NotFoundError('Student record not found');

  const hostel = store.hostels.find((h) => h.id === student.hostelId);
  const mealType = requireEnumValue(payload.mealType, MEAL_TYPES, 'Meal type');
  const rating = requireFiniteInteger(payload.rating, 'Rating', 1, 5);
  const comment = requireNonEmptyString(payload.comment, 'Feedback comment');
  if (comment.length < 5 || comment.length > 300) {
    throw new ValidationError('Feedback comment must be between 5 and 300 characters');
  }

  const date =
    payload.date !== undefined
      ? requireValidCalendarDate(payload.date, 'Feedback date')
      : getLocalTodayIsoDate();

  const entry: MessFeedback = {
    id: `mfb-${crypto.randomUUID().slice(0, 8)}`,
    studentId: student.id,
    studentName: student.fullName,
    registrationNumber: student.registrationNumber,
    hostelId: hostel?.id ?? 'system',
    hostelName: hostel?.name ?? 'Campus Hostel',
    messHallName: hostel?.messHallName ?? 'Central Campus Dining Network',
    date,
    mealType,
    rating: rating as 1 | 2 | 3 | 4 | 5,
    comment,
    createdAt: new Date().toISOString(),
  };

  store.messFeedback.unshift(entry);

  if (rating <= 2 && hostel) {
    notifyHostelWardens(
      hostel.id,
      'Low Meal Rating Alert',
      `${student.fullName} rated ${mealType} (${date}) ${rating}/5: "${comment.slice(0, 80)}"`,
      'warning',
      '/warden/mess'
    );
  }

  recordActivityLog(
    hostel?.id ?? 'system',
    hostel?.name ?? 'Campus Wide',
    student.fullName,
    'student',
    `Submitted ${rating}/5 mess feedback for ${mealType} (${date})`,
    'mess'
  );

  return entry;
}

export function listMessFeedbackForUser(
  user: PublicUser,
  filters?: { hostelId?: string; mealType?: string; q?: string }
) {
  if (filters?.hostelId && filters.hostelId !== 'all' && !canAccessHostel(user, filters.hostelId)) {
    throw new ForbiddenError('Access denied: hostel is outside your assigned scope');
  }

  let items: MessFeedback[];
  if (user.role === 'admin') {
    items = [...store.messFeedback];
  } else if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    items = store.messFeedback.filter((f) => scope.includes(f.hostelId));
  } else if (user.role === 'student') {
    items = store.messFeedback.filter((f) => f.studentId === user.studentId);
  } else {
    items = [];
  }

  if (filters?.hostelId && filters.hostelId !== 'all') {
    items = items.filter((f) => f.hostelId === filters.hostelId);
  }
  if (filters?.mealType && filters.mealType !== 'all') {
    items = items.filter((f) => f.mealType === filters.mealType);
  }
  if (filters?.q && filters.q.trim()) {
    const term = filters.q.trim().toLowerCase();
    items = items.filter(
      (f) =>
        f.comment.toLowerCase().includes(term) ||
        f.studentName.toLowerCase().includes(term) ||
        f.messHallName.toLowerCase().includes(term) ||
        f.mealType.toLowerCase().includes(term)
    );
  }

  const totalFeedback = items.length;
  const averageRating =
    totalFeedback > 0
      ? Number((items.reduce((sum, f) => sum + f.rating, 0) / totalFeedback).toFixed(2))
      : 0;

  const byMealType = MEAL_TYPES.map((mealType) => {
    const matching = items.filter((f) => f.mealType === mealType);
    const avg =
      matching.length > 0
        ? Number((matching.reduce((s, f) => s + f.rating, 0) / matching.length).toFixed(2))
        : 0;
    return { mealType, count: matching.length, averageRating: avg };
  });

  const ratingDistribution = [5, 4, 3, 2, 1].map((stars) => ({
    rating: `${stars}★`,
    stars,
    count: items.filter((f) => f.rating === stars).length,
  }));

  return {
    feedback: items.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    analytics: {
      totalFeedback,
      averageRating,
      byMealType,
      ratingDistribution,
    },
  };
}

function assertMessManager(user: PublicUser): void {
  if (user.role !== 'admin' && user.role !== 'warden') {
    throw new ForbiddenError('Only hostel wardens and administrators can manage mess menus');
  }
}

export function updateMessMeal(
  user: PublicUser,
  dayName: string,
  mealType: MessMeal['mealType'],
  rawPayload: unknown
): MessMenuDay {
  assertMessManager(user);
  const payload = ensurePlainObject(rawPayload);

  const dayEntry = store.messMenu.find(
    (d) => d.day.toLowerCase() === dayName.trim().toLowerCase()
  );
  if (!dayEntry) throw new NotFoundError(`Menu day '${dayName}' not found`);
  if (!MEAL_TYPES.includes(mealType)) throw new ValidationError('Invalid meal type');

  const meal = dayEntry.meals.find((m) => m.mealType === mealType);
  if (!meal) throw new NotFoundError(`Meal '${mealType}' not found on ${dayEntry.day}`);

  const cleanItems = Array.isArray(payload.items)
    ? payload.items
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
  if (cleanItems.length === 0) {
    throw new ValidationError('Provide at least one dish/item for the meal');
  }

  const timing = optionalTrimmedString(payload.timing, 'Meal timing');
  const specialNote = optionalTrimmedString(payload.specialNote, 'Special note');

  const now = new Date().toISOString();
  meal.items = cleanItems;
  if (timing) meal.timing = timing;
  if (Array.isArray(payload.dietaryTags)) {
    meal.dietaryTags = payload.dietaryTags
      .filter((t): t is string => typeof t === 'string')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  meal.specialNote = specialNote;
  meal.updatedAt = now;
  dayEntry.updatedAt = now;
  dayEntry.updatedBy = user.fullName;

  recordActivityLog(
    'system',
    'Campus Dining',
    user.fullName,
    user.role,
    `Updated ${dayEntry.day} ${mealType} menu (${cleanItems.length} items)`,
    'mess'
  );

  return dayEntry;
}

export function copyMessDayMenu(
  user: PublicUser,
  sourceDayName: string,
  targetDayName: string
): MessMenuDay {
  assertMessManager(user);

  const source = store.messMenu.find(
    (d) => d.day.toLowerCase() === sourceDayName.trim().toLowerCase()
  );
  const target = store.messMenu.find(
    (d) => d.day.toLowerCase() === targetDayName.trim().toLowerCase()
  );
  if (!source || !target) throw new NotFoundError('Source or target menu day not found');
  if (source.day === target.day) throw new ValidationError('Source and target day must differ');

  const now = new Date().toISOString();
  target.meals = source.meals.map((m) => ({
    ...m,
    items: [...m.items],
    dietaryTags: m.dietaryTags ? [...m.dietaryTags] : [],
    updatedAt: now,
  }));
  target.updatedAt = now;
  target.updatedBy = user.fullName;

  recordActivityLog(
    'system',
    'Campus Dining',
    user.fullName,
    user.role,
    `Copied weekly mess menu from ${source.day} to ${target.day}`,
    'mess'
  );

  return target;
}

export function setMessDayPublicationStatus(
  user: PublicUser,
  dayName: string,
  publicationStatus: 'published' | 'draft'
): MessMenuDay {
  assertMessManager(user);
  const dayEntry = store.messMenu.find(
    (d) => d.day.toLowerCase() === dayName.trim().toLowerCase()
  );
  if (!dayEntry) throw new NotFoundError(`Menu day '${dayName}' not found`);

  dayEntry.publicationStatus = publicationStatus;
  dayEntry.updatedAt = new Date().toISOString();
  dayEntry.updatedBy = user.fullName;

  if (publicationStatus === 'published') {
    const scopeHostels =
      user.role === 'warden' ? user.assignedHostelIds ?? [] : store.hostels.map((h) => h.id);
    for (const student of store.students) {
      if (scopeHostels.includes(student.hostelId)) {
        pushNotificationOnce(
          student.userId,
          `${dayEntry.day} Mess Menu Published`,
          `Updated dining menu for ${dayEntry.day} is now published on the Mess Portal.`,
          'info',
          '/student/mess-menu'
        );
      }
    }
  }

  recordActivityLog(
    'system',
    'Campus Dining',
    user.fullName,
    user.role,
    `Set ${dayEntry.day} mess menu status to ${publicationStatus}`,
    'mess'
  );

  return dayEntry;
}

export function updateMessTimings(
  user: PublicUser,
  timings: unknown
) {
  assertMessManager(user);
  if (!Array.isArray(timings) || timings.length === 0) {
    throw new ValidationError('Provide meal timings list');
  }

  const seenMealTypes = new Set<string>();
  const updates = new Map<string, string>();

  for (const rawItem of timings) {
    const item = ensurePlainObject(rawItem, 'Each timing entry must be an object');
    const mealType = requireEnumValue(item.mealType, MEAL_TYPES, 'Meal type');
    if (seenMealTypes.has(mealType)) {
      throw new ValidationError(`Duplicate timing entry for ${mealType}`);
    }
    seenMealTypes.add(mealType);
    const timing = requireNonEmptyString(item.timing, `${mealType} timing`);
    if (timing.length < 4) {
      throw new ValidationError(`Provide a valid timing string for ${mealType}`);
    }
    updates.set(mealType, timing);
  }

  store.messTimings = store.messTimings.map((existing) => ({
    mealType: existing.mealType,
    timing: updates.get(existing.mealType) ?? existing.timing,
  }));

  for (const dayEntry of store.messMenu) {
    for (const meal of dayEntry.meals) {
      const updated = store.messTimings.find((t) => t.mealType === meal.mealType);
      if (updated) meal.timing = updated.timing;
    }
  }

  recordActivityLog(
    'system',
    'Campus Dining',
    user.fullName,
    user.role,
    'Updated dining hall meal timings',
    'mess'
  );

  return store.messTimings;
}

export function publishMessAnnouncement(
  user: PublicUser,
  rawPayload: unknown
): Announcement {
  assertMessManager(user);
  const payload = ensurePlainObject(rawPayload);

  const title = requireNonEmptyString(payload.title, 'Announcement title');
  const content = requireNonEmptyString(payload.content, 'Announcement content');
  if (title.length < 4 || title.length > 120) {
    throw new ValidationError('Announcement title must be between 4 and 120 characters');
  }
  if (content.length < 10 || content.length > 600) {
    throw new ValidationError('Announcement content must be between 10 and 600 characters');
  }

  let targetHostelId = optionalTrimmedString(payload.targetHostelId, 'Target hostel') ?? 'all';
  if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    if (scope.length === 0) {
      throw new ForbiddenError('No assigned hostel scope found for your warden account');
    }
    if (targetHostelId === 'all') {
      targetHostelId = scope[0];
    } else if (!scope.includes(targetHostelId)) {
      throw new ForbiddenError('Wardens can only publish mess notices to their assigned hostel(s)');
    }
  }

  const targetHostel =
    targetHostelId === 'all' ? undefined : store.hostels.find((h) => h.id === targetHostelId);
  if (targetHostelId !== 'all' && !targetHostel) {
    throw new NotFoundError('Target hostel not found');
  }

  const announcement: Announcement = {
    id: `ann-${crypto.randomUUID().slice(0, 8)}`,
    title,
    content,
    category: 'Mess',
    priority:
      payload.priority === 'urgent' || payload.priority === 'important'
        ? payload.priority
        : 'normal',
    targetHostelId,
    targetHostelName: targetHostel ? targetHostel.name : 'All Hostels',
    authorName: user.fullName,
    authorRole: user.role,
    publishedAt: new Date().toISOString(),
    pinned: Boolean(payload.pinned),
  };

  store.announcements.unshift(announcement);

  for (const student of store.students) {
    if (targetHostelId === 'all' || student.hostelId === targetHostelId) {
      pushNotificationOnce(
        student.userId,
        `Mess Notice: ${title}`,
        content.slice(0, 120),
        announcement.priority === 'urgent' ? 'alert' : 'info',
        '/student/mess-menu'
      );
    }
  }

  recordActivityLog(
    targetHostelId === 'all' ? 'system' : targetHostelId,
    announcement.targetHostelName,
    user.fullName,
    user.role,
    `Published mess announcement: ${title}`,
    'mess'
  );

  return announcement;
}
