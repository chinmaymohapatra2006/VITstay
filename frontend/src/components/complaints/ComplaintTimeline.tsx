import { Clock, MessageSquare, ShieldCheck } from 'lucide-react';
import { ComplaintComment, ComplaintStatusHistoryEntry } from '../../types/services';
import { formatDate, formatRelativeTime } from '../../utils/formatters';
import { Badge } from '../ui';

export function ComplaintTimeline({
  history,
}: {
  history: ComplaintStatusHistoryEntry[];
}) {
  if (!history || history.length === 0) {
    return <p className="text-xs text-slate-500">No status history recorded yet.</p>;
  }

  return (
    <ol className="space-y-3 border-l-2 border-indigo-200 pl-4 ml-1.5">
      {history.map((step, idx) => (
        <li key={step.id || `${step.status}-${idx}`} className="relative text-xs">
          <span className="absolute -left-[21px] top-1 flex h-2.5 w-2.5 rounded-full bg-indigo-600 ring-4 ring-white" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-slate-900">{step.label}</p>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Clock className="h-3 w-3" />
              {formatDate(step.timestamp)}
            </span>
          </div>
          {step.actor && (
            <p className="text-[11px] text-slate-500">
              {step.actor}
              {step.actorRole ? ` (${step.actorRole.toUpperCase()})` : ''}
            </p>
          )}
          {step.note && <p className="mt-0.5 text-slate-600">{step.note}</p>}
        </li>
      ))}
    </ol>
  );
}

export function ComplaintUpdatesFeed({ comments }: { comments: ComplaintComment[] }) {
  if (!comments || comments.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500">
        No updates or comments yet.
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {comments.map((cmt) => {
        const isOfficial = cmt.kind === 'official_update';
        return (
          <div
            key={cmt.id}
            className={`rounded-xl border p-3 text-xs ${
              isOfficial
                ? 'border-indigo-200 bg-indigo-50/50'
                : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                {isOfficial ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                ) : (
                  <MessageSquare className="h-3.5 w-3.5 text-slate-500" />
                )}
                <span>{cmt.authorName}</span>
                <Badge variant={isOfficial ? 'indigo' : 'slate'}>
                  {isOfficial ? 'Official Update' : 'Resident'}
                </Badge>
              </span>
              <span className="text-[11px] text-slate-400">
                {formatRelativeTime(cmt.createdAt)}
              </span>
            </div>
            <p className="text-slate-700 leading-relaxed">{cmt.message}</p>
          </div>
        );
      })}
    </div>
  );
}
