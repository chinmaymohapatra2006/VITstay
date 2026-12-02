import { useCallback, useMemo, useState } from 'react';
import { Phone, ShieldCheck, Users } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Avatar,
  Badge,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  SearchInput,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { hostelService } from '../../services/hostelService';

export function WardenStudentsPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');

  const fetcher = useCallback(async () => {
    const [studentsRes, roomsRes] = await Promise.all([
      hostelService.getStudents(),
      hostelService.getRooms(),
    ]);
    return { students: studentsRes.students, rooms: roomsRes.rooms };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  const students = data?.students ?? [];
  const rooms = data?.rooms ?? [];

  const filtered = useMemo(() => {
    if (!search.trim()) return students;
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const room = rooms.find((r) => r.id === s.roomId);
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.registrationNumber.toLowerCase().includes(q) ||
        s.program.toLowerCase().includes(q) ||
        (room?.roomNumber ?? '').toLowerCase().includes(q)
      );
    });
  }, [students, rooms, search]);

  if (loading) return <DashboardSkeleton />;
  if (error) {
    return <ErrorState title="Unable to load Residents" message={error} onRetry={refetch} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hostel Residents Directory"
        subtitle={`Students assigned strictly within ${user?.fullName}'s hostel scope`}
        breadcrumbs={[
          { label: 'Warden Portal', to: '/warden/dashboard' },
          { label: 'Students' },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Scoped Residents"
          value={students.length}
          subtitle="Active in your assigned hostel(s)"
          icon={<Users className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Fee Paid"
          value={students.filter((s) => s.feeStatus === 'paid').length}
          subtitle="Cleared hostel fee status"
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="Currently On Leave"
          value={students.filter((s) => s.status === 'on_leave').length}
          subtitle="Approved outpass residents"
          icon={<Phone className="h-5 w-5" />}
          tone="amber"
        />
      </div>

      <Card padding="sm">
        <SearchInput
          placeholder="Search resident name, registration number, room, program..."
          value={search}
          onChange={setSearch}
        />
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No Residents Found"
            description="No residents in your hostel match the search query."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((s) => {
            const room = rooms.find((r) => r.id === s.roomId);
            const initials = s.fullName
              .split(' ')
              .map((p) => p[0])
              .join('');
            return (
              <Card key={s.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar initials={initials} size="md" tone="sky" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{s.fullName}</h3>
                      <p className="text-xs text-slate-500">
                        {s.registrationNumber} • Year {s.yearOfStudy} • {s.program}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">Room &amp; Bed</span>
                    <strong className="text-slate-900">
                      {room ? `Room ${room.roomNumber} (${s.bedNumber})` : 'Unassigned'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Resident Phone</span>
                    <strong className="text-slate-900">{s.phone}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Guardian Contact</span>
                    <strong className="text-slate-900">
                      {s.guardianName} ({s.guardianPhone})
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Fee Status</span>
                    <Badge variant={s.feeStatus === 'paid' ? 'emerald' : 'amber'}>
                      {s.feeStatus}
                    </Badge>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
