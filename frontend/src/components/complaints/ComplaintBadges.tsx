import { AlertTriangle, Clock, Flame } from 'lucide-react';
import { MaintenanceComplaint } from '../../types/services';
import { formatDate } from '../../utils/formatters';
import { Badge } from '../ui';

export function SlaBadge({ complaint }: { complaint: MaintenanceComplaint }) {
  const isTerminal =
    complaint.status === 'resolved' ||
    complaint.status === 'closed' ||
    complaint.status === 'rejected';

  if (isTerminal) {
    return (
      <Badge variant="emerald">
        <Clock className="h-3 w-3" />
        <span>SLA Complete</span>
      </Badge>
    );
  }

  if (complaint.isOverdue) {
    return (
      <Badge variant="rose" dot>
        <AlertTriangle className="h-3 w-3" />
        <span>Overdue (Due {formatDate(complaint.dueAt)})</span>
      </Badge>
    );
  }

  const remainingMs = new Date(complaint.dueAt).getTime() - Date.now();
  const remainingHours = Math.max(1, Math.round(remainingMs / (1000 * 60 * 60)));

  return (
    <Badge variant="slate">
      <Clock className="h-3 w-3" />
      <span>Due in ~{remainingHours}h</span>
    </Badge>
  );
}

export function EscalatedBadge({ escalated }: { escalated?: boolean }) {
  if (!escalated) return null;
  return (
    <Badge variant="rose">
      <Flame className="h-3 w-3" />
      <span>Escalated</span>
    </Badge>
  );
}
