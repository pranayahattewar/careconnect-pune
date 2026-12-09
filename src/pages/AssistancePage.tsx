import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  Droplets,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  EmptyState,
  PageHeader,
  ScoreRing,
  SkeletonCard,
  StatusBadge,
} from '../components/ui/SharedUI';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { checkRequestUrgency, draftAssistanceMessage } from '../services/ai';
import { db } from '../services/db';
import { BloodGroup, Donor, ProviderEntry } from '../types';
import { BLOOD_GROUPS, scoreDonorMatch } from '../utils/blood';
import { maskPhone, PUNE_AREAS } from '../utils/geo';

export function AssistancePage() {
  const { currentUser, language, prefill, clearPrefill, addToast, refreshNotifications } =
    useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'new' | 'donors'>(
    prefill.assistanceTab || 'new'
  );

  // New Request state
  const [reqType, setReqType] = useState<'blood' | 'medicine' | 'other'>('blood');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(prefill.bloodGroup || 'B+');
  const [area, setArea] = useState(currentUser.area || 'Kondhwa');
  const [urgency, setUrgency] = useState<'normal' | 'urgent'>(prefill.urgency || 'normal');
  const [details, setDetails] = useState('');
  const [contactPhone, setContactPhone] = useState(currentUser.phone || '');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [aiUrgencyHint, setAiUrgencyHint] = useState('');
  const [checkingUrgency, setCheckingUrgency] = useState(false);
  const [draftingMsg, setDraftingMsg] = useState(false);

  // Donors & Providers state
  const [donors, setDonors] = useState<Donor[]>([]);
  const [providers, setProviders] = useState<ProviderEntry[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(true);
  const [searchType, setSearchType] = useState<'blood' | 'medicine' | 'other'>('blood');
  const [filterBlood, setFilterBlood] = useState<BloodGroup | 'ALL'>(
    prefill.bloodGroup || 'B+'
  );
  const [filterArea, setFilterArea] = useState<string>(currentUser.area || 'Kondhwa');
  const [revealedPhones, setRevealedPhones] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (prefill.bloodGroup || prefill.urgency || prefill.assistanceTab) {
      if (prefill.assistanceTab) setActiveTab(prefill.assistanceTab);
      if (prefill.bloodGroup) {
        setReqType('blood');
        setBloodGroup(prefill.bloodGroup);
        setFilterBlood(prefill.bloodGroup);
      }
      if (prefill.urgency) setUrgency(prefill.urgency);
      clearPrefill();
    }
  }, [prefill, clearPrefill]);

  useEffect(() => {
    Promise.all([db.getDonors(), db.getProviderDirectory()]).then(([d, p]) => {
      setDonors(d);
      setProviders(p);
      setLoadingDirectory(false);
    });
  }, []);

  const handleCheckUrgency = async () => {
    if (!details.trim()) {
      setFormError('Please enter brief request details first so AI can assess urgency.');
      return;
    }
    setFormError('');
    setCheckingUrgency(true);
    try {
      const res = await checkRequestUrgency(details, reqType, language);
      setUrgency(res.urgency);
      setAiUrgencyHint(`AI suggested ${res.urgency.toUpperCase()}: ${res.reason}`);
    } finally {
      setCheckingUrgency(false);
    }
  };

  const handleDraftMessage = async () => {
    setDraftingMsg(true);
    try {
      const draft = await draftAssistanceMessage({
        type: reqType,
        bloodGroup: reqType === 'blood' ? bloodGroup : undefined,
        area,
        urgency,
        notes: details,
        language,
      });
      setDetails(draft);
    } finally {
      setDraftingMsg(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim() || details.trim().length < 8) {
      setFormError('Please provide clear details (at least 8 characters).');
      return;
    }
    if (!/^\d{10}$/.test(contactPhone.replace(/\D/g, ''))) {
      setFormError('Please enter a valid 10-digit contact phone number.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await db.createAssistanceRequest({
        userId: currentUser.id,
        type: reqType,
        bloodGroup: reqType === 'blood' ? bloodGroup : undefined,
        area,
        urgency,
        details: details.trim(),
        contactPhone: contactPhone.trim(),
      });
      await refreshNotifications();
      addToast('Assistance request submitted! Showing matched donors and providers.', 'success');
      if (reqType === 'blood') {
        setSearchType('blood');
        setFilterBlood(bloodGroup);
        setFilterArea(area);
        setActiveTab('donors');
      } else {
        navigate('/my-requests');
      }
      setDetails('');
    } finally {
      setSubmitting(false);
    }
  };

  const rankedDonors = useMemo(() => {
    return donors
      .map((d) => scoreDonorMatch(d, filterBlood, filterArea))
      .filter((m) => m.compatibility !== 'incompatible')
      .sort((a, b) => b.score - a.score);
  }, [donors, filterBlood, filterArea]);

  const filteredProviders = useMemo(() => {
    return providers.filter((p) => {
      if (p.assistanceType !== searchType) return false;
      if (filterArea && filterArea !== 'ALL' && p.area !== filterArea) return false;
      return true;
    });
  }, [providers, searchType, filterArea]);

  const revealPhone = (id: string) => {
    setRevealedPhones((prev) => new Set(prev).add(id));
  };

  const handleNotifyDonor = async (donor: Donor) => {
    await db.notifyDonor(donor.id, currentUser.name);
    await refreshNotifications();
    addToast(`Notification sent to ${donor.name} (${donor.bloodGroup}).`, 'success');
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Medical Assistance & Blood Donors"
        subtitle="Submit urgent blood, medicine, or medical equipment requests and find compatible donors in Pune."
        action={
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'new'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              New Request
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('donors')}
              className={`h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'donors'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Find Donors & Providers
            </button>
          </div>
        }
      />

      {activeTab === 'new' ? (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-8 space-y-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="req-type"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Assistance Type
                </label>
                <select
                  id="req-type"
                  value={reqType}
                  onChange={(e) =>
                    setReqType(e.target.value as 'blood' | 'medicine' | 'other')
                  }
                  className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                >
                  <option value="blood">Blood Requirement</option>
                  <option value="medicine">Medicine Assistance</option>
                  <option value="other">Other Medical Aid / Equipment</option>
                </select>
              </div>

              {reqType === 'blood' && (
                <div>
                  <label
                    htmlFor="req-blood-group"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Blood Group
                  </label>
                  <select
                    id="req-blood-group"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                    className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="req-area"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Pune Area
                </label>
                <select
                  id="req-area"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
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
                  htmlFor="req-urgency"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Urgency Level
                </label>
                <select
                  id="req-urgency"
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as 'normal' | 'urgent')}
                  className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                >
                  <option value="normal">Normal</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="req-details"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Request Details
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCheckUrgency}
                    disabled={checkingUrgency}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Sparkles className="h-3 w-3 text-teal-600" />
                    {checkingUrgency ? 'Checking...' : 'AI: check urgency'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDraftMessage}
                    disabled={draftingMsg}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Wand2 className="h-3 w-3 text-blue-600" />
                    {draftingMsg ? 'Drafting...' : 'AI: write my message'}
                  </button>
                </div>
              </div>
              <textarea
                id="req-details"
                rows={4}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe units needed, hospital name, medicine dosage, or pickup timing..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-white focus:border-teal-600 focus:outline-none"
              />
              {aiUrgencyHint && (
                <p className="mt-1.5 text-xs font-medium text-teal-700 dark:text-teal-400">
                  {aiUrgencyHint}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="req-phone"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Contact Phone (10 digits)
              </label>
              <input
                id="req-phone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="9823011001"
                className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            {formError && (
              <p className="text-xs font-semibold text-red-600 dark:text-red-400">{formError}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-11 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : t(language, 'btnSubmitRequest')}
            </button>
          </form>

          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Need a ride to the hospital?
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Local Pune volunteers can assist with wheelchair-friendly hospital transport,
                supplies delivery, or senior care support.
              </p>
              <Link
                to="/community"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-4 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50"
              >
                Request Hospital Transport
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Donor & Provider Filters */}
          <div className="grid gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="dir-type"
                className="block text-[11px] font-semibold text-slate-500 mb-1"
              >
                Assistance Type
              </label>
              <select
                id="dir-type"
                value={searchType}
                onChange={(e) =>
                  setSearchType(e.target.value as 'blood' | 'medicine' | 'other')
                }
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
              >
                <option value="blood">Blood Donors (Smart Match)</option>
                <option value="medicine">Medicine Pharmacies</option>
                <option value="other">Oxygen & Medical Aid NGOs</option>
              </select>
            </div>

            {searchType === 'blood' && (
              <div>
                <label
                  htmlFor="dir-bg"
                  className="block text-[11px] font-semibold text-slate-500 mb-1"
                >
                  Recipient Blood Group
                </label>
                <select
                  id="dir-bg"
                  value={filterBlood}
                  onChange={(e) => setFilterBlood(e.target.value as BloodGroup | 'ALL')}
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
                >
                  <option value="ALL">All Blood Groups</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="dir-area"
                className="block text-[11px] font-semibold text-slate-500 mb-1"
              >
                Target Pune Area
              </label>
              <select
                id="dir-area"
                value={filterArea}
                onChange={(e) => setFilterArea(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
              >
                {searchType !== 'blood' && <option value="ALL">All Pune Areas</option>}
                {PUNE_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingDirectory ? (
            <div className="grid gap-4 md:grid-cols-2">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : searchType === 'blood' ? (
            <div className="grid gap-4 md:grid-cols-2">
              {rankedDonors.map((match) => {
                const { donor, score, compatibility, distanceKm, eligible, eligibleInDays } = match;
                const phoneVisible = revealedPhones.has(donor.id);

                return (
                  <div
                    key={donor.id}
                    className={`rounded-2xl border p-5 transition-colors ${
                      eligible
                        ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                            {donor.name}
                          </h3>
                          <span className="rounded-md bg-red-50 dark:bg-red-950/60 px-2 py-0.5 text-xs font-bold text-red-700 dark:text-red-300">
                            {donor.bloodGroup}
                          </span>
                          {donor.verified && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Verified
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>
                            <MapPin className="mr-0.5 inline h-3 w-3" />
                            {donor.area} ({distanceKm} km away)
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-semibold ${
                              compatibility === 'perfect'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-blue-700 dark:text-blue-400'
                            }`}
                          >
                            {compatibility === 'perfect' ? 'Perfect match' : 'Compatible'}
                          </span>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {eligible ? (
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                              <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                              Eligible to donate now
                            </span>
                          ) : (
                            <span>Eligible in {eligibleInDays} days</span>
                          )}
                        </p>
                      </div>

                      <ScoreRing score={score} />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                      <button
                        type="button"
                        onClick={() => revealPhone(donor.id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Phone className="h-3.5 w-3.5 text-teal-600" />
                        {phoneVisible ? donor.phone : `Contact (${maskPhone(donor.phone)})`}
                      </button>

                      <button
                        type="button"
                        disabled={!eligible || !donor.available}
                        onClick={() => handleNotifyDonor(donor)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-40"
                      >
                        <BellRing className="h-3.5 w-3.5" />
                        Notify donor
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : filteredProviders.length === 0 ? (
            <EmptyState
              icon={Droplets}
              title="No providers in this area"
              description="Try selecting All Pune Areas to see verified pharmacies and medical-aid providers."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredProviders.map((prov) => (
                <div
                  key={prov.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {prov.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {prov.area}, {prov.city}
                      </p>
                    </div>
                    {prov.verified ? (
                      <StatusBadge status="Verified" />
                    ) : (
                      <StatusBadge status="Community" />
                    )}
                  </div>
                  {prov.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {prov.description}
                    </p>
                  )}
                  <div className="pt-1">
                    <a
                      href={`tel:${prov.phone}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      Call {prov.phone}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
