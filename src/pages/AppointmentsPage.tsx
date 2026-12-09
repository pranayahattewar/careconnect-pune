import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, QrCode, XCircle } from 'lucide-react';
import {
  EmptyState,
  PageHeader,
  SkeletonCard,
  StatusBadge,
} from '../components/ui/SharedUI';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { db } from '../services/db';
import { Appointment, Doctor, Hospital, Slot } from '../types';

export function AppointmentsPage() {
  const { currentUser, language, addToast, refreshNotifications } = useApp();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadData = async () => {
    const [apts, docs, hosps, allSlots] = await Promise.all([
      db.getAppointmentsForPatient(currentUser.id),
      db.getDoctors(),
      db.getHospitals(),
      db.getAllSlots(),
    ]);
    setAppointments(apts);
    setDoctors(docs);
    setHospitals(hosps);
    setSlots(allSlots);
    setLoading(false);
  };

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [currentUser.id]);

  const handleCancel = async (aptId: string) => {
    setCancellingId(aptId);
    try {
      await db.updateAppointmentStatus(aptId, 'cancelled');
      await loadData();
      await refreshNotifications();
      addToast('Appointment cancelled and time slot freed.', 'info');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, 'navAppointments')}
        subtitle={`Scheduled clinic and hospital visits for ${currentUser.name}.`}
        action={
          <Link
            to="/care"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700"
          >
            Book New Slot
          </Link>
        }
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No appointments yet"
          description="Search verified doctors in Pune and book an available slot."
          action={
            <Link
              to="/care"
              className="inline-flex h-10 items-center rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white"
            >
              Find Care
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {appointments.map((apt) => {
            const doc = doctors.find((d) => d.id === apt.doctorId);
            const hosp = doc ? hospitals.find((h) => h.id === doc.hospitalId) : undefined;
            const slot = slots.find((s) => s.id === apt.slotId);
            const canCancel = apt.status === 'pending' || apt.status === 'confirmed';

            return (
              <div
                key={apt.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                        {apt.refCode}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                        {doc?.name ?? 'Specialist'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {doc?.specialization} · {hosp?.name}
                      </p>
                    </div>
                    <StatusBadge status={apt.status} />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    <span>
                      <strong>Date:</strong> {slot?.date ?? 'N/A'}
                    </span>
                    <span>
                      <strong>Time:</strong> {slot?.time ?? 'N/A'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Reason: {apt.reason}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <Link
                    to={`/appointments/${apt.id}/confirmation`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Pass & QR
                  </Link>
                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === apt.id}
                      onClick={() => handleCancel(apt.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900 px-3 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {cancellingId === apt.id ? 'Cancelling...' : t(language, 'btnCancel')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
