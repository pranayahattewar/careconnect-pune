import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ambulance, HeartHandshake, Package } from 'lucide-react';
import { PageHeader } from '../components/ui/SharedUI';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { db } from '../services/db';
import { Hospital, SupportRequestType } from '../types';
import { PUNE_AREAS } from '../utils/geo';

export function CommunityPage() {
  const { currentUser, language, prefill, clearPrefill, addToast, refreshNotifications } =
    useApp();
  const navigate = useNavigate();

  const [type, setType] = useState<SupportRequestType>('transport');
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [pickupArea, setPickupArea] = useState(currentUser.area || 'Kondhwa');
  const [destinationHospitalId, setDestinationHospitalId] = useState('h_sanjeevani');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('10:30');
  const [wheelchairNeeded, setWheelchairNeeded] = useState(false);

  const [address, setAddress] = useState(`${currentUser.area}, Pune`);
  const [duration, setDuration] = useState('2 hours');
  const [details, setDetails] = useState(prefill.transportDetails || '');
  const [urgency, setUrgency] = useState<'normal' | 'urgent'>('normal');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    db.getHospitals().then((list) => {
      setHospitals(list.filter((h) => h.type === 'hospital' || h.type === 'clinic'));
    });
  }, []);

  useEffect(() => {
    if (prefill.transportDetails) {
      setType('transport');
      setDetails(prefill.transportDetails);
      clearPrefill();
    }
  }, [prefill, clearPrefill]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const destHosp = hospitals.find((h) => h.id === destinationHospitalId);
      const summaryDetails =
        details.trim() ||
        (type === 'transport'
          ? `Hospital transport from ${pickupArea} to ${destHosp?.name ?? 'Hospital'}`
          : type === 'supplies'
          ? `Medical supplies delivery to ${address}`
          : `Elderly care support (${duration}) at ${address}`);

      await db.createSupportRequest({
        userId: currentUser.id,
        type,
        details: summaryDetails,
        pickupArea,
        destinationArea: type === 'transport' ? destHosp?.area || 'Kondhwa' : undefined,
        destinationHospitalId: type === 'transport' ? destinationHospitalId : undefined,
        address: type !== 'transport' ? address : undefined,
        scheduledAt: type === 'transport' ? `${date} ${time}` : undefined,
        wheelchairNeeded: type === 'transport' ? wheelchairNeeded : undefined,
        urgency,
      });
      await refreshNotifications();
      addToast('Community support request posted to Pune volunteers!', 'success');
      navigate('/my-requests');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Community Support & Assistance"
        subtitle="Request volunteer help with hospital transportation, medical supplies, or elderly care."
      />

      {/* Category Selection Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            id: 'transport' as SupportRequestType,
            title: 'Hospital Transportation',
            desc: 'Volunteer rides & escort to Pune clinics or hospitals.',
            icon: Ambulance,
          },
          {
            id: 'supplies' as SupportRequestType,
            title: 'Medical Supplies',
            desc: 'Home delivery of dressings, oximeters, and recovery kits.',
            icon: Package,
          },
          {
            id: 'elderly_care' as SupportRequestType,
            title: 'Elderly Care',
            desc: 'Companion support for clinic visits and daily wellness.',
            icon: HeartHandshake,
          },
        ].map((card) => {
          const active = type === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setType(card.id)}
              className={`flex flex-col items-start rounded-2xl border p-5 text-left transition-all cursor-pointer ${
                active
                  ? 'border-teal-600 bg-teal-50/60 dark:bg-teal-950/40 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-400'
              }`}
            >
              <div
                className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${
                  active
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <card.icon className="h-5 w-5" />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {card.title}
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{card.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Adaptive Form */}
      <form
        onSubmit={handleSubmit}
        className="max-w-2xl space-y-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
      >
        {type === 'transport' ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pickup-area"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Pickup Area
                </label>
                <select
                  id="pickup-area"
                  value={pickupArea}
                  onChange={(e) => setPickupArea(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                >
                  {PUNE_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="dest-hospital"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Destination Hospital
                </label>
                <select
                  id="dest-hospital"
                  value={destinationHospitalId}
                  onChange={(e) => setDestinationHospitalId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                >
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.area})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ride-date"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Date
                </label>
                <input
                  id="ride-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm tabular-nums text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="ride-time"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Time
                </label>
                <input
                  id="ride-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm tabular-nums text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={wheelchairNeeded}
                onChange={(e) => setWheelchairNeeded(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              Wheelchair-accessible vehicle needed
            </label>
          </>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sup-area"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Pune Area
              </label>
              <select
                id="sup-area"
                value={pickupArea}
                onChange={(e) => setPickupArea(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
              >
                {PUNE_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            {type === 'elderly_care' && (
              <div>
                <label
                  htmlFor="care-duration"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Support Duration
                </label>
                <select
                  id="care-duration"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                >
                  <option value="1 hour">1 hour</option>
                  <option value="2 hours">2 hours</option>
                  <option value="Half day (4 hours)">Half day (4 hours)</option>
                </select>
              </div>
            )}
            <div className="sm:col-span-2">
              <label
                htmlFor="sup-address"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Street / Landmark Address
              </label>
              <input
                id="sup-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="sup-urgency"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Priority
          </label>
          <select
            id="sup-urgency"
            value={urgency}
            onChange={(e) => setUrgency(e.target.value as 'normal' | 'urgent')}
            className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
          >
            <option value="normal">Normal</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="sup-details"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            {type === 'supplies' ? 'Item List & Instructions' : 'Additional Notes'}
          </label>
          <textarea
            id="sup-details"
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={
              type === 'supplies'
                ? 'List supplies needed (e.g. sterile gauze, thermometer, walker)...'
                : 'Any mobility notes, gate code, or patient preferences...'
            }
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="h-11 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {submitting ? 'Submitting...' : t(language, 'btnSubmitRequest')}
        </button>
      </form>
    </div>
  );
}
