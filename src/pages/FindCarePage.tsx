import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Clock,
  Crosshair,
  List,
  Map as MapIcon,
  Mic,
  MicOff,
  Phone,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { CareFacilitiesMap } from '../components/LiveMap';
import { EmptyState, PageHeader, SkeletonCard } from '../components/ui/SharedUI';
import { useApp } from '../context/AppContext';
import { useSpeechInput } from '../hooks/useSpeechInput';
import { t } from '../i18n/translations';
import { analyzeSymptoms, SymptomResult } from '../services/ai';
import { db } from '../services/db';
import { Doctor, Hospital, Slot, Specialization } from '../types';
import { SPECIALIZATIONS } from '../utils/blood';
import { getAreaCoords, getDistanceKm, PUNE_AREAS } from '../utils/geo';

export function FindCarePage() {
  const { language, prefill, clearPrefill, openSos, addToast } = useApp();

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);

  const [symptoms, setSymptoms] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<SymptomResult | null>(null);

  const [specialization, setSpecialization] = useState<Specialization | ''>(
    prefill.specialization || ''
  );
  const [area, setArea] = useState<string>(prefill.area || '');
  const [searchText, setSearchText] = useState('');
  const [languageFilter, setLanguageFilter] = useState('');
  const [open24x7Only, setOpen24x7Only] = useState(false);
  const [sortBy, setSortBy] = useState<'rating' | 'fee' | 'distance'>('rating');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>(() =>
    getAreaCoords('Kondhwa')
  );
  const [nearMeActive, setNearMeActive] = useState(false);

  const { supported: micSupported, listening, toggleListening } = useSpeechInput(
    language,
    (text) => setSymptoms((prev) => (prev ? `${prev} ${text}` : text))
  );

  useEffect(() => {
    if (prefill.specialization || prefill.area) {
      if (prefill.specialization) setSpecialization(prefill.specialization);
      if (prefill.area) setArea(prefill.area);
      clearPrefill();
    }
  }, [prefill, clearPrefill]);

  useEffect(() => {
    let mounted = true;
    Promise.all([db.getDoctors(), db.getHospitals(), db.getAllSlots()]).then(
      ([docs, hosps, allSlots]) => {
        if (!mounted) return;
        setDoctors(docs);
        setHospitals(hosps);
        setSlots(allSlots);
        setLoading(false);
      }
    );
    return () => {
      mounted = false;
    };
  }, []);

  const handleSymptomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptoms.trim()) return;
    setAiLoading(true);
    try {
      const res = await analyzeSymptoms(symptoms, language);
      setAiResult(res);
      setSpecialization(res.specialist);
    } finally {
      setAiLoading(false);
    }
  };

  const handleNearMe = () => {
    if (!navigator.geolocation) {
      const fallback = getAreaCoords('Kondhwa');
      setUserCoords(fallback);
      setNearMeActive(true);
      setSortBy('distance');
      addToast('Location unavailable; using Kondhwa, Pune as reference.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setNearMeActive(true);
        setSortBy('distance');
        addToast('Sorted healthcare facilities and doctors by distance from you.', 'success');
      },
      () => {
        setUserCoords(getAreaCoords('Kondhwa'));
        setNearMeActive(true);
        setSortBy('distance');
        addToast('Using Kondhwa, Pune as your reference location.', 'info');
      },
      { timeout: 2000 }
    );
  };

  const hospitalMap = useMemo(() => {
    const map = new Map<string, Hospital>();
    hospitals.forEach((h) => map.set(h.id, h));
    return map;
  }, [hospitals]);

  const enrichedHospitals = useMemo(() => {
    return hospitals
      .map((h) => ({
        ...h,
        distanceKm: getDistanceKm(userCoords.lat, userCoords.lng, h.lat, h.lng),
      }))
      .filter((h) => {
        if (area && h.area !== area) return false;
        if (open24x7Only && !h.open24x7) return false;
        if (
          searchText &&
          !`${h.name} ${h.area} ${h.type}`.toLowerCase().includes(searchText.toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortBy === 'distance' ? a.distanceKm - b.distanceKm : b.rating - a.rating
      );
  }, [hospitals, userCoords, area, open24x7Only, searchText, sortBy]);

  const filteredDoctors = useMemo(() => {
    return doctors
      .map((doc) => {
        const hosp = hospitalMap.get(doc.hospitalId);
        const coords = hosp ? { lat: hosp.lat, lng: hosp.lng } : getAreaCoords(doc.area);
        const distanceKm = getDistanceKm(userCoords.lat, userCoords.lng, coords.lat, coords.lng);
        const nextSlot = slots.find((s) => s.doctorId === doc.id && !s.isBooked);
        return { doc, hosp, distanceKm, nextSlot };
      })
      .filter(({ doc, hosp }) => {
        if (specialization && doc.specialization !== specialization) return false;
        if (area && doc.area !== area) return false;
        if (languageFilter && !doc.languages.includes(languageFilter)) return false;
        if (open24x7Only && !hosp?.open24x7) return false;
        if (searchText.trim()) {
          const q = searchText.toLowerCase();
          const match = `${doc.name} ${doc.specialization} ${doc.area} ${hosp?.name ?? ''}`
            .toLowerCase()
            .includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'fee') return a.doc.fee - b.doc.fee;
        if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
        return b.doc.rating - a.doc.rating;
      });
  }, [
    doctors,
    hospitalMap,
    slots,
    userCoords,
    specialization,
    area,
    languageFilter,
    open24x7Only,
    searchText,
    sortBy,
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Find Healthcare & Specialists"
        subtitle="Search Pune hospitals, clinics, and verified specialists—or describe symptoms to route to the right department."
        action={
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'list'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'map'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        }
      />

      {/* AI Symptom Helper */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Sparkles className="h-4 w-4 text-teal-600" />
          <span>AI Symptom Helper</span>
        </div>
        <form onSubmit={handleSymptomSubmit} className="mt-3 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <input
              type="text"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder='Describe symptoms (e.g. "chest pain and dizziness" or "knee pain since 3 days")'
              aria-label="Describe your symptoms"
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 pr-12 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-teal-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
            />
            {micSupported && (
              <button
                type="button"
                onClick={toggleListening}
                aria-label="Voice symptom input"
                className={`absolute right-2 top-1.5 flex h-8 w-8 items-center justify-center rounded-lg ${
                  listening
                    ? 'bg-red-100 text-red-600 dark:bg-red-950'
                    : 'text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={aiLoading || !symptoms.trim()}
            className="h-11 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {aiLoading ? 'Analyzing...' : 'Suggest specialist'}
          </button>
        </form>

        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {t(language, 'notMedicalAdvice')}
        </p>

        {aiResult && aiResult.isEmergency && (
          <div className="mt-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="flex items-center gap-2 text-sm font-bold text-red-800 dark:text-red-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Emergency Warning: Red-Flag Symptoms Detected
                </p>
                <p className="text-xs text-red-700 dark:text-red-300">
                  {aiResult.redFlagReason ||
                    'Seek immediate medical care. Filter updated to ' + aiResult.specialist + '.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href="tel:108"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-red-600 px-4 text-xs font-bold text-white hover:bg-red-700"
                >
                  <Phone className="h-3.5 w-3.5" /> Call 108
                </a>
                <a
                  href="tel:112"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-red-300 dark:border-red-700 bg-white dark:bg-slate-900 px-4 text-xs font-bold text-red-700 dark:text-red-300"
                >
                  <Phone className="h-3.5 w-3.5" /> Call 112
                </a>
                <button
                  type="button"
                  onClick={() => openSos('Chest pain')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white px-4 text-xs font-bold text-white dark:text-slate-900"
                >
                  Trigger SOS
                </button>
              </div>
            </div>
          </div>
        )}

        {aiResult && !aiResult.isEmergency && (
          <div className="mt-4 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 p-3.5 text-sm">
            <p className="font-semibold text-teal-900 dark:text-teal-200">
              Suggested Specialist: {aiResult.specialist}
            </p>
            <p className="mt-1 text-xs text-teal-800 dark:text-teal-300">{aiResult.reason}</p>
          </div>
        )}
      </section>

      {/* Filter Bar */}
      <section className="grid gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search doctor, hospital, area..."
            aria-label="Search doctors or hospitals"
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 text-xs text-slate-900 dark:text-white focus:border-teal-600 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by specialization"
          value={specialization}
          onChange={(e) => setSpecialization(e.target.value as Specialization | '')}
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-800 dark:text-slate-100"
        >
          <option value="">All Specializations</option>
          {SPECIALIZATIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by Pune area"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-800 dark:text-slate-100"
        >
          <option value="">All Pune Areas</option>
          {PUNE_AREAS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by language"
          value={languageFilter}
          onChange={(e) => setLanguageFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-800 dark:text-slate-100"
        >
          <option value="">Any Language</option>
          <option value="English">English</option>
          <option value="Hindi">Hindi</option>
          <option value="Marathi">Marathi</option>
        </select>

        <select
          aria-label="Sort results"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'rating' | 'fee' | 'distance')}
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-800 dark:text-slate-100"
        >
          <option value="rating">Sort: Highest Rating</option>
          <option value="fee">Sort: Lowest Fee</option>
          <option value="distance">Sort: Nearest</option>
        </select>

        <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={open24x7Only}
                onChange={(e) => setOpen24x7Only(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              Open now / 24x7
            </label>
            <button
              type="button"
              onClick={handleNearMe}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                nearMeActive
                  ? 'border-teal-600 bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              Near me
            </button>
          </div>

          {(specialization || area || searchText || languageFilter || open24x7Only) && (
            <button
              type="button"
              onClick={() => {
                setSpecialization('');
                setArea('');
                setSearchText('');
                setLanguageFilter('');
                setOpen24x7Only(false);
              }}
              className="text-xs font-semibold text-teal-600 hover:underline dark:text-teal-400"
            >
              Clear all filters
            </button>
          )}
        </div>
      </section>

      {viewMode === 'map' ? (
        <CareFacilitiesMap
          hospitals={enrichedHospitals}
          userLat={userCoords.lat}
          userLng={userCoords.lng}
        />
      ) : (
        <>
          {/* Doctors Grid */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Verified Doctors ({filteredDoctors.length})
              </h2>
            </div>

            {loading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : filteredDoctors.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No matching doctors found"
                description="Try clearing your specialization or area filters to view all Pune doctors."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredDoctors.map(({ doc, hosp, distanceKm, nextSlot }) => (
                  <div
                    key={doc.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-teal-500/60 transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                            {doc.name}
                          </h3>
                          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                            {doc.specialization}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {doc.rating.toFixed(1)}
                        </span>
                      </div>

                      <p className="mt-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {hosp?.name ?? 'Pune Clinic'}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>{doc.area}</span>
                        <span aria-hidden="true">·</span>
                        <span>{distanceKm} km away</span>
                        <span aria-hidden="true">·</span>
                        <span>{doc.experienceYears} yrs exp</span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        Speaks: {doc.languages.join(', ')}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-4">
                      <div className="flex items-center justify-between text-xs">
                        <div>
                          <p className="text-slate-500 dark:text-slate-400">Consultation Fee</p>
                          <p className="font-display text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                            ₹{doc.fee}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-slate-500 dark:text-slate-400">Next Available</p>
                          <p className="font-medium tabular-nums text-emerald-700 dark:text-emerald-400">
                            {nextSlot ? `${nextSlot.date.slice(5)} · ${nextSlot.time}` : 'Check schedule'}
                          </p>
                        </div>
                      </div>

                      <Link
                        to={`/care/doctor/${doc.id}`}
                        className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 text-xs font-semibold text-white hover:bg-teal-700 transition-colors"
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        {t(language, 'btnBookSlot')}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Hospitals & Clinics Directory */}
          <section className="space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Hospitals, Clinics & Blood Banks ({enrichedHospitals.length})
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {enrichedHospitals.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {h.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {h.address}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {h.rating.toFixed(1)}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 tabular-nums">
                      <span className="capitalize font-medium">{h.type.replace('_', ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{h.distanceKm} km away</span>
                      <span aria-hidden="true">·</span>
                      <span className={h.open24x7 ? 'font-semibold text-emerald-700 dark:text-emerald-400' : ''}>
                        <Clock className="mr-1 inline h-3 w-3" />
                        {h.open24x7 ? 'Open 24x7' : '09:00–20:00'}
                      </span>
                    </div>
                    <a
                      href={`tel:${h.phone}`}
                      className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline dark:text-teal-400"
                    >
                      <Phone className="h-3 w-3" />
                      {h.phone}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
