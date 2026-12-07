import { useCallback, useState } from 'react';
import {
  Building2,
  Edit3,
  Layers,
  MapPin,
  PlusCircle,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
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
import { roomService } from '../../services/roomService';
import { Hostel } from '../../types';

export function AdminHostelsPage() {
  const { showToast } = useToast();

  const fetcher = useCallback(async () => {
    const [hostelsRes, analytics] = await Promise.all([
      hostelService.getHostels(),
      roomService.getAnalytics(),
    ]);
    return { hostels: hostelsRes.hostels, analytics };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  // Create Hostel Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'Men' | 'Women'>('Men');
  const [totalFloors, setTotalFloors] = useState('4');
  const [messHallName, setMessHallName] = useState('');
  const [location, setLocation] = useState('');
  const [initialBuildingName, setInitialBuildingName] = useState('Main Wing');
  const [savingHostel, setSavingHostel] = useState(false);

  // Edit Hostel Modal
  const [editTarget, setEditTarget] = useState<Hostel | null>(null);
  const [editName, setEditName] = useState('');
  const [editMess, setEditMess] = useState('');
  const [editWarden, setEditWarden] = useState('');
  const [editStatus, setEditStatus] = useState<'operational' | 'maintenance'>('operational');
  const [updatingHostel, setUpdatingHostel] = useState(false);

  // Add Block/Wing Modal
  const [blockHostel, setBlockHostel] = useState<Hostel | null>(null);
  const [blockName, setBlockName] = useState('');
  const [blockFloors, setBlockFloors] = useState('4');
  const [savingBlock, setSavingBlock] = useState(false);

  const handleCreateHostel = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHostel(true);
    try {
      await roomService.createHostel({
        code,
        name,
        category,
        totalFloors: Number(totalFloors) || 4,
        messHallName,
        location: location || undefined,
        initialBuildingName: initialBuildingName || 'Main Wing',
      });
      showToast({ title: `Created hostel ${name} (${code.toUpperCase()})`, variant: 'success' });
      setCreateOpen(false);
      setCode('');
      setName('');
      setMessHallName('');
      setLocation('');
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to create hostel',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingHostel(false);
    }
  };

  const openEditModal = (h: Hostel) => {
    setEditTarget(h);
    setEditName(h.name);
    setEditMess(h.messHallName);
    setEditWarden(h.wardenName);
    setEditStatus(h.status);
  };

  const handleUpdateHostel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setUpdatingHostel(true);
    try {
      await roomService.updateHostel(editTarget.id, {
        name: editName,
        messHallName: editMess,
        wardenName: editWarden,
        status: editStatus,
      });
      showToast({ title: `Updated hostel ${editName}`, variant: 'success' });
      setEditTarget(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to update hostel',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setUpdatingHostel(false);
    }
  };

  const handleAddBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockHostel) return;
    setSavingBlock(true);
    try {
      await roomService.addBuilding(blockHostel.id, {
        name: blockName,
        floors: Number(blockFloors) || 4,
      });
      showToast({ title: `Added block '${blockName}' to ${blockHostel.name}`, variant: 'success' });
      setBlockHostel(null);
      setBlockName('');
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to add block',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingBlock(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return <ErrorState title="Unable to load Hostels" message={error || 'Error'} onRetry={refetch} />;
  }

  const { hostels, analytics } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hostel & Block Inventory"
        subtitle="Manage residential blocks, wings, facilities, warden assignments, and dining halls"
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Hostels' },
        ]}
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={<PlusCircle className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Add Hostel
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Hostels"
          value={analytics.summary.totalHostels}
          subtitle="Campus residential blocks"
          icon={<Building2 className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Total Active Rooms"
          value={analytics.summary.totalRooms}
          subtitle={`${analytics.summary.totalCapacity} total bed capacity`}
          icon={<Layers className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="Occupied Beds"
          value={analytics.summary.occupiedBeds}
          subtitle={`${analytics.summary.occupancyRate}% overall utilization`}
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          title="Vacant Beds"
          value={analytics.summary.availableBeds}
          subtitle={`${analytics.summary.maintenanceRooms} room(s) in maintenance`}
          icon={<UtensilsCrossed className="h-5 w-5" />}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {hostels.map((hostel) => {
          const stats = analytics.hostelBreakdown.find((b) => b.hostelId === hostel.id);
          return (
            <Card key={hostel.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="indigo">{hostel.code}</Badge>
                    <h3 className="text-base font-bold text-slate-900">{hostel.name}</h3>
                    <Badge variant="slate">{hostel.category}&apos;s Hostel</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {hostel.location || 'VITStay Central Campus'} • {hostel.totalFloors} Floors
                  </p>
                </div>
                <StatusBadge status={hostel.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-slate-500">Active Rooms</p>
                  <p className="font-bold text-slate-900">{stats?.totalRooms ?? hostel.totalRooms}</p>
                </div>
                <div>
                  <p className="text-slate-500">Occupancy</p>
                  <p className="font-bold text-indigo-700">
                    {stats ? `${stats.occupiedBeds}/${stats.totalCapacity} (${stats.occupancyRate}%)` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Lead Warden</p>
                  <p className="font-semibold text-slate-900 truncate">{hostel.wardenName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Mess Hall</p>
                  <p className="font-semibold text-slate-900 truncate">{hostel.messHallName}</p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Blocks / Wings ({hostel.buildings.length})
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<PlusCircle className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setBlockHostel(hostel);
                      setBlockName('');
                      setBlockFloors(String(hostel.totalFloors));
                    }}
                  >
                    Add Wing
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {hostel.buildings.map((bld) => (
                    <div
                      key={bld.id}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    >
                      <span className="font-semibold text-slate-900">{bld.name}</span>
                      <span className="text-slate-500"> • {bld.floors} floors</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {(hostel.facilities ?? []).slice(0, 3).map((f) => (
                    <Badge key={f} variant="slate">
                      {f}
                    </Badge>
                  ))}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                  onClick={() => openEditModal(hostel)}
                >
                  Edit Hostel
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add Hostel Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add New Hostel Block"
        description="Create a residential hostel building and initial wing"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-hostel-form" isLoading={savingHostel}>
              Create Hostel
            </Button>
          </div>
        }
      >
        <form id="create-hostel-form" onSubmit={handleCreateHostel} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="create-hostel-code" className="block text-xs font-semibold text-slate-700 mb-1">
                Hostel Code *
              </label>
              <Input
                id="create-hostel-code"
                required
                placeholder="e.g., LH-D"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="create-hostel-category" className="block text-xs font-semibold text-slate-700 mb-1">
                Category *
              </label>
              <Select
                id="create-hostel-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as 'Men' | 'Women')}
                options={[
                  { value: 'Men', label: "Men's Hostel" },
                  { value: 'Women', label: "Women's Hostel" },
                ]}
              />
            </div>
          </div>

          <div>
            <label htmlFor="create-hostel-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Hostel Name *
            </label>
            <Input
              id="create-hostel-name"
              required
              placeholder="e.g., Coral Block (LH-D)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="create-hostel-floors" className="block text-xs font-semibold text-slate-700 mb-1">
                Floors *
              </label>
              <Input
                id="create-hostel-floors"
                type="number"
                min={1}
                max={20}
                required
                value={totalFloors}
                onChange={(e) => setTotalFloors(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="create-hostel-wing" className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Wing *
              </label>
              <Input
                id="create-hostel-wing"
                required
                value={initialBuildingName}
                onChange={(e) => setInitialBuildingName(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="create-hostel-mess" className="block text-xs font-semibold text-slate-700 mb-1">
              Assigned Dining Hall Name *
            </label>
            <Input
              id="create-hostel-mess"
              required
              placeholder="e.g., Coral Terrace Dining"
              value={messHallName}
              onChange={(e) => setMessHallName(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="create-hostel-location" className="block text-xs font-semibold text-slate-700 mb-1">
              Campus Location
            </label>
            <Input
              id="create-hostel-location"
              placeholder="e.g., East Academic Enclave"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Edit Hostel Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit ${editTarget?.name ?? ''}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-hostel-form" isLoading={updatingHostel}>
              Save Changes
            </Button>
          </div>
        }
      >
        <form id="edit-hostel-form" onSubmit={handleUpdateHostel} className="space-y-4">
          <div>
            <label htmlFor="edit-hostel-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Hostel Name
            </label>
            <Input id="edit-hostel-name" required value={editName} onChange={(e) => setEditName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-hostel-mess" className="block text-xs font-semibold text-slate-700 mb-1">
              Dining Hall Name
            </label>
            <Input id="edit-hostel-mess" required value={editMess} onChange={(e) => setEditMess(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-hostel-warden" className="block text-xs font-semibold text-slate-700 mb-1">
                Lead Warden
              </label>
              <Input id="edit-hostel-warden" required value={editWarden} onChange={(e) => setEditWarden(e.target.value)} />
            </div>
            <div>
              <label htmlFor="edit-hostel-status" className="block text-xs font-semibold text-slate-700 mb-1">
                Status
              </label>
              <Select
                id="edit-hostel-status"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as 'operational' | 'maintenance')}
                options={[
                  { value: 'operational', label: 'Operational' },
                  { value: 'maintenance', label: 'Maintenance' },
                ]}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Add Block/Wing Modal */}
      <Modal
        isOpen={Boolean(blockHostel)}
        onClose={() => setBlockHostel(null)}
        title={`Add Wing to ${blockHostel?.name ?? ''}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setBlockHostel(null)}>
              Cancel
            </Button>
            <Button type="submit" form="add-block-form" isLoading={savingBlock}>
              Add Wing
            </Button>
          </div>
        }
      >
        <form id="add-block-form" onSubmit={handleAddBuilding} className="space-y-4">
          <div>
            <label htmlFor="add-block-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Wing / Block Name *
            </label>
            <Input
              id="add-block-name"
              required
              placeholder="e.g., South Annex"
              value={blockName}
              onChange={(e) => setBlockName(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="add-block-floors" className="block text-xs font-semibold text-slate-700 mb-1">
              Floors *
            </label>
            <Input
              id="add-block-floors"
              type="number"
              min={1}
              max={20}
              required
              value={blockFloors}
              onChange={(e) => setBlockFloors(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
