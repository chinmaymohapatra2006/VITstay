export interface SuggestedPromptItem {
  id: string;
  emoji: string;
  label: string;
  query: string;
}

export const SUGGESTED_PROMPTS: SuggestedPromptItem[] = [
  {
    id: 'mess',
    emoji: '🍽️',
    label: "Today's Mess Menu",
    query: "What is today's mess menu?",
  },
  {
    id: 'room',
    emoji: '🏠',
    label: 'My Room Details',
    query: 'What room am I assigned to?',
  },
  {
    id: 'complaints',
    emoji: '🔧',
    label: 'My Complaints',
    query: 'Show me my pending complaints.',
  },
  {
    id: 'announcements',
    emoji: '📢',
    label: 'Hostel Announcements',
    query: 'Are there any announcements for my hostel?',
  },
  {
    id: 'leave',
    emoji: '📝',
    label: 'My Leave Status',
    query: 'What is the status of my outpass?',
  },
  {
    id: 'visitors',
    emoji: '👥',
    label: 'Visitor Status',
    query: 'Has my visitor request been approved?',
  },
  {
    id: 'maintenance-help',
    emoji: '🛠️',
    label: 'How to Report Maintenance',
    query: 'How do I submit a maintenance complaint?',
  },
  {
    id: 'services',
    emoji: '❓',
    label: 'Hostel Services',
    query: 'What services are available in VITStay?',
  },
];

interface SuggestedPromptsProps {
  onSelectPrompt: (query: string) => void;
  disabled?: boolean;
}

export function SuggestedPrompts({ onSelectPrompt, disabled = false }: SuggestedPromptsProps) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {SUGGESTED_PROMPTS.map((item) => (
        <button
          key={item.id}
          type="button"
          disabled={disabled}
          onClick={() => onSelectPrompt(item.query)}
          className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-medium text-slate-700 shadow-sm transition-all hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-900 disabled:opacity-50"
        >
          <span className="text-base leading-none shrink-0">{item.emoji}</span>
          <span className="truncate">{item.label}</span>
        </button>
      ))}
    </div>
  );
}
