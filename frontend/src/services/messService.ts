import { apiRequest } from './apiClient';
import {
  Announcement,
  MessFeedback,
  MessFeedbackAnalytics,
  MessMeal,
  MessMenuDay,
  MessOverview,
} from '../types';

function buildQuery(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== 'all') {
      sp.set(k, v);
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const messService = {
  getMenuOverview(filters?: { day?: string; dietaryTag?: string; q?: string }) {
    return apiRequest<MessOverview>(`/mess-menu${buildQuery(filters ?? {})}`);
  },

  getFeedback(filters?: { hostelId?: string; mealType?: string; q?: string }) {
    return apiRequest<{ feedback: MessFeedback[]; analytics: MessFeedbackAnalytics }>(
      `/mess/feedback${buildQuery(filters ?? {})}`
    );
  },

  submitFeedback(payload: {
    date?: string;
    mealType: MessMeal['mealType'];
    rating: number;
    comment: string;
  }) {
    return apiRequest<{ feedback: MessFeedback }>('/mess/feedback', {
      method: 'POST',
      body: payload,
    });
  },

  updateMeal(
    day: string,
    mealType: MessMeal['mealType'],
    payload: {
      items: string[];
      timing?: string;
      dietaryTags?: string[];
      specialNote?: string;
    }
  ) {
    return apiRequest<{ dayMenu: MessMenuDay }>(`/mess/menu/${day}/${mealType}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  copyDayMenu(sourceDay: string, targetDay: string) {
    return apiRequest<{ dayMenu: MessMenuDay }>('/mess/menu/copy', {
      method: 'POST',
      body: { sourceDay, targetDay },
    });
  },

  setDayPublication(day: string, publicationStatus: 'published' | 'draft') {
    return apiRequest<{ dayMenu: MessMenuDay }>(`/mess/menu/${day}/publication`, {
      method: 'PATCH',
      body: { publicationStatus },
    });
  },

  updateTimings(timings: { mealType: string; timing: string }[]) {
    return apiRequest<{ timings: { mealType: string; timing: string }[] }>('/mess/timings', {
      method: 'PATCH',
      body: { timings },
    });
  },

  publishAnnouncement(payload: {
    title: string;
    content: string;
    priority?: 'normal' | 'important' | 'urgent';
    targetHostelId?: string;
    pinned?: boolean;
  }) {
    return apiRequest<{ announcement: Announcement }>('/mess/announcements', {
      method: 'POST',
      body: payload,
    });
  },
};
