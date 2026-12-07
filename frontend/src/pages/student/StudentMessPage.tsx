import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Coffee,
  Cookie,
  Info,
  MessageSquarePlus,
  Moon,
  Star,
  Sun,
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
  SearchInput,
  Select,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { messService } from '../../services/messService';
import { MessMeal } from '../../types';
import { formatDate, formatRelativeTime, getLocalTodayInputDate } from '../../utils/formatters';

const mealMeta: Record<
  MessMeal['mealType'],
  { label: string; icon: typeof Coffee; accent: string }
> = {
  Breakfast: {
    label: 'Breakfast',
    icon: Coffee,
    accent: 'bg-amber-50 text-amber-700 border-amber-100',
  },
  Lunch: {
    label: 'Lunch',
    icon: Sun,
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  },
  Snacks: {
    label: 'Evening Snacks',
    icon: Cookie,
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  },
  Dinner: {
    label: 'Dinner',
    icon: Moon,
    accent: 'bg-slate-900 text-white border-slate-900',
  },
};

export function StudentMessPage() {
  const { showToast } = useToast();

  const [selectedDay, setSelectedDay] = useState<string>('');
  const [search, setSearch] = useState('');
  const [dietaryTag, setDietaryTag] = useState('all');

  // Feedback Modal
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [fbMealType, setFbMealType] = useState<MessMeal['mealType']>('Lunch');
  const [fbDate, setFbDate] = useState(getLocalTodayInputDate());
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbError, setFbError] = useState('');

  const fetcher = useCallback(async () => {
    const [menu, feedbackRes] = await Promise.all([
      messService.getMenuOverview({ q: search || undefined, dietaryTag }),
      messService.getFeedback(),
    ]);
    return { menu, feedback: feedbackRes.feedback };
  }, [search, dietaryTag]);

  const { data, loading, error, refetch } = useFetch(fetcher);

  useEffect(() => {
    if (data?.menu.todayDay && !selectedDay) {
      setSelectedDay(data.menu.todayDay);
    }
  }, [data, selectedDay]);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFbError('');
    if (fbComment.trim().length < 5) {
      setFbError('Please write a brief feedback comment (at least 5 characters).');
      return;
    }
    setFbSubmitting(true);
    try {
      await messService.submitFeedback({
        date: fbDate,
        mealType: fbMealType,
        rating: fbRating,
        comment: fbComment.trim(),
      });
      showToast({ title: 'Thank you! Dining feedback recorded.', variant: 'success' });
      setFeedbackOpen(false);
      setFbComment('');
      await refetch();
    } catch (err) {
      setFbError(err instanceof Error ? err.message : 'Unable to submit feedback');
    } finally {
      setFbSubmitting(false);
    }
  };

  if (loading && !data) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load Mess Menu"
        message={error || 'Could not retrieve your dining hall menu.'}
        onRetry={refetch}
      />
    );
  }

  const { menu, feedback } = data;
  const activeDay = selectedDay || menu.todayDay;
  const dayMenu =
    menu.weeklyMenu.find((d) => d.day === activeDay) ?? menu.weeklyMenu[0];
  const isTodaySelected = activeDay === menu.todayDay;
  const isSearching = Boolean(search.trim() || (dietaryTag && dietaryTag !== 'all'));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mess Menu & Dining Feedback"
        subtitle={`${menu.messHallName} • Published weekly schedule & meal timings`}
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'Mess Menu' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="indigo" dot>
              Today: {menu.todayDay}
            </Badge>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<MessageSquarePlus className="h-4 w-4" />}
              onClick={() => {
                setFbError('');
                setFeedbackOpen(true);
              }}
            >
              Rate a Meal
            </Button>
          </div>
        }
      />

      {/* Demo & Allergen Notices */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
          <Info className="h-4 w-4 shrink-0 text-indigo-600 mt-0.5" />
          <p>{menu.demoNotice}</p>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <p>{menu.allergenNotice}</p>
        </div>
      </div>

      {/* Daily Timings Overview */}
      <Card>
        <CardHeader
          title="Dining Hall Timings (Demo Values)"
          subtitle={`Active schedule for ${menu.messHallName}`}
          action={<Clock className="h-4 w-4 text-slate-400" />}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {menu.timings.map((slot) => (
            <div
              key={slot.mealType}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {slot.mealType === 'Snacks' ? 'Evening Snacks' : slot.mealType}
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">{slot.timing}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Search & Dietary Tag Filters */}
      <Card padding="sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="md:col-span-2">
            <SearchInput
              placeholder="Search dishes across the week (e.g., Paneer, Masala Dosa, Biryani)..."
              value={search}
              onChange={setSearch}
            />
          </div>
          <Select
            value={dietaryTag}
            onChange={(e) => setDietaryTag(e.target.value)}
            options={[
              { value: 'all', label: 'All Dietary Preferences' },
              ...(menu.dietaryTagsAvailable ?? []).map((t) => ({ value: t, label: t })),
            ]}
          />
        </div>
      </Card>

      {/* Search Results Mode OR Weekly Day Selector */}
      {isSearching ? (
        <Card>
          <CardHeader
            title="Matching Meals Across Weekly Schedule"
            subtitle={`Showing ${(menu.searchMatches ?? []).length} matching meal slot(s)`}
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setDietaryTag('all');
                }}
              >
                Clear Search
              </Button>
            }
          />
          {!menu.searchMatches || menu.searchMatches.length === 0 ? (
            <EmptyState
              icon={<UtensilsCrossed className="h-6 w-6" />}
              title="No Matching Dishes Found"
              description="Try another keyword or clear the dietary preference filter."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {menu.searchMatches.map((slot, idx) => (
                <div
                  key={`${slot.day}-${slot.mealType}-${idx}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {slot.day} • {slot.mealType === 'Snacks' ? 'Evening Snacks' : slot.mealType}
                    </span>
                    <Badge variant="indigo">{slot.timing}</Badge>
                  </div>
                  <p className="text-xs text-slate-700">{slot.items.join(' • ')}</p>
                  {slot.dietaryTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {slot.dietaryTags.map((t) => (
                        <Badge key={t} variant="emerald">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : (
        <>
          <Card padding="sm">
            <div className="flex flex-wrap items-center gap-2">
              {menu.weeklyMenu.map((dayObj) => {
                const selected = dayObj.day === activeDay;
                const isToday = dayObj.day === menu.todayDay;
                return (
                  <button
                    key={dayObj.day}
                    type="button"
                    onClick={() => setSelectedDay(dayObj.day)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                      selected
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>{dayObj.day}</span>
                    {isToday && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                          selected ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        Today
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          {!dayMenu ? (
            <EmptyState
              icon={<UtensilsCrossed className="h-6 w-6" />}
              title="No Menu Data Available"
              description="No published dining hall meals found for the selected day."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {dayMenu.meals.map((meal) => {
                const meta = mealMeta[meal.mealType];
                const Icon = meta.icon;
                return (
                  <Card key={meal.mealType}>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl border ${meta.accent}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="text-base font-semibold text-slate-900">{meta.label}</h3>
                          <p className="text-xs font-medium text-slate-500">{meal.timing}</p>
                        </div>
                      </div>
                      {isTodaySelected && <Badge variant="emerald">Today</Badge>}
                    </div>

                    <ul className="space-y-2 mb-4">
                      {meal.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                          {item}
                        </li>
                      ))}
                    </ul>

                    {meal.specialNote && (
                      <div className="mb-3 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900">
                        <span className="font-semibold">Chef Note:</span> {meal.specialNote}
                      </div>
                    )}

                    {meal.dietaryTags && meal.dietaryTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                        {meal.dietaryTags.map((tag) => (
                          <Badge key={tag} variant="slate">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* My Submitted Meal Feedback */}
      <Card>
        <CardHeader
          title="My Meal Feedback"
          subtitle="Ratings and comments you shared with Dining Management"
          action={<Badge variant="slate">{feedback.length} Review(s)</Badge>}
        />
        {feedback.length === 0 ? (
          <EmptyState
            icon={<Star className="h-6 w-6" />}
            title="No Meal Feedback Submitted Yet"
            description="Share feedback on Breakfast, Lunch, Snacks, or Dinner quality to help improve dining services."
          />
        ) : (
          <div className="space-y-3">
            {feedback.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="indigo">{entry.mealType}</Badge>
                    <span className="text-xs font-medium text-slate-600">
                      {formatDate(entry.date)} • {entry.messHallName}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{entry.comment}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${i < entry.rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-slate-400">
                    {formatRelativeTime(entry.createdAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Meal Feedback Modal */}
      <Modal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        title="Submit Dining Hall Feedback"
        description={`Reviewing service at ${menu.messHallName}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setFeedbackOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="mess-feedback-form" isLoading={fbSubmitting}>
              Submit Feedback
            </Button>
          </div>
        }
      >
        <form id="mess-feedback-form" onSubmit={handleFeedbackSubmit} className="space-y-4">
          {fbError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {fbError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meal Type</label>
              <Select
                value={fbMealType}
                onChange={(e) => setFbMealType(e.target.value as MessMeal['mealType'])}
                options={[
                  { value: 'Breakfast', label: 'Breakfast' },
                  { value: 'Lunch', label: 'Lunch' },
                  { value: 'Snacks', label: 'Evening Snacks' },
                  { value: 'Dinner', label: 'Dinner' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meal Date</label>
              <Input
                type="date"
                required
                value={fbDate}
                onChange={(e) => setFbDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Rating ({fbRating}/5)
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setFbRating(score)}
                  className={`flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    fbRating === score
                      ? 'border-amber-400 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${score <= fbRating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`}
                  />
                  {score}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Comment <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={300}
              value={fbComment}
              onChange={(e) => setFbComment(e.target.value)}
              placeholder="Share feedback on taste, temperature, hygiene, or serving efficiency..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
