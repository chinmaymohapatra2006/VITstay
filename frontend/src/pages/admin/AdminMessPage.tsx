import { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Info,
  Megaphone,
  MessageSquare,
  Star,
  UtensilsCrossed,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { hostelService } from '../../services/hostelService';
import { messService } from '../../services/messService';
import { MessMeal } from '../../types';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

export function AdminMessPage() {
  const { showToast } = useToast();

  const [selectedDay, setSelectedDay] = useState('');
  const [hostelFilter, setHostelFilter] = useState('all');

  // Edit Meal Modal
  const [editMeal, setEditMeal] = useState<{ day: string; meal: MessMeal } | null>(null);
  const [itemsText, setItemsText] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [specialNote, setSpecialNote] = useState('');
  const [savingMeal, setSavingMeal] = useState(false);

  // Copy Day Modal
  const [copyOpen, setCopyOpen] = useState(false);
  const [copySource, setCopySource] = useState('Monday');
  const [copyTarget, setCopyTarget] = useState('Tuesday');
  const [copying, setCopying] = useState(false);

  // Timings Modal
  const [timingsOpen, setTimingsOpen] = useState(false);
  const [timingsDraft, setTimingsDraft] = useState<{ mealType: string; timing: string }[]>([]);
  const [savingTimings, setSavingTimings] = useState(false);

  // Mess Announcement Modal
  const [annOpen, setAnnOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annTargetHostel, setAnnTargetHostel] = useState('all');
  const [annPriority, setAnnPriority] = useState<'normal' | 'important' | 'urgent'>('important');
  const [savingAnn, setSavingAnn] = useState(false);

  const fetcher = useCallback(async () => {
    const [menu, feedbackRes, hostelsRes] = await Promise.all([
      messService.getMenuOverview(),
      messService.getFeedback({ hostelId: hostelFilter }),
      hostelService.getHostels(),
    ]);
    return {
      menu,
      feedback: feedbackRes.feedback,
      analytics: feedbackRes.analytics,
      hostels: hostelsRes.hostels,
    };
  }, [hostelFilter]);

  const { data, loading, error, refetch } = useFetch(fetcher);

  useEffect(() => {
    if (data?.menu.todayDay && !selectedDay) {
      setSelectedDay(data.menu.todayDay);
    }
  }, [data, selectedDay]);

  const handleSaveMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMeal) return;
    const items = itemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) {
      showToast({ title: 'Enter at least one dish item', variant: 'error' });
      return;
    }
    const dietaryTags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setSavingMeal(true);
    try {
      await messService.updateMeal(editMeal.day, editMeal.meal.mealType, {
        items,
        dietaryTags,
        specialNote: specialNote || undefined,
      });
      showToast({ title: `Saved ${editMeal.day} ${editMeal.meal.mealType} menu`, variant: 'success' });
      setEditMeal(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingMeal(false);
    }
  };

  const handleTogglePublication = async (day: string, current?: 'published' | 'draft') => {
    const next = current === 'draft' ? 'published' : 'draft';
    try {
      await messService.setDayPublication(day, next);
      showToast({
        title: `${day} menu is now ${next}`,
        variant: next === 'published' ? 'success' : 'info',
      });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to change status',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleCopyMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    setCopying(true);
    try {
      await messService.copyDayMenu(copySource, copyTarget);
      showToast({ title: `Copied ${copySource} menu onto ${copyTarget}`, variant: 'success' });
      setCopyOpen(false);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Copy failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setCopying(false);
    }
  };

  const handleSaveTimings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTimings(true);
    try {
      await messService.updateTimings(timingsDraft);
      showToast({ title: 'Updated dining hall timings campus-wide', variant: 'success' });
      setTimingsOpen(false);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Failed to save timings',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingTimings(false);
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAnn(true);
    try {
      await messService.publishAnnouncement({
        title: annTitle,
        content: annContent,
        priority: annPriority,
        targetHostelId: annTargetHostel,
      });
      showToast({ title: 'Mess announcement published', variant: 'success' });
      setAnnOpen(false);
      setAnnTitle('');
      setAnnContent('');
      await refetch();
    } catch (err) {
      showToast({
        title: 'Publish failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingAnn(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return <ErrorState title="Unable to load Mess Operations" message={error || 'Error'} onRetry={refetch} />;
  }

  const { menu, feedback, analytics, hostels } = data;
  const activeDay = selectedDay || menu.todayDay;
  const dayEntry = menu.weeklyMenu.find((d) => d.day === activeDay) ?? menu.weeklyMenu[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Mess Operations & Menu Builder"
        subtitle="Manage weekly menus, publication status, dining hours, announcements & student satisfaction"
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Mess Management' },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Clock className="h-4 w-4" />}
              onClick={() => {
                setTimingsDraft(menu.timings.map((t) => ({ ...t })));
                setTimingsOpen(true);
              }}
            >
              Edit Timings
            </Button>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Copy className="h-4 w-4" />}
              onClick={() => setCopyOpen(true)}
            >
              Copy Day Menu
            </Button>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Megaphone className="h-4 w-4" />}
              onClick={() => setAnnOpen(true)}
            >
              Mess Announcement
            </Button>
          </div>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
        <Info className="h-4 w-4 shrink-0 text-indigo-600 mt-0.5" />
        <p>{menu.demoNotice}</p>
      </div>

      {/* KPIs + Analytics Chart */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Dining Reviews"
          value={analytics.totalFeedback}
          subtitle="Across selected hostel scope"
          icon={<MessageSquare className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Campus Meal Rating"
          value={analytics.totalFeedback > 0 ? `${analytics.averageRating} / 5` : 'N/A'}
          subtitle="Average resident satisfaction"
          icon={<Star className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Published Days"
          value={`${menu.weeklyMenu.filter((d) => d.publicationStatus !== 'draft').length} / 7`}
          subtitle="Visible in Student Portal"
          icon={<UtensilsCrossed className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      <Card>
        <CardHeader
          title="Average Rating by Meal Period"
          subtitle="Aggregated student dining feedback scores (1–5 scale)"
        />
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.byMealType}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mealType" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis domain={[0, 5]} tick={{ fontSize: 12, fill: '#475569' }} />
              <Tooltip />
              <Bar dataKey="averageRating" name="Avg Rating (★)" fill="#4f46e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Weekly Selector + Draft/Published Toggle */}
      <Card padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {menu.weeklyMenu.map((d) => (
              <button
                key={d.day}
                type="button"
                onClick={() => setSelectedDay(d.day)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  d.day === activeDay
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{d.day}</span>
                {d.publicationStatus === 'draft' && (
                  <span className="rounded bg-amber-100 px-1 text-[10px] text-amber-800">
                    Draft
                  </span>
                )}
              </button>
            ))}
          </div>

          {dayEntry && (
            <div className="flex items-center gap-2">
              <StatusBadge status={dayEntry.publicationStatus ?? 'published'} />
              <Button
                size="sm"
                variant="outline"
                leftIcon={
                  dayEntry.publicationStatus === 'draft' ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )
                }
                onClick={() => handleTogglePublication(dayEntry.day, dayEntry.publicationStatus)}
              >
                {dayEntry.publicationStatus === 'draft' ? 'Publish Day Menu' : 'Move to Draft'}
              </Button>
            </div>
          )}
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
                  onClick={() => {
                    setEditMeal({ day: dayEntry.day, meal });
                    setItemsText(meal.items.join(', '));
                    setTagsText((meal.dietaryTags ?? []).join(', '));
                    setSpecialNote(meal.specialNote ?? '');
                  }}
                >
                  Edit
                </Button>
              </div>
              <p className="text-sm text-slate-700">{meal.items.join(' • ')}</p>
              {meal.specialNote && (
                <p className="mt-2 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs text-indigo-800">
                  Special Note: {meal.specialNote}
                </p>
              )}
              {meal.dietaryTags && meal.dietaryTags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {meal.dietaryTags.map((t) => (
                    <Badge key={t} variant="slate">
                      {t}
                    </Badge>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Campus Student Feedback */}
      <Card>
        <CardHeader
          title="Campus Dining Feedback Log"
          subtitle="Filter resident feedback across hostel blocks"
          action={
            <div className="w-56">
              <Select
                value={hostelFilter}
                onChange={(e) => setHostelFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Hostels' },
                  ...hostels.map((h) => ({ value: h.id, label: h.name })),
                ]}
              />
            </div>
          }
        />
        {feedback.length === 0 ? (
          <EmptyState
            icon={<Star className="h-6 w-6" />}
            title="No Feedback Entries"
            description="No student ratings submitted for this hostel filter yet."
          />
        ) : (
          <div className="space-y-3">
            {feedback.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {entry.studentName} ({entry.registrationNumber})
                    </span>
                    <Badge variant="indigo">{entry.mealType}</Badge>
                    <Badge variant="slate">{entry.messHallName}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{entry.comment}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={entry.rating <= 2 ? 'rose' : entry.rating >= 4 ? 'emerald' : 'amber'}>
                    {entry.rating} / 5 ★
                  </Badge>
                  <span className="text-xs text-slate-400">
                    {formatDate(entry.date)} • {formatRelativeTime(entry.createdAt)}
                  </span>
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
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditMeal(null)}>
              Cancel
            </Button>
            <Button type="submit" form="admin-edit-meal" isLoading={savingMeal}>
              Save Meal
            </Button>
          </div>
        }
      >
        <form id="admin-edit-meal" onSubmit={handleSaveMeal} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dishes (Comma-Separated)
            </label>
            <textarea
              rows={3}
              required
              value={itemsText}
              onChange={(e) => setItemsText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dietary Tags (Comma-Separated)
            </label>
            <Input
              placeholder="e.g., Vegetarian, High Protein"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Special Note (Optional)
            </label>
            <Input
              placeholder="e.g., Sugar-free dessert counter available"
              value={specialNote}
              onChange={(e) => setSpecialNote(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Copy Day Modal */}
      <Modal
        isOpen={copyOpen}
        onClose={() => setCopyOpen(false)}
        title="Copy Day Menu"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCopyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="copy-day-form" isLoading={copying}>
              Copy Menu
            </Button>
          </div>
        }
      >
        <form id="copy-day-form" onSubmit={handleCopyMenu} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Copy From</label>
              <Select
                value={copySource}
                onChange={(e) => setCopySource(e.target.value)}
                options={menu.weeklyMenu.map((d) => ({ value: d.day, label: d.day }))}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Paste Into</label>
              <Select
                value={copyTarget}
                onChange={(e) => setCopyTarget(e.target.value)}
                options={menu.weeklyMenu.map((d) => ({ value: d.day, label: d.day }))}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Timings Modal */}
      <Modal
        isOpen={timingsOpen}
        onClose={() => setTimingsOpen(false)}
        title="Update Dining Hall Timings"
        description="Demo schedule values applied across weekly meals"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTimingsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="timings-form" isLoading={savingTimings}>
              Save Timings
            </Button>
          </div>
        }
      >
        <form id="timings-form" onSubmit={handleSaveTimings} className="space-y-3">
          {timingsDraft.map((slot, idx) => (
            <div key={slot.mealType}>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {slot.mealType}
              </label>
              <Input
                required
                value={slot.timing}
                onChange={(e) => {
                  const next = [...timingsDraft];
                  next[idx] = { ...slot, timing: e.target.value };
                  setTimingsDraft(next);
                }}
              />
            </div>
          ))}
        </form>
      </Modal>

      {/* Mess Announcement Modal */}
      <Modal
        isOpen={annOpen}
        onClose={() => setAnnOpen(false)}
        title="Publish Mess Announcement"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAnnOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="admin-mess-ann" isLoading={savingAnn}>
              Publish Notice
            </Button>
          </div>
        }
      >
        <form id="admin-mess-ann" onSubmit={handlePublishAnnouncement} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
            <Input
              required
              minLength={4}
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Scope</label>
              <Select
                value={annTargetHostel}
                onChange={(e) => setAnnTargetHostel(e.target.value)}
                options={[
                  { value: 'all', label: 'All Hostels (Campus-Wide)' },
                  ...hostels.map((h) => ({ value: h.id, label: h.name })),
                ]}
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
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Content *</label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
