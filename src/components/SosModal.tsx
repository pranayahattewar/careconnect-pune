import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../services/db';
import { HealthPassport, Hospital } from '../types';
import { getAreaCoords } from '../utils/geo';
import { Modal } from './ui/SharedUI';

const EMERGENCY_KINDS = [
  'Accident',
  'Chest pain',
  'Breathing difficulty',
  'Pregnancy emergency',
  'Other',
];

export function SosFloatingAndModal() {
  const { currentUser, sosOpen, sosKind, openSos, closeSos, addToast } = useApp();
  const [selectedKind, setSelectedKind] = useState(sosKind || 'Chest pain');
  const [stage, setStage] = useState<'select' | 'countdown' | 'active'>('select');
  const [countdown, setCountdown] = useState(5);
  const [nearestHospitals, setNearestHospitals] = useState<
    Array<Hospital & { distanceKm: number }>
  >([]);
  const [passportShared, setPassportShared] = useState<HealthPassport | undefined>();
  const [liveStep, setLiveStep] = useState<'alerted' | 'accepted' | 'en_route'>('alerted');

  useEffect(() => {
    if (sosOpen) {
      setSelectedKind(sosKind || 'Chest pain');
      setStage('select');
      setCountdown(5);
      setLiveStep('alerted');
    }
  }, [sosOpen, sosKind]);

  useEffect(() => {
    if (stage !== 'countdown') return;
    if (countdown <= 0) {
      dispatchSosNow();
      return;
    }
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [stage, countdown]);

  const dispatchSosNow = async () => {
    const fallback = getAreaCoords(currentUser.area);
    let lat = fallback.lat;
    let lng = fallback.lng;

    await new Promise<void>((resolve) => {
      if (!navigator.geolocation) {
        resolve();
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
          resolve();
        },
        () => resolve(),
        { timeout: 1500 }
      );
    });

    const result = await db.triggerSos({
      userId: currentUser.id,
      kind: selectedKind,
      lat,
      lng,
    });
    setNearestHospitals(result.nearestHospitals);
    setPassportShared(result.event.passportSnapshot);
    setStage('active');
    addToast(`Emergency SOS (${selectedKind}) dispatched to Pune responders!`, 'error');

    window.setTimeout(() => setLiveStep('accepted'), 3500);
    window.setTimeout(() => setLiveStep('en_route'), 7000);
  };

  return (
    <>
      {currentUser.role === 'patient' && (
        <button
          type="button"
          onClick={() => openSos('Chest pain')}
          aria-label="Emergency SOS"
          className="fixed bottom-24 right-4 sm:bottom-24 sm:right-6 z-40 flex h-14 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-bold text-white shadow-xl shadow-red-600/30 hover:bg-red-700 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-white" />
          </span>
          SOS
        </button>
      )}

      <Modal open={sosOpen} onClose={closeSos} title="Emergency SOS Dispatch" maxWidth="max-w-xl">
        {stage === 'select' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-900 dark:text-red-200">
              <p className="font-semibold">
                If someone is in immediate danger, call national emergency services right away:
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href="tel:108"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700"
                >
                  <Phone className="h-4 w-4" /> Call 108 (Ambulance)
                </a>
                <a
                  href="tel:112"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-red-300 dark:border-red-800 bg-white dark:bg-slate-900 px-4 text-sm font-bold text-red-700 dark:text-red-300"
                >
                  <Phone className="h-4 w-4" /> Call 112 (Emergency)
                </a>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                Select Emergency Type
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {EMERGENCY_KINDS.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setSelectedKind(kind)}
                    className={`flex h-11 items-center justify-between rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                      selectedKind === kind
                        ? 'border-red-600 bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{kind}</span>
                    {selectedKind === kind && <ShieldAlert className="h-4 w-4 text-red-600" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeSos}
                className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setCountdown(5);
                  setStage('countdown');
                }}
                className="h-11 rounded-xl bg-red-600 px-5 text-sm font-bold text-white hover:bg-red-700"
              >
                Send SOS Alert
              </button>
            </div>
          </div>
        )}

        {stage === 'countdown' && (
          <div className="py-6 text-center space-y-5">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-red-600 bg-red-50 dark:bg-red-950/50">
              <span className="font-display text-4xl font-bold tabular-nums text-red-600">
                {countdown}
              </span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Dispatching SOS for {selectedKind}...
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Alerting nearby Pune volunteers and 24x7 hospitals automatically.
              </p>
            </div>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setStage('select')}
                className="h-11 rounded-xl border border-slate-300 dark:border-slate-700 px-6 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancel Alert
              </button>
              <button
                type="button"
                onClick={() => setCountdown(0)}
                className="h-11 rounded-xl bg-red-600 px-6 text-sm font-bold text-white hover:bg-red-700"
              >
                Send Immediately
              </button>
            </div>
          </div>
        )}

        {stage === 'active' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4">
              <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <span className="font-semibold text-sm">SOS Active · {selectedKind}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Volunteers alerted
                </span>
                <span aria-hidden="true">→</span>
                <span
                  className={
                    liveStep === 'accepted' || liveStep === 'en_route'
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : 'text-slate-400'
                  }
                >
                  Responder accepted
                </span>
                <span aria-hidden="true">→</span>
                <span
                  className={
                    liveStep === 'en_route'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'text-slate-400'
                  }
                >
                  On the way
                </span>
              </div>
              {passportShared && (
                <p className="mt-2.5 text-xs text-slate-700 dark:text-slate-300">
                  Health Passport attached: Blood Group <strong>{passportShared.bloodGroup}</strong>
                  {passportShared.allergies.length > 0 &&
                    ` · Allergies: ${passportShared.allergies.join(', ')}`}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href="tel:108"
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-bold text-white hover:bg-red-700"
              >
                <Phone className="h-4 w-4" /> Call 108
              </a>
              <a
                href="tel:112"
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-red-300 dark:border-red-800 bg-white dark:bg-slate-900 text-sm font-bold text-red-700 dark:text-red-300"
              >
                <Phone className="h-4 w-4" /> Call 112
              </a>
            </div>

            <div>
              <h4 className="mb-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Nearest 24x7 Hospitals
              </h4>
              <div className="space-y-2">
                {nearestHospitals.map((h) => (
                  <div
                    key={h.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {h.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <MapPin className="mr-1 inline h-3.5 w-3.5" />
                        {h.area} · {h.distanceKm} km away
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${h.lat},${h.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Directions <ExternalLink className="h-3 w-3" />
                      </a>
                      <a
                        href={`tel:${h.phone}`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700"
                      >
                        <Phone className="h-3 w-3" /> Call
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
