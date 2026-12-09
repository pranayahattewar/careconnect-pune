import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  Droplets,
  Minus,
  Plus,
  Stethoscope,
} from 'lucide-react';
import { PageHeader, SkeletonCard, StatCard, StatusBadge } from '../components/ui/SharedUI';
import { useApp } from '../context/AppContext';
import { db } from '../services/db';
import {
  Appointment,
  AssistanceRequest,
  BloodGroup,
  Doctor,
  Slot,
  User,
} from '../types';
import { BLOOD_GROUPS } from '../utils/blood';
import { formatTimeAgo } from '../utils/geo';

export function ProviderDashboard() {
  const { currentUser, addToast, refreshNotifications } = useApp();
  const hospitalId = currentUser.hospitalId || 'h_sanjeevani';

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [assistance, setAssistance] = useState<AssistanceRequest[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [bloodStock, setBloodStock] = useState<Record<BloodGroup, number>>({
    'A+': 0,
    'A-': 0,
    'B+': 0,
    'B-': 0,
    'AB+': 0,
    'AB-': 0,
    'O+': 0,
    'O-': 0,
  });
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    const [apts, ar, docs, allSlots, allUsers, stock] = await Promise.all([
      db.getAppointmentsForHospital(hospitalId),
      db.getAssistanceRequests(),
      db.getDoctors(),
      db.getAllSlots(),
      db.getUsers(),
      db.getBloodStock(hospitalId),
    ]);
    setAppointments(apts);
    setAssistance(
      [...ar].sort((a, b) => {
        const rank = (u: string) => (u === 'emergency' ? 0 : u === 'urgent' ? 1 : 2);
        return rank(a.urgency) - rank(b.urgency);
      })
    );
    setDoctors(docs.filter((d) => d.hospitalId === hospitalId));
    setSlots(allSlots);
    setUsers(allUsers);
    setBloodStock(stock);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener('careconnect_db_updated', handler);
    return () => window.removeEventListener('careconnect_db_updated', handler);
  }, [hospitalId]);

  const handleAppointmentAction = async (aptId: string, status: 'confirmed' | 'completed') => {
    await db.updateAppointmentStatus(aptId, status);
    await Promise.all([loadData(), refreshNotifications()]);
    addToast(`Appointment marked ${status}.`, 'success');
  };

  const handleAssistanceAction = async (id: string, status: 'accepted' | 'fulfilled') => {
    await db.updateAssistanceRequestStatus(
      id,
      status,
      hospitalId,
      'Sanjeevani Multispeciality Hospital'
    );
    await Promise.all([loadData(), refreshNotifications()]);
    addToast(`Request marked ${status}.`, 'success');
  };

  const handleStockChange = async (group: BloodGroup, delta: number) => {
    const nextVal = Math.max(0, (bloodStock[group] || 0) + delta);
    const updated = await db.updateBloodStock(hospitalId, group, nextVal);
    setBloodStock(updated);
  };

  const lowStockCount = useMemo(
    () => Object.values(bloodStock).filter((u) => u <= 2).length,
    [bloodStock]
  );

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Provider Console · ${currentUser.name}`}
        subtitle="Sanjeevani Multispeciality Hospital, Kondhwa · Manage appointments, aid requests, and blood stock."
      />

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Pending Appointments"
          value={appointments.filter((a) => a.status === 'pending').length}
          icon={CalendarCheck}
        />
        <StatCard
          label="Open Aid Requests"
          value={assistance.filter((r) => r.status === 'open').length}
          icon={Droplets}
        />
        <StatCard label="Hospital Doctors" value={doctors.length} icon={Stethoscope} />
        <StatCard
          label="Low Blood Stock Groups"
          value={lowStockCount}
          subtext={lowStockCount > 0 ? 'Units <= 2' : 'All healthy'}
          icon={AlertTriangle}
        />
      </div>

      {/* Blood Stock Widget */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Hospital Blood Bank Stock
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjust available units; groups with 2 or fewer units trigger low-stock warnings.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {BLOOD_GROUPS.map((bg) => {
            const units = bloodStock[bg] ?? 0;
            const low = units <= 2;
            return (
              <div
                key={bg}
                className={`rounded-xl border p-3 text-center ${
                  low
                    ? 'border-red-300 bg-red-50/80 dark:border-red-800 dark:bg-red-950/40'
                    : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950'
                }`}
              >
                <p
                  className={`font-display text-sm font-bold ${
                    low ? 'text-red-700 dark:text-red-300' : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {bg}
                </p>
                <p
                  className={`mt-1 text-xl font-bold tabular-nums ${
                    low ? 'text-red-600 dark:text-red-400' : 'text-teal-700 dark:text-teal-400'
                  }`}
                >
                  {units}
                </p>
                <p className="text-[10px] font-medium text-slate-500">
                  {low ? 'Low Stock' : 'Units'}
                </p>
                <div className="mt-2 flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Decrease ${bg} stock`}
                    onClick={() => handleStockChange(bg, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Increase ${bg} stock`}
                    onClick={() => handleStockChange(bg, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Incoming Appointments */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Incoming Appointments ({appointments.length})
          </h2>
          <div className="space-y-3">
            {appointments.map((apt) => {
              const patient = users.find((u) => u.id === apt.patientId);
              const doc = doctors.find((d) => d.id === apt.doctorId);
              const slot = slots.find((s) => s.id === apt.slotId);
              return (
                <div
                  key={apt.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                        {apt.refCode}
                      </p>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">
                        {patient?.name ?? 'Patient'} → {doc?.name ?? 'Doctor'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {slot?.date} at {slot?.time} · {apt.reason}
                      </p>
                    </div>
                    <StatusBadge status={apt.status} />
                  </div>
                  {(apt.status === 'pending' || apt.status === 'confirmed') && (
                    <div className="flex gap-2">
                      {apt.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleAppointmentAction(apt.id, 'confirmed')}
                          className="h-9 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          Confirm
                        </button>
                      )}
                      {apt.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleAppointmentAction(apt.id, 'completed')}
                          className="h-9 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Complete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Incoming Blood & Medicine Requests */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Blood & Medicine Requests ({assistance.length})
          </h2>
          <div className="space-y-3">
            {assistance.map((req) => {
              const isEmergency = req.urgency === 'emergency';
              return (
                <div
                  key={req.id}
                  className={`rounded-2xl border bg-white dark:bg-slate-900 p-4 space-y-3 ${
                    isEmergency
                      ? 'border-2 border-red-500 ring-4 ring-red-500/15 animate-pulse'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold capitalize text-slate-900 dark:text-white">
                          {req.type} {req.bloodGroup ? `(${req.bloodGroup})` : ''}
                        </span>
                        <StatusBadge status={req.status} />
                        {(req.urgency === 'urgent' || isEmergency) && (
                          <StatusBadge status={req.urgency} pulse />
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {req.area} · {formatTimeAgo(req.createdAt)} · Ph: {req.contactPhone}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">
                        {req.details}
                      </p>
                    </div>
                  </div>
                  {req.status !== 'fulfilled' && (
                    <div className="flex gap-2">
                      {req.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => handleAssistanceAction(req.id, 'accepted')}
                          className="h-9 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          Accept
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAssistanceAction(req.id, 'fulfilled')}
                        className="h-9 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Mark Fulfilled
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Doctors List with Slot Counts */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-4">
          Hospital Roster & Slot Availability
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {doctors.map((doc) => {
            const docSlots = slots.filter((s) => s.doctorId === doc.id);
            const openSlots = docSlots.filter((s) => !s.isBooked).length;
            return (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4"
              >
                <p className="font-semibold text-sm text-slate-900 dark:text-white">{doc.name}</p>
                <p className="text-xs text-teal-700 dark:text-teal-400">{doc.specialization}</p>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {openSlots} / {docSlots.length} open slots
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
