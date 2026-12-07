import { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BedDouble,
  Building2,
  CheckCircle2,
  PlusCircle,
  Trash2,
  UserCheck,
  UserMinus,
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
  ConfirmDialog,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  SearchInput,
  Select,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { hostelService } from '../../services/hostelService';
import { roomService } from '../../services/roomService';
import { RoomChangeRequest, RoomType, StudentRecord } from '../../types';
import { formatDateTime, formatRelativeTime } from '../../utils/formatters';

const ROOM_TYPES: { value: RoomType; label: string }[] = [
  { value: 'Single AC', label: 'Single AC' },
  { value: 'Twin AC', label: 'Twin AC' },
  { value: 'Twin Non-AC', label: 'Twin Non-AC' },
  { value: 'Triple Non-AC', label: 'Triple Non-AC' },
];

export function AdminRoomsAllocationsPage() {
  const { showToast } = useToast();

  const [tab, setTab] = useState<'rooms' | 'allocations' | 'changes'>('rooms');
  const [hostelFilter, setHostelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Create Room Modal
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [newHostelId, setNewHostelId] = useState('hostel-1');
  const [newBuildingId, setNewBuildingId] = useState('');
  const [newRoomNum, setNewRoomNum] = useState('');
  const [newFloor, setNewFloor] = useState('1');
  const [newType, setNewType] = useState<RoomType>('Twin AC');
  const [newCapacity, setNewCapacity] = useState('2');
  const [savingRoom, setSavingRoom] = useState(false);

  // Assign / Reassign Student Modal
  const [assignStudent, setAssignStudent] = useState<StudentRecord | null>(null);
  const [targetRoomId, setTargetRoomId] = useState('');
  const [assignRemarks, setAssignRemarks] = useState('');
  const [savingAssign, setSavingAssign] = useState(false);

  // Review Room Change Modal
  const [reviewRcr, setReviewRcr] = useState<RoomChangeRequest | null>(null);
  const [reviewDecision, setReviewDecision] = useState<'approve' | 'reject'>('approve');
  const [rcrTargetRoomId, setRcrTargetRoomId] = useState('');
  const [rcrNote, setRcrNote] = useState('');
  const [savingRcr, setSavingRcr] = useState(false);

  // Destructive confirmation modals
  const [deactivateTarget, setDeactivateTarget] = useState<{ id: string; roomNumber: string } | null>(null);
  const [deactivating, setDeactivating] = useState(false);
  const [releaseTarget, setReleaseTarget] = useState<StudentRecord | null>(null);
  const [releasing, setReleasing] = useState(false);

  const fetcher = useCallback(async () => {
    const [hostelsRes, roomsRes, studentsRes, analyticsRes, allocRes, rcrRes] = await Promise.all([
      hostelService.getHostels(),
      roomService.getDetailedRooms(),
      hostelService.getStudents(),
      roomService.getAnalytics(),
      roomService.getAllocations(),
      roomService.getRoomChanges(),
    ]);
    return {
      hostels: hostelsRes.hostels,
      rooms: roomsRes.rooms,
      students: studentsRes.students,
      analytics: analyticsRes,
      allocations: allocRes.allocations,
      roomChanges: rcrRes.roomChangeRequests,
    };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  const hostels = data?.hostels ?? [];
  const rooms = data?.rooms ?? [];
  const students = data?.students ?? [];
  const analytics = data?.analytics;
  const allocations = data?.allocations ?? [];
  const roomChanges = data?.roomChanges ?? [];

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (hostelFilter !== 'all' && r.hostelId !== hostelFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          r.roomNumber.toLowerCase().includes(q) ||
          r.hostelName.toLowerCase().includes(q) ||
          r.type.toLowerCase().includes(q) ||
          r.occupants.some((o) => o.fullName.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [rooms, hostelFilter, statusFilter, search]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (hostelFilter !== 'all' && s.hostelId !== hostelFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.registrationNumber.toLowerCase().includes(q) ||
          s.program.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, hostelFilter, search]);

  const filteredRoomChanges = useMemo(() => {
    return roomChanges.filter((rc) => {
      if (
        hostelFilter !== 'all' &&
        rc.currentHostelId !== hostelFilter &&
        rc.preferredHostelId !== hostelFilter
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          rc.requestCode.toLowerCase().includes(q) ||
          rc.studentName.toLowerCase().includes(q) ||
          rc.registrationNumber.toLowerCase().includes(q) ||
          rc.currentRoomNumber.toLowerCase().includes(q) ||
          (rc.preferredRoomNumber ?? '').toLowerCase().includes(q) ||
          rc.reason.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [roomChanges, hostelFilter, search]);

  const targetCategory = useMemo(() => {
    const sourceHostelId = assignStudent?.hostelId || reviewRcr?.currentHostelId;
    if (!sourceHostelId) return undefined;
    return hostels.find((h) => h.id === sourceHostelId)?.category;
  }, [assignStudent, reviewRcr, hostels]);

  const availableRooms = useMemo(
    () =>
      rooms.filter((r) => {
        if (r.active === false || r.status === 'maintenance' || r.availableBeds <= 0) return false;
        if (r.id === assignStudent?.roomId || r.id === reviewRcr?.currentRoomId) return false;
        if (targetCategory) {
          const roomHostel = hostels.find((h) => h.id === r.hostelId);
          if (roomHostel && roomHostel.category !== targetCategory) return false;
        }
        return true;
      }),
    [rooms, hostels, assignStudent, reviewRcr, targetCategory]
  );

  const selectedHostelBuildings = useMemo(() => {
    return (hostels.find((h) => h.id === newHostelId)?.buildings ?? []).filter((b) => b.active);
  }, [hostels, newHostelId]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const bId = newBuildingId || selectedHostelBuildings[0]?.id || '';
    if (!bId) {
      showToast({ title: 'Selected hostel has no blocks/wings configured', variant: 'error' });
      return;
    }
    setSavingRoom(true);
    try {
      await roomService.createRoom({
        hostelId: newHostelId,
        buildingId: bId,
        roomNumber: newRoomNum,
        floor: Number(newFloor) || 1,
        type: newType,
        capacity: Number(newCapacity) || 2,
      });
      showToast({ title: `Created room ${newRoomNum.toUpperCase()}`, variant: 'success' });
      setCreateRoomOpen(false);
      setNewRoomNum('');
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to create room',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingRoom(false);
    }
  };

  const handleConfirmDeactivateRoom = async () => {
    if (!deactivateTarget) return;
    setDeactivating(true);
    try {
      await roomService.deleteOrDeactivateRoom(deactivateTarget.id, 'deactivate');
      showToast({ title: `Deactivated empty room ${deactivateTarget.roomNumber}`, variant: 'info' });
      setDeactivateTarget(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Cannot deactivate room',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setDeactivating(false);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignStudent || !targetRoomId) return;
    setSavingAssign(true);
    try {
      await roomService.allocateStudent({
        studentId: assignStudent.id,
        targetRoomId,
        remarks: assignRemarks || undefined,
      });
      showToast({ title: `Updated room allocation for ${assignStudent.fullName}`, variant: 'success' });
      setAssignStudent(null);
      setAssignRemarks('');
      await refetch();
    } catch (err) {
      showToast({
        title: 'Allocation failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingAssign(false);
    }
  };

  const handleConfirmReleaseStudent = async () => {
    if (!releaseTarget) return;
    setReleasing(true);
    try {
      await roomService.releaseStudentAllocation(releaseTarget.id, 'Released via Admin Allocation Console');
      showToast({ title: `Released room allocation for ${releaseTarget.fullName}`, variant: 'info' });
      setReleaseTarget(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Release failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setReleasing(false);
    }
  };

  const handleReviewRcrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewRcr) return;
    setSavingRcr(true);
    try {
      await roomService.reviewRoomChange(reviewRcr.id, {
        decision: reviewDecision,
        targetRoomId: reviewDecision === 'approve' ? rcrTargetRoomId : undefined,
        remarks: reviewDecision === 'approve' ? rcrNote : undefined,
        rejectionReason: reviewDecision === 'reject' ? rcrNote : undefined,
      });
      showToast({ title: `Updated room-change request ${reviewRcr.requestCode}`, variant: 'success' });
      setReviewRcr(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Review failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingRcr(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error || !analytics) {
    return <ErrorState title="Unable to load Rooms & Allocations" message={error || 'Error'} onRetry={refetch} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rooms & Student Allocations"
        subtitle="Campus-wide room inventory, capacity validation, student room assignments & analytics"
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Rooms & Allocations' },
        ]}
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={<PlusCircle className="h-4 w-4" />}
            onClick={() => {
              setNewHostelId(hostels[0]?.id ?? 'hostel-1');
              setNewBuildingId(hostels[0]?.buildings[0]?.id ?? '');
              setCreateRoomOpen(true);
            }}
          >
            Add Room
          </Button>
        }
      />

      {/* Analytics KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Campus Occupancy"
          value={`${analytics.summary.occupancyRate}%`}
          subtitle={`${analytics.summary.occupiedBeds} / ${analytics.summary.totalCapacity} beds occupied`}
          icon={<Users className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Available Beds"
          value={analytics.summary.availableBeds}
          subtitle={`${analytics.summary.totalRooms} active rooms campus-wide`}
          icon={<BedDouble className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="Maintenance Rooms"
          value={analytics.summary.maintenanceRooms}
          subtitle="Excluded from active allocation"
          icon={<Wrench className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Pending Transfers"
          value={analytics.summary.pendingRoomChanges}
          subtitle="Student room-change requests"
          icon={<ArrowLeftRight className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      {/* Analytics Chart */}
      <Card>
        <CardHeader
          title="Hostel Capacity vs Occupied Beds"
          subtitle="Live synchronized room utilization across all hostels"
          action={<Building2 className="h-4 w-4 text-slate-400" />}
        />
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.hostelBreakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="hostelCode" tick={{ fontSize: 12, fill: '#475569' }} />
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
              onClick={() => setTab('rooms')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                tab === 'rooms' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Room Inventory ({rooms.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('allocations')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                tab === 'allocations'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Student Allocations ({students.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('changes')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                tab === 'changes'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Room-Change Queue ({roomChanges.length})
            </button>
          </div>

          <div
            className={`grid grid-cols-1 gap-2 ${
              tab === 'rooms' ? 'sm:grid-cols-3 lg:w-[540px]' : 'sm:grid-cols-2 lg:w-[420px]'
            }`}
          >
            <SearchInput
              placeholder="Search room, student, reg no..."
              value={search}
              onChange={setSearch}
            />
            <Select
              value={hostelFilter}
              onChange={(e) => setHostelFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Hostels' },
                ...hostels.map((h) => ({ value: h.id, label: h.name })),
              ]}
            />
            {tab === 'rooms' && (
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Room Statuses' },
                  { value: 'available', label: 'Available' },
                  { value: 'partial', label: 'Partial' },
                  { value: 'occupied', label: 'Full' },
                  { value: 'maintenance', label: 'Maintenance' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
              />
            )}
          </div>
        </div>
      </Card>

      {tab === 'rooms' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredRooms.map((room) => (
            <Card key={room.id} className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {room.hostelCode} • {room.roomNumber}
                      </h3>
                      <Badge variant="slate">{room.type}</Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {room.hostelName} • {room.buildingName} • Floor {room.floor}
                    </p>
                  </div>
                  <StatusBadge status={room.status} />
                </div>

                <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span>
                    Occupied: <strong>{room.occupiedCount}</strong> / {room.capacity}
                  </span>
                  <span className="font-semibold text-emerald-700">{room.availableBeds} vacant</span>
                </div>

                <div className="mt-2.5 space-y-1">
                  {room.occupants.map((o) => (
                    <div
                      key={o.studentId}
                      className="flex items-center justify-between text-xs text-slate-700 rounded-lg border border-slate-100 px-2.5 py-1"
                    >
                      <span>
                        {o.fullName} ({o.registrationNumber})
                      </span>
                      <Badge variant="indigo">{o.bedNumber}</Badge>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                {room.occupiedCount === 0 && room.active !== false && (
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
                    onClick={() => setDeactivateTarget({ id: room.id, roomNumber: room.roomNumber })}
                  >
                    Deactivate
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'allocations' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredStudents.map((s) => {
              const room = rooms.find((r) => r.id === s.roomId);
              const hostel = hostels.find((h) => h.id === s.hostelId);
              return (
                <Card key={s.id} className="flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {s.fullName}{' '}
                        <span className="font-mono text-xs text-indigo-700">
                          ({s.registrationNumber})
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {s.program} • Year {s.yearOfStudy}
                      </p>
                    </div>
                    <Badge variant={s.roomId ? 'emerald' : 'amber'}>
                      {s.roomId ? `${hostel?.code ?? ''} ${room?.roomNumber ?? ''}` : 'Unassigned'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                    <span>
                      Current Bed: <strong>{s.bedNumber || 'None'}</strong>
                    </span>
                    <div className="flex gap-2">
                      {s.roomId && (
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<UserMinus className="h-3.5 w-3.5 text-rose-600" />}
                          onClick={() => setReleaseTarget(s)}
                        >
                          Release
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="primary"
                        leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setAssignStudent(s);
                          const studentCategory = hostels.find((h) => h.id === s.hostelId)?.category;
                          const firstAvail = rooms.find((r) => {
                            if (
                              r.active === false ||
                              r.status === 'maintenance' ||
                              r.availableBeds <= 0 ||
                              r.id === s.roomId
                            ) {
                              return false;
                            }
                            if (studentCategory) {
                              const rh = hostels.find((h) => h.id === r.hostelId);
                              if (rh && rh.category !== studentCategory) return false;
                            }
                            return true;
                          });
                          setTargetRoomId(firstAvail?.id ?? '');
                          setAssignRemarks('');
                        }}
                      >
                        {s.roomId ? 'Reassign' : 'Assign Room'}
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader
              title="Recent Allocation Audit Trail"
              subtitle="Chronological history of student bed assignments, transfers & releases"
            />
            <div className="space-y-2">
              {allocations.slice(0, 10).map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-900">
                      {a.studentName} ({a.registrationNumber})
                    </span>{' '}
                    —{' '}
                    <span className="text-slate-600">
                      {a.action === 'released'
                        ? `Released from ${a.fromRoomNumber}`
                        : a.fromRoomNumber
                          ? `Transferred ${a.fromRoomNumber} → ${a.roomNumber} (${a.bedNumber})`
                          : `Assigned ${a.roomNumber} (${a.bedNumber})`}
                    </span>
                  </div>
                  <div className="text-slate-500">
                    By {a.actorName} • {formatDateTime(a.allocatedAt)}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'changes' && (
        <div className="space-y-4">
          {filteredRoomChanges.length === 0 ? (
            <Card>
              <EmptyState
                icon={<ArrowLeftRight className="h-6 w-6" />}
                title="No Room-Change Requests"
                description="No campus room-change requests match your current filter."
              />
            </Card>
          ) : (
            filteredRoomChanges.map((req) => {
              const actionable = req.status === 'pending' || req.status === 'under_review';
              return (
                <Card key={req.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="indigo">{req.requestCode}</Badge>
                      <span className="text-sm font-bold text-slate-900">
                        {req.studentName} ({req.registrationNumber})
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                    <span className="text-xs text-slate-500">{formatRelativeTime(req.createdAt)}</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong>Current:</strong> {req.currentHostelName} Room {req.currentRoomNumber} •{' '}
                    <strong>Preference:</strong>{' '}
                    {req.preferredRoomNumber ? `Room ${req.preferredRoomNumber}` : req.preferredRoomType ?? 'Any'}{' '}
                    • <strong>Reason:</strong> {req.reason}
                  </p>
                  {actionable && (
                    <div className="flex justify-end gap-2 border-t border-slate-100 pt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
                        onClick={() => {
                          setReviewRcr(req);
                          setReviewDecision('reject');
                          setRcrNote('');
                        }}
                      >
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setReviewRcr(req);
                          setReviewDecision('approve');
                          const sourceCategory = hostels.find(
                            (h) => h.id === req.currentHostelId
                          )?.category;
                          const isCompatibleRoom = (r: (typeof rooms)[number]) => {
                            if (
                              r.active === false ||
                              r.status === 'maintenance' ||
                              r.availableBeds <= 0 ||
                              r.id === req.currentRoomId
                            ) {
                              return false;
                            }
                            if (sourceCategory) {
                              const rh = hostels.find((h) => h.id === r.hostelId);
                              if (rh && rh.category !== sourceCategory) return false;
                            }
                            return true;
                          };
                          const match = rooms.find(
                            (r) => r.id === req.preferredRoomId && isCompatibleRoom(r)
                          );
                          const firstAvail = rooms.find(isCompatibleRoom);
                          setRcrTargetRoomId(match?.id ?? firstAvail?.id ?? '');
                          setRcrNote('');
                        }}
                      >
                        Approve & Transfer
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Create Room Modal */}
      <Modal
        isOpen={createRoomOpen}
        onClose={() => setCreateRoomOpen(false)}
        title="Add Room to Hostel Inventory"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateRoomOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="admin-create-room" isLoading={savingRoom}>
              Create Room
            </Button>
          </div>
        }
      >
        <form id="admin-create-room" onSubmit={handleCreateRoom} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="admin-room-hostel" className="block text-xs font-semibold text-slate-700 mb-1">
                Hostel *
              </label>
              <Select
                id="admin-room-hostel"
                value={newHostelId}
                onChange={(e) => {
                  const hId = e.target.value;
                  setNewHostelId(hId);
                  setNewBuildingId(
                    hostels.find((h) => h.id === hId)?.buildings.find((b) => b.active)?.id ?? ''
                  );
                }}
                options={hostels.map((h) => ({ value: h.id, label: h.name }))}
              />
            </div>
            <div>
              <label htmlFor="admin-room-building" className="block text-xs font-semibold text-slate-700 mb-1">
                Wing / Block *
              </label>
              <Select
                id="admin-room-building"
                value={newBuildingId || selectedHostelBuildings[0]?.id || ''}
                onChange={(e) => setNewBuildingId(e.target.value)}
                options={selectedHostelBuildings.map((b) => ({ value: b.id, label: b.name }))}
              />
            </div>
            <div>
              <label htmlFor="admin-room-number" className="block text-xs font-semibold text-slate-700 mb-1">
                Room Number *
              </label>
              <Input
                id="admin-room-number"
                required
                placeholder="e.g., A-301"
                value={newRoomNum}
                onChange={(e) => setNewRoomNum(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="admin-room-floor" className="block text-xs font-semibold text-slate-700 mb-1">
                Floor *
              </label>
              <Input
                id="admin-room-floor"
                type="number"
                min={1}
                max={20}
                required
                value={newFloor}
                onChange={(e) => setNewFloor(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="admin-room-type" className="block text-xs font-semibold text-slate-700 mb-1">
                Room Type *
              </label>
              <Select
                id="admin-room-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as RoomType)}
                options={ROOM_TYPES}
              />
            </div>
            <div>
              <label htmlFor="admin-room-capacity" className="block text-xs font-semibold text-slate-700 mb-1">
                Capacity *
              </label>
              <Input
                id="admin-room-capacity"
                type="number"
                min={1}
                max={6}
                required
                value={newCapacity}
                onChange={(e) => setNewCapacity(e.target.value)}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Assign / Reassign Student Modal */}
      <Modal
        isOpen={Boolean(assignStudent)}
        onClose={() => setAssignStudent(null)}
        title={`Allocate Room — ${assignStudent?.fullName ?? ''}`}
        description={`Registration No: ${assignStudent?.registrationNumber ?? ''}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAssignStudent(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="admin-assign-form"
              isLoading={savingAssign}
              disabled={availableRooms.length === 0 || !targetRoomId}
            >
              Confirm Allocation
            </Button>
          </div>
        }
      >
        <form id="admin-assign-form" onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-assign-room" className="block text-xs font-semibold text-slate-700 mb-1">
              Target Room (Available Capacity Verified)
            </label>
            {availableRooms.length === 0 ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                No compatible rooms with available beds are currently open for transfer.
              </p>
            ) : (
              <Select
                id="admin-assign-room"
                value={targetRoomId}
                onChange={(e) => setTargetRoomId(e.target.value)}
                options={availableRooms.map((r) => ({
                  value: r.id,
                  label: `${r.hostelCode} • Room ${r.roomNumber} (${r.type}) — ${r.availableBeds} bed(s) free`,
                }))}
              />
            )}
          </div>
          <div>
            <label htmlFor="admin-assign-remarks" className="block text-xs font-semibold text-slate-700 mb-1">
              Remarks (Optional)
            </label>
            <Input
              id="admin-assign-remarks"
              placeholder="e.g., Administrative transfer"
              value={assignRemarks}
              onChange={(e) => setAssignRemarks(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Review Room Change Modal */}
      <Modal
        isOpen={Boolean(reviewRcr)}
        onClose={() => setReviewRcr(null)}
        title={`${reviewDecision === 'approve' ? 'Approve' : 'Reject'} ${reviewRcr?.requestCode ?? ''}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewRcr(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="admin-rcr-form"
              variant={reviewDecision === 'reject' ? 'danger' : 'primary'}
              isLoading={savingRcr}
              disabled={reviewDecision === 'approve' && (availableRooms.length === 0 || !rcrTargetRoomId)}
            >
              Confirm Decision
            </Button>
          </div>
        }
      >
        <form id="admin-rcr-form" onSubmit={handleReviewRcrSubmit} className="space-y-4">
          {reviewDecision === 'approve' && (
            <div>
              <label htmlFor="admin-rcr-room" className="block text-xs font-semibold text-slate-700 mb-1">
                Destination Room
              </label>
              {availableRooms.length === 0 ? (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                  No compatible rooms with available beds are currently open for transfer.
                </p>
              ) : (
                <Select
                  id="admin-rcr-room"
                  value={rcrTargetRoomId}
                  onChange={(e) => setRcrTargetRoomId(e.target.value)}
                  options={availableRooms.map((r) => ({
                    value: r.id,
                    label: `${r.hostelCode} • Room ${r.roomNumber} (${r.type}) — ${r.availableBeds} bed(s) free`,
                  }))}
                />
              )}
            </div>
          )}
          <div>
            <label htmlFor="admin-rcr-note" className="block text-xs font-semibold text-slate-700 mb-1">
              {reviewDecision === 'reject' ? 'Rejection Reason *' : 'Review Notes (Optional)'}
            </label>
            <textarea
              id="admin-rcr-note"
              rows={3}
              required={reviewDecision === 'reject'}
              minLength={reviewDecision === 'reject' ? 5 : 0}
              value={rcrNote}
              onChange={(e) => setRcrNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deactivateTarget)}
        title={`Deactivate Room ${deactivateTarget?.roomNumber ?? ''}?`}
        message="Deactivated rooms are excluded from active capacity and cannot accept student allocations."
        confirmLabel="Deactivate Room"
        variant="danger"
        isLoading={deactivating}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleConfirmDeactivateRoom}
      />

      <ConfirmDialog
        isOpen={Boolean(releaseTarget)}
        title={`Release Room Allocation for ${releaseTarget?.fullName ?? ''}?`}
        message="This will remove the student from their current bed and mark them as unassigned."
        confirmLabel="Release Allocation"
        variant="danger"
        isLoading={releasing}
        onClose={() => setReleaseTarget(null)}
        onConfirm={handleConfirmReleaseStudent}
      />
    </div>
  );
}
