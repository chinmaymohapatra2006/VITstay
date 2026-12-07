import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Edit3,
  GraduationCap,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorState,
  Input,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { studentService } from '../../services/studentService';
import { formatDate } from '../../utils/formatters';

export function StudentProfilePage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const fetcher = useCallback(() => studentService.getProfile(), []);
  const { data, loading, error, refetch } = useFetch(fetcher);

  const [isEditing, setIsEditing] = useState(false);
  const [phone, setPhone] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [formErrors, setFormErrors] = useState<{
    phone?: string;
    guardianName?: string;
    guardianPhone?: string;
  }>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (data?.student) {
      setPhone(data.student.phone);
      setGuardianName(data.student.guardianName);
      setGuardianPhone(data.student.guardianPhone);
    }
  }, [data]);

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load Profile"
        message={error || 'Could not retrieve your student profile.'}
        onRetry={refetch}
      />
    );
  }

  const { user, student, hostel, room } = data;

  const startEditing = () => {
    setPhone(student.phone);
    setGuardianName(student.guardianName);
    setGuardianPhone(student.guardianPhone);
    setFormErrors({});
    setSaveError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setPhone(student.phone);
    setGuardianName(student.guardianName);
    setGuardianPhone(student.guardianPhone);
    setFormErrors({});
    setSaveError(null);
    setIsEditing(false);
  };

  const validate = (): boolean => {
    const errors: typeof formErrors = {};
    const phoneRegex = /^[+\d\s()-]{8,20}$/;

    if (!phone.trim() || !phoneRegex.test(phone.trim())) {
      errors.phone = 'Enter a valid phone number (8–20 characters).';
    }
    if (!guardianName.trim() || guardianName.trim().length < 2) {
      errors.guardianName = 'Emergency contact name must be at least 2 characters.';
    }
    if (!guardianPhone.trim() || !phoneRegex.test(guardianPhone.trim())) {
      errors.guardianPhone = 'Enter a valid emergency contact phone number.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (!validate()) return;

    setSaving(true);
    try {
      await studentService.updateProfile({
        phone: phone.trim(),
        guardianName: guardianName.trim(),
        guardianPhone: guardianPhone.trim(),
      });
      await Promise.all([refetch(), refreshUser()]);
      setIsEditing(false);
      showToast({
        variant: 'success',
        title: 'Profile updated',
        description: 'Your contact and emergency details have been saved.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile.';
      setSaveError(msg);
      showToast({
        variant: 'error',
        title: 'Update failed',
        description: msg,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Verified student identity, academic details & editable contact preferences"
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'My Profile' },
        ]}
        actions={
          !isEditing ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Edit3 className="h-4 w-4" />}
              onClick={startEditing}
            >
              Edit Profile
            </Button>
          ) : undefined
        }
      />

      {/* Profile Header Summary */}
      <Card>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar initials={user.avatarInitials} size="lg" tone="indigo" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{student.fullName}</h2>
                <Badge variant="indigo">{student.registrationNumber}</Badge>
                <StatusBadge status={user.status} />
              </div>
              <p className="text-sm text-slate-600">{student.program}</p>
              <p className="text-xs text-slate-500">
                {user.department || 'University Campus'} • Year {student.yearOfStudy}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
              <p className="text-slate-500">Hostel & Room</p>
              <p className="font-semibold text-slate-900">
                {room.id === 'unassigned' || room.roomNumber === 'Unassigned'
                  ? 'Room Allocation Pending'
                  : `${hostel.code} • Room ${room.roomNumber}${student.bedNumber ? ` (${student.bedNumber})` : ''}`}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
              <p className="text-slate-500">Hostel Fee Status</p>
              <div className="mt-0.5">
                <StatusBadge status={student.feeStatus} />
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Read-only Institutional & Hostel Details */}
        <Card>
          <CardHeader
            title="Academic & Hostel Assignment"
            subtitle="Managed by University & Hostel Administration"
            action={<Lock className="h-4 w-4 text-slate-400" />}
          />
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div>
              <dt className="text-slate-500 flex items-center gap-1.5">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Student ID</span>
              </dt>
              <dd className="mt-1 font-mono font-semibold text-slate-900">
                {student.registrationNumber}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                <span>University Email</span>
              </dt>
              <dd className="mt-1 font-medium text-slate-900 break-all">{student.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Department / School</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {user.department || 'Computer Science & Engineering'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Program & Year</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {student.program} (Year {student.yearOfStudy})
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" />
                <span>Assigned Hostel</span>
              </dt>
              <dd className="mt-1 font-semibold text-slate-900">{hostel.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Room & Bed</dt>
              <dd className="mt-1 font-semibold text-indigo-700">
                {room.id === 'unassigned' || room.roomNumber === 'Unassigned'
                  ? 'Unassigned'
                  : `Room ${room.roomNumber}${student.bedNumber ? ` (${student.bedNumber})` : ''}`}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Residence Status</dt>
              <dd className="mt-1">
                <StatusBadge status={student.status} />
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Check-In Date</dt>
              <dd className="mt-1 font-medium text-slate-900">{formatDate(student.checkInDate)}</dd>
            </div>
          </dl>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
            <span>
              Student ID, role, hostel block, and room allocation are read-only for security and can
              only be updated by Hostel Administration.
            </span>
          </div>
        </Card>

        {/* Editable Contact & Emergency Contact */}
        <Card>
          <CardHeader
            title="Contact & Emergency Information"
            subtitle={
              isEditing
                ? 'Edit your phone and emergency guardian details'
                : 'Fields you can keep up to date'
            }
            action={<Phone className="h-4 w-4 text-slate-400" />}
          />

          {saveError && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {saveError}
            </div>
          )}

          {isEditing ? (
            <form onSubmit={handleSave} className="space-y-4">
              <Input
                label="Personal Phone Number"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (formErrors.phone) setFormErrors((p) => ({ ...p, phone: undefined }));
                }}
                error={formErrors.phone}
                placeholder="+91 98765 43210"
              />
              <Input
                label="Emergency Guardian Name"
                value={guardianName}
                onChange={(e) => {
                  setGuardianName(e.target.value);
                  if (formErrors.guardianName)
                    setFormErrors((p) => ({ ...p, guardianName: undefined }));
                }}
                error={formErrors.guardianName}
                placeholder="Parent or local guardian full name"
              />
              <Input
                label="Emergency Guardian Phone"
                value={guardianPhone}
                onChange={(e) => {
                  setGuardianPhone(e.target.value);
                  if (formErrors.guardianPhone)
                    setFormErrors((p) => ({ ...p, guardianPhone: undefined }));
                }}
                error={formErrors.guardianPhone}
                placeholder="+91 98111 22334"
              />

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<X className="h-4 w-4" />}
                  onClick={cancelEditing}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  leftIcon={<Check className="h-4 w-4" />}
                  isLoading={saving}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <dl className="space-y-3.5 text-xs">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <dt className="text-slate-500">Personal Phone Number</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{student.phone}</dd>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Emergency Contact / Guardian</span>
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">
                    {student.guardianName}
                  </dd>
                  <dd className="mt-0.5 text-xs text-slate-600">{student.guardianPhone}</dd>
                </div>
              </dl>

              <div className="pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                  onClick={startEditing}
                >
                  Update Contact Details
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
