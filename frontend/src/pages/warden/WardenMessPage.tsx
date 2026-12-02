import { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  Edit3,
  Info,
  Megaphone,
  MessageSquare,
  Star,
  UtensilsCrossed,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { messService } from '../../services/messService';
import { MessMeal } from '../../types';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

export function WardenMessPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [selectedDay, setSelectedDay] = useState('');
  const [editMeal, setEditMeal] = useState<{ day: string; meal: MessMeal } | null>(null);
  const [editItemsText, setEditItemsText] = useState('');
  const [editNote, setEditNote] = useState('');
  const [savingMeal, setSavingMeal] = useState(false);

  // Scoped Mess Announcement Modal
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annPriority, setAnnPriority] = useState<'normal' | 'important' | 'urgent'>('important');
  const [publishingAnn, setPublishingAnn] = useState(false);

  const fetcher = useCallback(async () => {
    const [menu, feedbackRes] = await Promise.all([
      messService.getMenuOverview(),
      messService.getFeedback(),
    ]);
    return { menu, feedback: feedbackRes.feedback, analytics: feedbackRes.analytics };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  useEffect(() => {
    if (data?.menu.todayDay && !selectedDay) {
      setSelectedDay(data.menu.todayDay);
    }
  }, [data, selectedDay]);

  const openMealEditor = (day: string, meal: MessMeal) => {
    setEditMeal({ day, meal });
    setEditItemsText(meal.items.join(', '));
    setEditNote(meal.specialNote ?? '');
  };

  const handleSaveMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMeal) return;
    const items = editItemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;

    setSavingMeal(true);
    try {
      await messService.updateMeal(editMeal.day, editMeal.meal.mealType, {
        items,
        specialNote: editNote || undefined,
      });
      showToast({ title: `Updated ${editMeal.day} ${editMeal.meal.mealType} menu`, variant: 'success' });
      setEditMeal(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to update meal',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingMeal(false);
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishingAnn(true);
    try {
      await messService.publishAnnouncement({
        title: annTitle,
        content: annContent,
        priority: annPriority,
        targetHostelId: user?.assignedHostelIds?.[0],
      });
      showToast({ title: 'Mess announcement published to your hostel residents', variant: 'success' });
      setAnnounceOpen(false);
      setAnnTitle('');
      setAnnContent('');
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to publish announcement',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setPublishingAnn(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return <ErrorState title="Unable to load Mess Management" message={error || 'Error'} onRetry={refetch} />;
  }

  const { menu, feedback, analytics } = data;
  const activeDay = selectedDay || menu.todayDay;
  const dayEntry = menu.weeklyMenu.find((d) => d.day === activeDay) ?? menu.weeklyMenu[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mess Oversight & Hostel Feedback"
        subtitle={`${menu.messHallName} • Manage daily menus, timings & review resident dining ratings`}
        breadcrumbs={[
          { label: 'Warden Portal', to: '/warden/dashboard' },
          { label: 'Mess Management' },
        ]}
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Megaphone className="h-4 w-4" />}
            onClick={() => setAnnounceOpen(true)}
          >
            Publish Mess Notice
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
        <Info className="h-4 w-4 shrink-0 text-indigo-600 mt-0.5" />
        <p>{menu.demoNotice}</p>
      </div>

      {/* Feedback Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Scoped Feedback Entries"
          value={analytics.totalFeedback}
          subtitle="From your hostel residents"
          icon={<MessageSquare className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Average Meal Rating"
          value={analytics.totalFeedback > 0 ? `${analytics.averageRating} / 5` : 'N/A'}
          subtitle="Across Breakfast, Lunch, Snacks & Dinner"
          icon={<Star className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Dining Timings Active"
          value={menu.timings.length}
          subtitle={menu.messHallName}
          icon={<Clock className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      {/* Day Tabs & Menu Cards */}
      <Card padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {menu.weeklyMenu.map((d) => (
              <button
                key={d.day}
                type="button"
                onClick={() => setSelectedDay(d.day)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  d.day === activeDay
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {d.day}
              </button>
            ))}
          </div>
          {dayEntry?.publicationStatus && <StatusBadge status={dayEntry.publicationStatus} />}
        </div>
      </Card>

      {dayEntry && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {dayEntry.meals.map((meal) => (
            <Card key={meal.mealType}>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {meal.mealType === 'Snacks' ? 'Evening Snacks' : meal.mealType}
                  </h3>
                  <p className="text-xs text-slate-500">{meal.timing}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                  onClick={() => openMealEditor(dayEntry.day, meal)}
                >
                  Edit Dishes
                </Button>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{meal.items.join(' • ')}</p>
              {meal.specialNote && (
                <p className="mt-2 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs text-indigo-800">
                  Note: {meal.specialNote}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Scoped Resident Feedback */}
      <Card>
        <CardHeader
          title="Resident Meal Feedback (Scoped Hostel)"
          subtitle="Review quality comments and ratings submitted by residents in your assigned hostel"
          action={<UtensilsCrossed className="h-4 w-4 text-slate-400" />}
        />
        {feedback.length === 0 ? (
          <EmptyState
            icon={<Star className="h-6 w-6" />}
            title="No Resident Feedback Yet"
            description="No students in your hostel have submitted dining ratings yet."
          />
        ) : (
          <div className="space-y-3">
            {feedback.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {entry.studentName} ({entry.registrationNumber})
                    </span>
                    <Badge variant="indigo">{entry.mealType}</Badge>
                    <span className="text-xs text-slate-500">{formatDate(entry.date)}</span>
                  </div>
                  <p className="text-sm text-slate-700">{entry.comment}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={entry.rating <= 2 ? 'rose' : entry.rating >= 4 ? 'emerald' : 'amber'}>
                    {entry.rating} / 5 ★
                  </Badge>
                  <span className="text-xs text-slate-400">{formatRelativeTime(entry.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Edit Meal Modal */}
      <Modal
        isOpen={Boolean(editMeal)}
        onClose={() => setEditMeal(null)}
        title={`Edit ${editMeal?.day ?? ''} ${editMeal?.meal.mealType ?? ''}`}
        description="Comma-separate menu items to publish immediately to the weekly schedule"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditMeal(null)}>
              Cancel
            </Button>
            <Button type="submit" form="warden-meal-form" isLoading={savingMeal}>
              Save Menu
            </Button>
          </div>
        }
      >
        <form id="warden-meal-form" onSubmit={handleSaveMeal} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Menu Dishes (Comma-Separated)
            </label>
            <textarea
              rows={3}
              required
              value={editItemsText}
              onChange={(e) => setEditItemsText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Special Dining Note (Optional)
            </label>
            <Input
              placeholder="e.g., Jain counter available at bay 2"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Mess Announcement Modal */}
      <Modal
        isOpen={announceOpen}
        onClose={() => setAnnounceOpen(false)}
        title="Publish Scoped Mess Announcement"
        description="Creates an official Mess notice visible to students in your assigned hostel"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAnnounceOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="warden-mess-ann-form" isLoading={publishingAnn}>
              Publish Notice
            </Button>
          </div>
        }
      >
        <form id="warden-mess-ann-form" onSubmit={handlePublishAnnouncement} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notice Title <span className="text-rose-500">*</span>
            </label>
            <Input
              required
              minLength={4}
              placeholder="e.g., Special Festive Dinner Timing Update"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
            <Select
              value={annPriority}
              onChange={(e) => setAnnPriority(e.target.value as 'normal' | 'important' | 'urgent')}
              options={[
                { value: 'normal', label: 'Normal' },
                { value: 'important', label: 'Important' },
                { value: 'urgent', label: 'Urgent' },
              ]}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notice Details <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              placeholder="Share timing changes, special counter details, or hygiene notices..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
