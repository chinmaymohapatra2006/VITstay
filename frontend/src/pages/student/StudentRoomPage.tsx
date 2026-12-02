import { useCallback, useState } from 'react';
import {
  ArrowLeftRight,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  Modal,
  Select,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { roomService } from '../../services/roomService';
import { studentService } from '../../services/studentService';
import { EnrichedRoom, RoomChangeRequest, RoomType } from '../../types';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

const ROOM_TYPE_OPTIONS: { value: RoomType; label: string }[] = [
  { value: 'Single AC', label: 'Single AC' },
  { value: 'Twin AC', label: 'Twin AC' },
  { value: 'Twin Non-AC', label: 'Twin Non-AC' },
  { value: 'Triple Non-AC', label: 'Triple Non-AC' },
];

export function StudentRoomPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const fetcher = useCallback(async () => {
    const [roomRes, changesRes, availRes] = await Promise.all([
      studentService.getRoom(),
      roomService.getRoomChanges(),
      roomService.getDetailedRooms({ availableOnly: true }),
    ]);
    return {
      roomData: roomRes,
      roomChangeRequests: changesRes.roomChangeRequests,
      availableRooms: availRes.rooms,
    };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  const [roomChangeModalOpen, setRoomChangeModalOpen] = useState(false);
  const [preferredRoomId, setPreferredRoomId] = useState('');
  const [preferredRoomType, setPreferredRoomType] = useState<RoomType>('Single AC');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [cancelTarget, setCancelTarget] = useState<RoomChangeRequest | null>(null);
  const [cancelling, setCancelling] = useState(false);

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load Room Details"
        message={error || 'Could not retrieve your room allocation details.'}
        onRetry={refetch}
      />
    );
  }

  const { roomData, roomChangeRequests, availableRooms } = data;
  const { hostel, buildingName, room, assignedBed, checkInDate, roommates } = roomData;
  const isUnassigned = room.id === 'unassigned' || hostel.id === 'unassigned';
  const availableBeds = Math.max(0, room.capacity - room.occupiedCount);
  const hasActiveRequest = roomChangeRequests.some(
    (r) => r.status === 'pending' || r.status === 'under_review'
  );

  const bedLetters = ['Bed A', 'Bed B', 'Bed C', 'Bed D'];
  const bedSlots = Array.from({ length: room.capacity }, (_, idx) => {
    const label = bedLetters[idx] || `Bed ${idx + 1}`;
    if (label === assignedBed) {
      return {
        label,
        occupantName: user?.fullName || 'You',
        regNo: user?.registrationNumber || 'Current Resident',
        isSelf: true,
        occupied: true,
      };
    }
    const mate = roommates.find((r) => r.bedNumber === label);
    if (mate) {
      return {
        label,
        occupantName: mate.fullName,
        regNo: mate.registrationNumber,
        isSelf: false,
        occupied: true,
      };
    }
    return {
      label,
      occupantName: 'Vacant Bed',
      regNo: 'Unassigned',
      isSelf: false,
      occupied: false,
    };
  });

  const handleRoomSelectionChange = (roomId: string) => {
    setPreferredRoomId(roomId);
    const chosen = availableRooms.find((r: EnrichedRoom) => r.id === roomId);
    if (chosen) {
      setPreferredRoomType(chosen.type);
    }
  };

  const handleSubmitRoomChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (reason.trim().length < 8) {
      setFormError('Please explain your reason for requesting a room transfer (minimum 8 characters).');
      return;
    }

    const chosenRoom = availableRooms.find((r) => r.id === preferredRoomId);
    setSubmitting(true);
    try {
      await roomService.submitRoomChange({
        preferredHostelId: chosenRoom?.hostelId ?? hostel.id,
        preferredRoomId: preferredRoomId || undefined,
        preferredRoomType: preferredRoomType,
        reason: reason.trim(),
      });
      showToast({
        title: 'Room-change request submitted',
        description: 'Sent to your Block Warden for review.',
        variant: 'success',
      });
      setRoomChangeModalOpen(false);
      setReason('');
      setPreferredRoomId('');
      await refetch();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to submit room-change request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await roomService.cancelRoomChange(cancelTarget.id);
      showToast({
        title: 'Request cancelled',
        description: `Withdrew room-change request ${cancelTarget.requestCode}.`,
        variant: 'info',
      });
      setCancelTarget(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to cancel request',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Room & Allocation"
        subtitle={
          isUnassigned
            ? 'No active bed allocation on file — contact Hostel Administration'
            : `${hostel.name} • Room ${room.roomNumber} (${buildingName})`
        }
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'My Room' },
        ]}
        actions={
          !isUnassigned && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<ArrowLeftRight className="h-4 w-4" />}
              disabled={hasActiveRequest}
              onClick={() => {
                setFormError('');
                setRoomChangeModalOpen(true);
              }}
            >
              {hasActiveRequest ? 'Request Pending Review' : 'Request Room Change'}
            </Button>
          )
        }
      />

      {isUnassigned ? (
        <Card>
          <EmptyState
            icon={<BedDouble className="h-6 w-6" />}
            title="Pending Room Allocation"
            description="Your previous room allocation was released or is awaiting assignment by Hostel Administration."
          />
        </Card>
      ) : (
        <>
          {/* Room Summary + Bed Slots */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader
                title={`Room ${room.roomNumber} — ${room.type}`}
                subtitle={`${hostel.name} • ${buildingName} • Floor ${room.floor}`}
                action={<StatusBadge status={room.status} />}
              />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-6">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    Assigned Bed
                  </p>
                  <p className="mt-1 text-lg font-bold text-indigo-700">{assignedBed}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    Capacity
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {room.occupiedCount} / {room.capacity} Occupied
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    Vacant Beds
                  </p>
                  <p className="mt-1 text-lg font-bold text-emerald-700">{availableBeds}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    Floor Level
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">Floor {room.floor}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
                  Bed Allocation Map
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {bedSlots.map((slot) => (
                    <div
                      key={slot.label}
                      className={`flex items-center justify-between rounded-xl border p-3.5 ${
                        slot.isSelf
                          ? 'border-indigo-300 bg-indigo-50/70'
                          : slot.occupied
                            ? 'border-slate-200 bg-white'
                            : 'border-dashed border-slate-300 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                            slot.isSelf
                              ? 'bg-indigo-600 text-white'
                              : slot.occupied
                                ? 'bg-slate-100 text-slate-700'
                                : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          <BedDouble className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {slot.label}{' '}
                            {slot.isSelf && (
                              <span className="text-xs font-medium text-indigo-700">(You)</span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">
                            {slot.occupantName} • {slot.regNo}
                          </p>
                        </div>
                      </div>
                      <Badge variant={slot.occupied ? (slot.isSelf ? 'indigo' : 'slate') : 'emerald'}>
                        {slot.occupied ? 'Assigned' : 'Vacant'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
                  In-Room Amenities
                </p>
                <div className="flex flex-wrap gap-2">
                  {room.amenities.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </Card>

            {/* Hostel Details & Facilities */}
            <Card>
              <CardHeader
                title="Hostel & Block Facilities"
                subtitle={`${hostel.code} (${hostel.category}'s Hostel)`}
                action={<Building2 className="h-4 w-4 text-slate-400" />}
              />
              <dl className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <dt className="text-xs text-slate-500">Assigned Block Warden</dt>
                    <dd className="font-semibold text-slate-900">{hostel.wardenName}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Layers className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <dt className="text-xs text-slate-500">Assigned Dining Hall</dt>
                    <dd className="font-semibold text-slate-900">{hostel.messHallName}</dd>
                  </div>
                </div>
                {hostel.location && (
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Campus Wing Location</dt>
                      <dd className="font-semibold text-slate-900">{hostel.location}</dd>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-2.5">
                  <Calendar className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <dt className="text-xs text-slate-500">Check-In Date</dt>
                    <dd className="font-semibold text-slate-900">{formatDate(checkInDate)}</dd>
                  </div>
                </div>
              </dl>

              {hostel.facilities && hostel.facilities.length > 0 && (
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2.5 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" /> Block Facilities
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {hostel.facilities.map((facility) => (
                      <Badge key={facility} variant="slate">
                        {facility}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* Roommates */}
          <Card>
            <CardHeader
              title="Roommate Details"
              subtitle={
                roommates.length > 0
                  ? `Co-residents sharing Room ${room.roomNumber}`
                  : 'Single occupancy or no roommates assigned yet'
              }
              action={<Users className="h-4 w-4 text-slate-400" />}
            />
            {roommates.length === 0 ? (
              <EmptyState
                icon={<UserCircle className="h-6 w-6" />}
                title="No Roommates Assigned"
                description="You currently have this room to yourself."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {roommates.map((mate) => (
                  <div
                    key={mate.studentId}
                    className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <Avatar
                        initials={mate.fullName
                          .split(' ')
                          .map((p) => p[0])
                          .join('')}
                        size="md"
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{mate.fullName}</p>
                        <p className="text-xs text-slate-500">
                          {mate.registrationNumber} • Year {mate.yearOfStudy}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">{mate.program}</p>
                      </div>
                    </div>
                    <Badge variant="indigo">{mate.bedNumber}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Room-Change Requests History */}
          <Card>
            <CardHeader
              title="Room-Change Requests"
              subtitle="Track room transfer requests reviewed by your Hostel Warden"
              action={
                <Badge variant="slate">{roomChangeRequests.length} Request(s)</Badge>
              }
            />
            {roomChangeRequests.length === 0 ? (
              <EmptyState
                icon={<ArrowLeftRight className="h-6 w-6" />}
                title="No Room-Change Requests"
                description="Need a quieter room or different room type? Submit a room-change request for warden review."
              />
            ) : (
              <div className="space-y-3">
                {roomChangeRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                          {req.requestCode}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {req.currentRoomNumber} →{' '}
                          {req.allocatedRoomNumber
                            ? `Room ${req.allocatedRoomNumber} (${req.allocatedBedNumber})`
                            : req.preferredRoomNumber
                              ? `Preferred: Room ${req.preferredRoomNumber}`
                              : req.preferredRoomType ?? 'Compatible Vacant Room'}
                        </span>
                        <StatusBadge status={req.status} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">
                          {formatRelativeTime(req.createdAt)}
                        </span>
                        {(req.status === 'pending' || req.status === 'under_review') && (
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<XCircle className="h-3.5 w-3.5" />}
                            onClick={() => setCancelTarget(req)}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-700">
                      <span className="font-medium text-slate-900">Reason:</span> {req.reason}
                    </p>
                    {(req.reviewNotes || req.rejectionReason) && (
                      <div
                        className={`rounded-lg px-3 py-2 text-xs ${
                          req.status === 'rejected'
                            ? 'bg-rose-50 text-rose-800 border border-rose-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        <span className="font-semibold">
                          {req.reviewedBy ? `${req.reviewedBy}: ` : 'Warden Note: '}
                        </span>
                        {req.rejectionReason || req.reviewNotes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {/* Room-Change Request Modal */}
      <Modal
        isOpen={roomChangeModalOpen}
        onClose={() => setRoomChangeModalOpen(false)}
        title="Request Room Change"
        description={`Current assignment: ${hostel.name} • Room ${room.roomNumber} (${assignedBed})`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRoomChangeModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="room-change-form" isLoading={submitting}>
              Submit Room-Change Request
            </Button>
          </div>
        }
      >
        <form id="room-change-form" onSubmit={handleSubmitRoomChange} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Preferred Vacant Room (Optional)
            </label>
            <Select
              value={preferredRoomId}
              onChange={(e) => handleRoomSelectionChange(e.target.value)}
              options={[
                {
                  value: '',
                  label: `Any compatible available room (${availableRooms.length} open now)`,
                },
                ...availableRooms.map((r) => ({
                  value: r.id,
                  label: `${r.hostelCode} Room ${r.roomNumber} • ${r.type} (Floor ${r.floor}, ${r.availableBeds} free)`,
                })),
              ]}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Only active, non-maintenance rooms with available bed capacity are selectable.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Preferred Room Type
            </label>
            <Select
              value={preferredRoomType}
              onChange={(e) => setPreferredRoomType(e.target.value as RoomType)}
              options={ROOM_TYPE_OPTIONS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Reason for Room Change <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              minLength={8}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why you are requesting a transfer (e.g., medical accommodation, study environment, single-room preference)..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Room-Change Request?"
        message={`Are you sure you want to withdraw request ${cancelTarget?.requestCode}? You can submit a new request anytime later.`}
        confirmLabel="Yes, Cancel Request"
        variant="danger"
        isLoading={cancelling}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelRequest}
      />
    </div>
  );
}
