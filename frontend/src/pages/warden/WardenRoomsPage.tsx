import { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BedDouble,
  Building2,
  CheckCircle2,
  ShieldAlert,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
  Modal,
  SearchInput,
  Select,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { roomService } from '../../services/roomService';
import { EnrichedRoom, RoomChangeRequest } from '../../types';
import { formatRelativeTime } from '../../utils/formatters';

export function WardenRoomsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'rooms' | 'changes'>('rooms');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [changeStatusFilter, setChangeStatusFilter] = useState('all');

  // Review Modal
  const [reviewTarget, setReviewTarget] = useState<RoomChangeRequest | null>(null);
  const [reviewDecision, setReviewDecision] = useState<'approve' | 'reject' | 'under_review'>('approve');
  const [targetRoomId, setTargetRoomId] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const fetcher = useCallback(async () => {
    const [roomsRes, analyticsRes, changesRes] = await Promise.all([
      roomService.getDetailedRooms(),
      roomService.getAnalytics(),
      roomService.getRoomChanges(),
    ]);
    return {
      rooms: roomsRes.rooms,
      analytics: analyticsRes,
      roomChanges: changesRes.roomChangeRequests,
    };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  const rooms = data?.rooms ?? [];
  const analytics = data?.analytics;
  const roomChanges = data?.roomChanges ?? [];

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          r.roomNumber.toLowerCase().includes(q) ||
          r.buildingName.toLowerCase().includes(q) ||
          r.type.toLowerCase().includes(q) ||
          r.occupants.some(
            (o) =>
              o.fullName.toLowerCase().includes(q) ||
              o.registrationNumber.toLowerCase().includes(q)
          )
        );
      }
      return true;
    });
  }, [rooms, statusFilter, typeFilter, search]);

  const filteredChanges = useMemo(() => {
    return roomChanges.filter((rc) => {
      if (changeStatusFilter !== 'all' && rc.status !== changeStatusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          rc.requestCode.toLowerCase().includes(q) ||
          rc.studentName.toLowerCase().includes(q) ||
          rc.registrationNumber.toLowerCase().includes(q) ||
          rc.currentRoomNumber.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [roomChanges, changeStatusFilter, search]);

  const vacantRoomsForTransfer = useMemo(
    () =>
      rooms.filter(
        (r) =>
          r.active !== false &&
          r.status !== 'maintenance' &&
          r.availableBeds > 0 &&
          r.id !== reviewTarget?.currentRoomId
      ),
    [rooms, reviewTarget]
  );

  const openReviewModal = (
    req: RoomChangeRequest,
    decision: 'approve' | 'reject' | 'under_review'
  ) => {
    setReviewTarget(req);
    setReviewDecision(decision);
    setReviewNote('');
    const prefMatch = rooms.find(
      (r) => r.id === req.preferredRoomId && r.availableBeds > 0 && r.status !== 'maintenance'
    );
    const firstAvail = rooms.find(
      (r) => r.availableBeds > 0 && r.status !== 'maintenance' && r.id !== req.currentRoomId
    );
    setTargetRoomId(prefMatch?.id ?? firstAvail?.id ?? '');
  };

  const handleToggleMaintenance = async (room: EnrichedRoom) => {
    const nextState = room.status !== 'maintenance';
    try {
      await roomService.setRoomMaintenance(room.id, nextState);
      showToast({
        title: nextState
          ? `Room ${room.roomNumber} flagged for maintenance`
          : `Room ${room.roomNumber} returned to available inventory`,
        variant: 'success',
      });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to update room status',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewSubmitting(true);
    try {
      await roomService.reviewRoomChange(reviewTarget.id, {
        decision: reviewDecision,
        targetRoomId: reviewDecision === 'approve' ? targetRoomId : undefined,
        remarks: reviewDecision !== 'reject' ? reviewNote : undefined,
        rejectionReason: reviewDecision === 'reject' ? reviewNote : undefined,
      });
      showToast({
        title:
          reviewDecision === 'approve'
            ? `Approved ${reviewTarget.requestCode} and completed room transfer`
            : `Updated request ${reviewTarget.requestCode}`,
        variant: 'success',
      });
      setReviewTarget(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Review action failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error || !analytics) {
    return <ErrorState title="Unable to load Room Management" message={error || 'Error'} onRetry={refetch} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Room Management & Transfers"
        subtitle={`Scoped hostel inventory & room-change approvals for ${user?.fullName}`}
        breadcrumbs={[
          { label: 'Warden Portal', to: '/warden/dashboard' },
          { label: 'Room Management' },
        ]}
      />

      {/* Analytics KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Scoped Occupancy"
          value={`${analytics.summary.occupancyRate}%`}
          subtitle={`${analytics.summary.occupiedBeds} / ${analytics.summary.totalCapacity} beds occupied`}
          icon={<Users className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Vacant Beds Ready"
          value={analytics.summary.availableBeds}
          subtitle={`Across ${analytics.summary.totalRooms} active rooms`}
          icon={<BedDouble className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="Maintenance Rooms"
          value={analytics.summary.maintenanceRooms}
          subtitle="Blocked from allocation"
          icon={<Wrench className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Pending Room Changes"
          value={analytics.summary.pendingRoomChanges}
          subtitle="Requests awaiting your review"
          icon={<ArrowLeftRight className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      {/* Room Type Chart */}
      <Card>
        <CardHeader
          title="Bed Occupancy by Room Type"
          subtitle="Occupied vs available bed distribution across your assigned hostel block(s)"
          action={<Building2 className="h-4 w-4 text-slate-400" />}
        />
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.byRoomType}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="type" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="occupiedBeds" name="Occupied Beds" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              <Bar dataKey="availableBeds" name="Available Beds" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Tabs + Filters */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('rooms')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'rooms'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Rooms & Occupants ({rooms.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('changes')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'changes'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Room-Change Requests ({roomChanges.length})
            </button>
          </div>

          <div
            className={`grid grid-cols-1 gap-2 ${
              activeTab === 'rooms' ? 'sm:grid-cols-3 lg:w-[540px]' : 'sm:grid-cols-2 lg:w-[400px]'
            }`}
          >
            <SearchInput
              placeholder="Search room, student, reg no..."
              value={search}
              onChange={setSearch}
            />
            {activeTab === 'rooms' ? (
              <>
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  options={[
                    { value: 'all', label: 'All Statuses' },
                    { value: 'available', label: 'Available' },
                    { value: 'partial', label: 'Partially Occupied' },
                    { value: 'occupied', label: 'Full' },
                    { value: 'maintenance', label: 'Maintenance' },
                  ]}
                />
                <Select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  options={[
                    { value: 'all', label: 'All Room Types' },
                    { value: 'Single AC', label: 'Single AC' },
                    { value: 'Twin AC', label: 'Twin AC' },
                    { value: 'Twin Non-AC', label: 'Twin Non-AC' },
                    { value: 'Triple Non-AC', label: 'Triple Non-AC' },
                  ]}
                />
              </>
            ) : (
              <Select
                value={changeStatusFilter}
                onChange={(e) => setChangeStatusFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Requests' },
                  { value: 'pending', label: 'Pending' },
                  { value: 'under_review', label: 'Under Review' },
                  { value: 'approved', label: 'Approved' },
                  { value: 'rejected', label: 'Rejected' },
                  { value: 'cancelled', label: 'Cancelled' },
                ]}
              />
            )}
          </div>
        </div>
      </Card>

      {activeTab === 'rooms' ? (
        filteredRooms.length === 0 ? (
          <Card>
            <EmptyState
              icon={<BedDouble className="h-6 w-6" />}
              title="No Rooms Match Filter"
              description="Try adjusting your search query or room status filter."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRooms.map((room) => (
              <Card key={room.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">Room {room.roomNumber}</h3>
                        <Badge variant="slate">{room.type}</Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {room.hostelName} • {room.buildingName} • Floor {room.floor}
                      </p>
                    </div>
                    <StatusBadge status={room.status} />
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                    <span className="text-slate-600">
                      Occupancy:{' '}
                      <strong className="text-slate-900">
                        {room.occupiedCount} / {room.capacity}
                      </strong>
                    </span>
                    <span className="font-semibold text-emerald-700">
                      {room.availableBeds} vacant bed(s)
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    {room.occupants.length === 0 ? (
                      <p className="text-xs italic text-slate-400">No students assigned</p>
                    ) : (
                      room.occupants.map((occ) => (
                        <div
                          key={occ.studentId}
                          className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {occ.fullName} ({occ.registrationNumber})
                          </span>
                          <Badge variant="indigo">{occ.bedNumber}</Badge>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {room.occupiedCount === 0 && room.active !== false && (
                  <div className="border-t border-slate-100 pt-3 flex justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Wrench className="h-3.5 w-3.5" />}
                      onClick={() => handleToggleMaintenance(room)}
                    >
                      {room.status === 'maintenance' ? 'Mark Available' : 'Mark Maintenance'}
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )
      ) : filteredChanges.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ArrowLeftRight className="h-6 w-6" />}
            title="No Room-Change Requests"
            description="No student room-change requests match your filter criteria."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredChanges.map((req) => {
            const isOriginScoped = (user?.assignedHostelIds ?? []).includes(req.currentHostelId);
            const actionable =
              (req.status === 'pending' || req.status === 'under_review') && isOriginScoped;
            return (
              <Card key={req.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="indigo">{req.requestCode}</Badge>
                    <span className="text-sm font-bold text-slate-900">
                      {req.studentName} ({req.registrationNumber})
                    </span>
                    <StatusBadge status={req.status} />
                  </div>
                  <span className="text-xs text-slate-500">{formatRelativeTime(req.createdAt)}</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <p className="text-slate-500">Current Room</p>
                    <p className="font-semibold text-slate-900">
                      {req.currentHostelName} • {req.currentRoomNumber} ({req.currentBedNumber})
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Requested Preference</p>
                    <p className="font-semibold text-slate-900">
                      {req.preferredRoomNumber
                        ? `Room ${req.preferredRoomNumber}`
                        : req.preferredRoomType ?? 'Any Vacant Room'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Outcome</p>
                    <p className="font-semibold text-slate-900">
                      {req.allocatedRoomNumber
                        ? `Transferred → ${req.allocatedRoomNumber} (${req.allocatedBedNumber})`
                        : req.rejectionReason || req.reviewNotes || 'Awaiting review'}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-700">
                  <strong className="text-slate-900">Student Reason:</strong> {req.reason}
                </p>

                {actionable ? (
                  <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                    {req.status === 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
                        onClick={() => openReviewModal(req, 'under_review')}
                      >
                        Mark Under Review
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
                      onClick={() => openReviewModal(req, 'reject')}
                    >
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      onClick={() => openReviewModal(req, 'approve')}
                    >
                      Approve & Transfer
                    </Button>
                  </div>
                ) : (
                  (req.status === 'pending' || req.status === 'under_review') &&
                  !isOriginScoped && (
                    <div className="border-t border-slate-100 pt-3 text-xs text-amber-700 font-medium">
                      Incoming cross-hostel transfer request — requires Admin approval or origin warden review.
                    </div>
                  )
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Room Change Decision Modal */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={
          reviewDecision === 'approve'
            ? `Approve & Transfer ${reviewTarget?.requestCode ?? ''}`
            : reviewDecision === 'reject'
              ? `Reject Request ${reviewTarget?.requestCode ?? ''}`
              : `Mark Under Review — ${reviewTarget?.requestCode ?? ''}`
        }
        description={
          reviewTarget
            ? `${reviewTarget.studentName} (Currently Room ${reviewTarget.currentRoomNumber})`
            : ''
        }
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="rcr-review-form"
              variant={reviewDecision === 'reject' ? 'danger' : 'primary'}
              isLoading={reviewSubmitting}
              disabled={reviewDecision === 'approve' && vacantRoomsForTransfer.length === 0}
            >
              {reviewDecision === 'approve'
                ? 'Confirm Transfer'
                : reviewDecision === 'reject'
                  ? 'Confirm Rejection'
                  : 'Save Status'}
            </Button>
          </div>
        }
      >
        <form id="rcr-review-form" onSubmit={handleReviewSubmit} className="space-y-4">
          {reviewDecision === 'approve' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Destination Room (Validated Capacity)
              </label>
              {vacantRoomsForTransfer.length === 0 ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  No vacant rooms are available in your assigned hostel scope to complete this transfer.
                </div>
              ) : (
                <Select
                  value={targetRoomId}
                  onChange={(e) => setTargetRoomId(e.target.value)}
                  options={vacantRoomsForTransfer.map((r) => ({
                    value: r.id,
                    label: `Room ${r.roomNumber} (${r.type}) — ${r.availableBeds} vacant bed(s) • Floor ${r.floor}`,
                  }))}
                />
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {reviewDecision === 'reject' ? 'Mandatory Rejection Reason *' : 'Reviewer Notes (Optional)'}
            </label>
            <textarea
              rows={3}
              required={reviewDecision === 'reject'}
              minLength={reviewDecision === 'reject' ? 5 : 0}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder={
                reviewDecision === 'reject'
                  ? 'Explain why this transfer request cannot be approved right now...'
                  : 'Optional note for the student...'
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
