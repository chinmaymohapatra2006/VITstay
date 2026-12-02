import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES } from '../../config/complaints';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { complaintService } from '../../services/complaintService';
import {
  ComplaintCategory,
  ComplaintPriority,
  MaintenanceComplaint,
} from '../../types/services';
import { Button, Input, Modal, Select } from '../ui';

export interface ComplaintFormInitialValues {
  title?: string;
  category?: ComplaintCategory;
  description?: string;
  priority?: ComplaintPriority;
  location?: string;
}

interface ComplaintFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (complaint: MaintenanceComplaint) => void;
  defaultLocation?: string;
  initialValues?: ComplaintFormInitialValues;
}

export function ComplaintFormModal({
  isOpen,
  onClose,
  onCreated,
  defaultLocation = '',
  initialValues,
}: ComplaintFormModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [category, setCategory] = useState<ComplaintCategory>('Electrical');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('medium');
  const [attachmentNote, setAttachmentNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{
    title?: string;
    description?: string;
  }>({});

  useEffect(() => {
    if (!isOpen) return;
    setCategory(initialValues?.category || 'Electrical');
    setTitle(initialValues?.title || '');
    setDescription(initialValues?.description || '');
    setPriority(initialValues?.priority || 'medium');
    setLocation(initialValues?.location || defaultLocation);
    setAttachmentNote('');
    setErrors({});
    setSubmitError(null);
  }, [isOpen, initialValues, defaultLocation]);

  const activeCategoryMeta =
    COMPLAINT_CATEGORIES.find((c) => c.id === category) ?? COMPLAINT_CATEGORIES[0];

  const validate = (): boolean => {
    const nextErrors: { title?: string; description?: string } = {};
    if (title.trim().length < 4) {
      nextErrors.title = 'Please enter a concise title (at least 4 characters).';
    }
    if (description.trim().length < 10) {
      nextErrors.description = 'Please describe the issue in at least 10 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate() || submitting) return;

    setSubmitting(true);
    try {
      const res = await complaintService.create({
        title: title.trim(),
        category,
        description: description.trim(),
        location: location.trim() || undefined,
        priority,
        attachmentNote: attachmentNote.trim() || undefined,
      });
      showToast({
        variant: 'success',
        title: `Complaint ${res.complaint.ticketCode} Submitted`,
        description: 'Your Block Warden has been notified.',
      });
      onCreated(res.complaint);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit complaint.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Submit Maintenance Complaint"
      description="Report an issue in your hostel room or common wing for warden review."
      maxWidth="lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="student-complaint-form"
            variant="primary"
            size="sm"
            isLoading={submitting}
          >
            Submit Complaint
          </Button>
        </>
      }
    >
      <form id="student-complaint-form" onSubmit={handleSubmit} className="space-y-4">
        {submitError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Complaint Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
            options={COMPLAINT_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
          />

          <Select
            label="Priority / Urgency"
            value={priority}
            onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
            options={COMPLAINT_PRIORITIES.map((p) => ({
              value: p.value,
              label: `${p.label} (${p.slaLabel})`,
            }))}
          />
        </div>

        {/* Common issues quick-fill */}
        <div>
          <p className="text-[11px] font-medium text-slate-500 mb-1.5">
            Quick-fill common {category} issues:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {activeCategoryMeta.commonIssues.map((issue) => (
              <button
                key={issue}
                type="button"
                onClick={() => {
                  setTitle(issue);
                  if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
                }}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
              >
                {issue}
              </button>
            ))}
          </div>
        </div>

        <Input
          label="Complaint Title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
          }}
          placeholder="e.g., Ceiling fan regulator sparking or bathroom tap leaking"
          error={errors.title}
          maxLength={120}
        />

        <div className="space-y-1.5">
          <label htmlFor="complaint-description" className="block text-sm font-medium text-slate-700">
            Issue Description
          </label>
          <textarea
            id="complaint-description"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors((p) => ({ ...p, description: undefined }));
            }}
            maxLength={1000}
            placeholder="Describe what happened, when it started, and any helpful details for the technician..."
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 ${
              errors.description ? 'border-rose-400' : 'border-slate-300'
            }`}
          />
          {errors.description && (
            <p className="text-xs font-medium text-rose-600">{errors.description}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Location / Room"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder={defaultLocation || 'Room number and wing'}
            hint={user?.registrationNumber ? `Resident ID: ${user.registrationNumber}` : undefined}
          />
          <Input
            label="Photo / Attachment Reference (Optional)"
            value={attachmentNote}
            onChange={(e) => setAttachmentNote(e.target.value)}
            placeholder="e.g., Photo taken of tap valve (demo metadata)"
          />
        </div>
      </form>
    </Modal>
  );
}
