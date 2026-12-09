import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  CalendarPlus,
  ExternalLink,
  HeartHandshake,
  Share2,
} from 'lucide-react';
import { SkeletonCard, StatusBadge } from '../components/ui/SharedUI';
import { db } from '../services/db';
import { Appointment, Doctor, Hospital, Slot } from '../types';
import { downloadIcsFile } from '../utils/geo';

export function ConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const [appointment, setAppointment] = useState<Appointment | undefined>();
  const [doctor, setDoctor] = useState<Doctor | undefined>();
  const [hospital, setHospital] = useState<Hospital | undefined>();
  const [slot, setSlot] = useState<Slot | undefined>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    db.getAppointmentDetail(id).then((res) => {
      setAppointment(res.appointment);
      setDoctor(res.doctor);
      setHospital(res.hospital);
      setSlot(res.slot);
      setLoading(false);
    });
  }, [id]);

  if (loading) return <SkeletonCard />;

  if (!appointment || !doctor || !slot) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-400">Appointment not found.</p>
        <Link to="/appointments" className="mt-3 inline-block text-sm font-semibold text-teal-600">
          Go to My Appointments
        </Link>
      </div>
    );
  }

  const qrPayload = `CareConnect Booking\nRef: ${appointment.refCode}\nDoctor: ${doctor.name} (${doctor.specialization})\nHospital: ${hospital?.name ?? 'Pune'}\nDate: ${slot.date} ${slot.time}\nStatus: ${appointment.status}`;
  const whatsappText = encodeURIComponent(
    `CareConnect Appointment ${appointment.refCode}: ${doctor.name} (${doctor.specialization}) at ${hospital?.name ?? 'Pune'} on ${slot.date} at ${slot.time}.`
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/60">
            <svg viewBox="0 0 36 36" className="h-9 w-9 text-emerald-600 dark:text-emerald-400">
              <motion.path
                d="M8 18.5 L15 25.5 L28 11"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
              />
            </svg>
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Appointment Request Submitted
          </h1>
          <p className="mt-1 font-mono text-sm font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
            Reference ID: {appointment.refCode}
          </p>
          <div className="mt-2.5">
            <StatusBadge status={appointment.status} />
          </div>
        </div>

        <div className="mt-8 grid gap-6 border-t border-slate-100 dark:border-slate-800 pt-6 sm:grid-cols-12 items-center">
          <div className="sm:col-span-8 space-y-2.5 text-sm">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Doctor</p>
              <p className="font-semibold text-slate-900 dark:text-white">
                {doctor.name} · {doctor.specialization}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Hospital / Clinic</p>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                {hospital?.name} ({hospital?.area})
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Date</p>
                <p className="font-semibold tabular-nums text-slate-900 dark:text-white">
                  {slot.date}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Time</p>
                <p className="font-semibold tabular-nums text-slate-900 dark:text-white">
                  {slot.time}
                </p>
              </div>
            </div>
          </div>

          <div className="sm:col-span-4 flex flex-col items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white p-3">
            <QRCodeSVG value={qrPayload} size={112} />
            <p className="mt-2 text-[11px] font-medium text-slate-500">Show at Reception</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2.5 border-t border-slate-100 dark:border-slate-800 pt-6">
          <button
            type="button"
            onClick={() =>
              downloadIcsFile({
                title: `Appointment with ${doctor.name}`,
                description: `${appointment.refCode} at ${hospital?.name ?? 'Pune'}`,
                location: hospital?.address ?? 'Pune',
                date: slot.date,
                time: slot.time,
                filename: `${appointment.refCode}.ics`,
              })
            }
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <CalendarPlus className="h-4 w-4 text-teal-600" />
            Add to calendar
          </button>

          {hospital && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${hospital.lat},${hospital.lng}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ExternalLink className="h-4 w-4 text-blue-600" />
              Get directions
            </a>
          )}

          <a
            href={`https://wa.me/?text=${whatsappText}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Share2 className="h-4 w-4 text-emerald-600" />
            Share on WhatsApp
          </a>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/appointments"
            className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700 whitespace-nowrap"
          >
            View my appointments
          </Link>
          <Link
            to="/assistance"
            className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <HeartHandshake className="h-4 w-4 text-teal-600" />
            Request more help
          </Link>
        </div>
      </div>
    </div>
  );
}
