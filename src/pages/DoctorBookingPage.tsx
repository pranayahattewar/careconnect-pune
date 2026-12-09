import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Phone,
  Star,
  Stethoscope,
} from 'lucide-react';
import { Modal, PageHeader, SkeletonCard } from '../components/ui/SharedUI';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { db } from '../services/db';
import { Doctor, Hospital, Slot } from '../types';

export function DoctorBookingPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentUser, language, addToast, refreshNotifications } = useApp();

  const [doctor, setDoctor] = useState<Doctor | undefined>();
  const [hospital, setHospital] = useState<Hospital | undefined>();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    db.getDoctorDetail(id).then((res) => {
      setDoctor(res.doctor);
      setHospital(res.hospital);
      setSlots(res.slots);
      setLoading(false);
    });
  }, [id]);

  const groupedSlots = useMemo(() => {
    const groups: Record<string, Slot[]> = {};
    slots.forEach((slot) => {
      if (!groups[slot.date]) groups[slot.date] = [];
      groups[slot.date].push(slot);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [slots]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctor || !selectedSlot) return;
    setSubmitting(true);
    try {
      const apt = await db.bookAppointment({
        patientId: currentUser.id,
        doctorId: doctor.id,
        slotId: selectedSlot.id,
        reason,
      });
      await refreshNotifications();
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
      addToast(`Appointment ${apt.refCode} booked!`, 'success');
      navigate(`/appointments/${apt.id}/confirmation`);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to book slot.', 'error');
      const refreshed = await db.getDoctorDetail(doctor.id);
      setSlots(refreshed.slots);
      setSelectedSlot(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="space-y-4">
        <PageHeader title="Doctor Not Found" />
        <Link to="/care" className="text-sm font-semibold text-teal-600 hover:underline">
          Back to Find Care
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/care"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Find Care
      </Link>

      {/* Doctor & Hospital Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <Stethoscope className="h-7 w-7" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {doctor.name}
              </h1>
              <p className="text-sm font-semibold text-teal-700 dark:text-teal-400">
                {doctor.specialization} · {doctor.experienceYears} years experience
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Languages: {doctor.languages.join(', ')}
              </p>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-sm font-bold tabular-nums text-slate-900 dark:text-white">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {doctor.rating.toFixed(1)}
            </span>
            <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              ₹{doctor.fee}{' '}
              <span className="text-xs font-normal text-slate-500">consultation</span>
            </p>
          </div>
        </div>

        {hospital && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-teal-600 shrink-0" />
              <span>
                <strong>{hospital.name}</strong> · {hospital.address}
              </span>
            </div>
            <a
              href={`tel:${hospital.phone}`}
              className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400"
            >
              <Phone className="h-3.5 w-3.5" />
              {hospital.phone}
            </a>
          </div>
        )}
      </div>

      {/* Slots by Date */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Select an Available Time Slot
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Greyed-out times are already booked. Click any open slot to confirm.
          </p>
        </div>

        <div className="space-y-5">
          {groupedSlots.map(([date, daySlots]) => (
            <div key={date} className="space-y-2.5">
              <h3 className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-teal-600" />
                {new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}
              </h3>
              <div className="flex flex-wrap gap-2">
                {daySlots.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={slot.isBooked}
                    onClick={() => setSelectedSlot(slot)}
                    className={`h-10 rounded-xl border px-4 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                      slot.isBooked
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-600'
                        : 'border-teal-200 bg-teal-50/60 text-teal-800 hover:bg-teal-600 hover:text-white dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300 dark:hover:bg-teal-600 dark:hover:text-white cursor-pointer'
                    }`}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Confirm Booking Modal */}
      <Modal
        open={Boolean(selectedSlot)}
        onClose={() => setSelectedSlot(null)}
        title="Confirm Appointment"
      >
        {selectedSlot && (
          <form onSubmit={handleConfirmBooking} className="space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs space-y-1.5">
              <p className="font-semibold text-slate-900 dark:text-white text-sm">
                {doctor.name} ({doctor.specialization})
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                {hospital?.name} · {doctor.area}
              </p>
              <p className="font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                {selectedSlot.date} at {selectedSlot.time} · Fee ₹{doctor.fee}
              </p>
            </div>

            <div>
              <label
                htmlFor="visit-reason"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Reason for visit (optional)
              </label>
              <textarea
                id="visit-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly describe symptoms or follow-up reason..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-white focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t(language, 'btnCancel')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-10 rounded-xl bg-teal-600 px-5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {submitting ? 'Booking...' : t(language, 'btnConfirmBooking')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
