import { AssistantCardPayload } from '../../types/assistant';
import { Badge, StatusBadge } from '../ui';

export function AssistantResponseCard({ card }: { card: AssistantCardPayload }) {
  if (!card.items || card.items.length === 0) return null;

  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs">
      <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
        <p className="font-semibold text-slate-900">{card.title}</p>
        {card.subtitle && <span className="text-[11px] text-slate-500">{card.subtitle}</span>}
      </div>

      <div className="space-y-2">
        {card.kind === 'room' &&
          card.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-2 gap-2 text-slate-700">
              <div>
                <span className="text-slate-500">Room:</span>{' '}
                <strong className="text-slate-900">{String(item.roomNumber)}</strong>
              </div>
              <div>
                <span className="text-slate-500">Type:</span>{' '}
                <strong className="text-slate-900">{String(item.type)}</strong>
              </div>
              <div>
                <span className="text-slate-500">Assigned Bed:</span>{' '}
                <strong className="text-indigo-700">{String(item.assignedBed)}</strong>
              </div>
              <div>
                <span className="text-slate-500">Occupancy:</span>{' '}
                <strong className="text-slate-900">{String(item.occupancy)}</strong>
              </div>
            </div>
          ))}

        {card.kind === 'roommates' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <div>
                <p className="font-semibold text-slate-900">
                  {String(item.fullName)} ({String(item.registrationNumber)})
                </p>
                <p className="text-[11px] text-slate-500">
                  {String(item.program)} • Year {String(item.yearOfStudy)}
                </p>
              </div>
              <Badge variant="indigo">{String(item.bedNumber)}</Badge>
            </div>
          ))}

        {card.kind === 'mess' &&
          card.items.map((item, idx) => {
            const mealItems = Array.isArray(item.items) ? (item.items as string[]) : [];
            const mealType = String(item.mealType);
            return (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {mealType === 'Snacks' ? 'Evening Snacks' : mealType}
                  </span>
                  <span className="text-[11px] text-indigo-700 font-medium">
                    {String(item.timing)}
                  </span>
                </div>
                <p className="text-slate-600">{mealItems.join(' • ')}</p>
              </div>
            );
          })}

        {card.kind === 'complaints' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  <span className="font-mono text-indigo-700 mr-1.5">
                    {String(item.ticketCode)}
                  </span>
                  {String(item.title)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {String(item.category)}
                  {item.assignedStaffName ? ` • Assigned: ${String(item.assignedStaffName)}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <StatusBadge status={String(item.priority)} />
                <StatusBadge status={String(item.status)} />
              </div>
            </div>
          ))}

        {card.kind === 'complaint_draft' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-indigo-200 bg-white px-3 py-2.5 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="indigo">{String(item.category)}</Badge>
                <StatusBadge status={String(item.priority)} />
              </div>
              <p className="font-semibold text-slate-900">{String(item.title)}</p>
              <p className="text-[11px] text-slate-600">{String(item.description)}</p>
              <p className="text-[11px] text-slate-500">
                Location: <span className="font-medium text-slate-800">{String(item.location)}</span>
              </p>
            </div>
          ))}

        {card.kind === 'leaves' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  <span className="font-mono text-indigo-700 mr-1.5">
                    {String(item.requestCode)}
                  </span>
                  {String(item.leaveType)} — {String(item.destination)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {String(item.fromDate)} to {String(item.toDate)}
                </p>
              </div>
              <StatusBadge status={String(item.status)} />
            </div>
          ))}

        {card.kind === 'visitors' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  <span className="font-mono text-indigo-700 mr-1.5">
                    {String(item.visitorCode)}
                  </span>
                  {String(item.visitorName)} ({String(item.relationship)})
                </p>
                <p className="text-[11px] text-slate-500">
                  {String(item.visitDate)} • {String(item.timeSlot)}
                </p>
              </div>
              <StatusBadge status={String(item.status)} />
            </div>
          ))}

        {card.kind === 'announcements' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{String(item.title)}</p>
                <p className="text-[11px] text-slate-500">
                  {String(item.category)} • {String(item.targetHostelName)} •{' '}
                  {String(item.authorName)}
                </p>
              </div>
              <StatusBadge status={String(item.priority)} />
            </div>
          ))}

        {card.kind === 'profile' &&
          card.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-slate-700">
              <div>
                <span className="text-slate-500">ID:</span>{' '}
                <strong className="text-slate-900">{String(item.registrationNumber)}</strong>
              </div>
              <div>
                <span className="text-slate-500">Phone:</span>{' '}
                <strong className="text-slate-900">{String(item.phone)}</strong>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Hostel:</span>{' '}
                <strong className="text-slate-900">
                  {String(item.hostelName)} • Room {String(item.roomNumber)}
                </strong>
              </div>
            </div>
          ))}

        {card.kind === 'services' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <span className="font-semibold text-slate-900">{String(item.name)}</span>
              <Badge variant={String(item.status).includes('Now') ? 'emerald' : 'indigo'}>
                {String(item.status)}
              </Badge>
            </div>
          ))}

        {card.kind === 'room_changes' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  <span className="font-mono text-indigo-700 mr-1.5">{String(item.requestCode)}</span>
                  {String(item.currentRoomNumber)}
                  {item.preferredRoomNumber ? ` → ${String(item.preferredRoomNumber)}` : ''}
                </p>
                <p className="text-[11px] text-slate-500">{String(item.reason)}</p>
              </div>
              <StatusBadge status={String(item.status)} />
            </div>
          ))}

        {card.kind === 'room_change_draft' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-indigo-200 bg-white px-3 py-2.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="indigo">Room-Change Draft</Badge>
                {Boolean(item.preferredRoomType) && (
                  <Badge variant="sky">{String(item.preferredRoomType)}</Badge>
                )}
              </div>
              <p className="text-[11px] text-slate-600">{String(item.reason)}</p>
            </div>
          ))}

        {card.kind === 'visitor_draft' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-indigo-200 bg-white px-3 py-2.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">
                  {String(item.visitorName)} ({String(item.relationship)})
                </span>
                <Badge variant="indigo">{String(item.visitDate)}</Badge>
              </div>
              <p className="text-[11px] text-slate-600">
                {String(item.expectedArrivalTime ?? '')} – {String(item.expectedDepartureTime ?? '')} •{' '}
                {String(item.visitorPhone)}
              </p>
              <p className="text-[11px] text-slate-500">{String(item.purpose)}</p>
            </div>
          ))}

        {card.kind === 'mess_feedback_draft' &&
          card.items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-indigo-200 bg-white px-3 py-2.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{String(item.mealType)} Feedback</span>
                <Badge variant="amber">{String(item.rating)}/5 Stars</Badge>
              </div>
              <p className="text-[11px] text-slate-600">{String(item.comment)}</p>
            </div>
          ))}
      </div>
    </div>
  );
}
