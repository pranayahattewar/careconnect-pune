import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Bot,
  Droplets,
  HeartHandshake,
  MapPin,
  ShieldAlert,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { db } from '../services/db';
import { UserRole } from '../types';

function CountUpNumber({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let frame = 0;
    const totalFrames = 28;
    const id = window.setInterval(() => {
      frame += 1;
      setVal(Math.round((target * frame) / totalFrames));
      if (frame >= totalFrames) window.clearInterval(id);
    }, 24);
    return () => window.clearInterval(id);
  }, [target]);

  return (
    <span className="tabular-nums">
      {val}
      {suffix}
    </span>
  );
}

export function HomePage() {
  const { language, signInAsRole, addToast } = useApp();
  const navigate = useNavigate();
  const [counts, setCounts] = useState({
    appointments: 165,
    fulfilled: 94,
    volunteers: 42,
    livesHelped: 310,
  });

  useEffect(() => {
    db.getAll().then((data) => {
      const fulfilledCount =
        data.assistanceRequests.filter((r) => r.status === 'fulfilled').length +
        data.supportRequests.filter((r) => r.status === 'completed').length;
      setCounts({
        appointments: 160 + data.appointments.length,
        fulfilled: 90 + fulfilledCount,
        volunteers: 40 + data.users.filter((u) => u.role === 'volunteer').length,
        livesHelped: 300 + data.appointments.length + fulfilledCount,
      });
    });
  }, []);

  const handleRoleSelect = async (role: UserRole) => {
    const user = await signInAsRole(role);
    addToast(`Signed in as ${user.name} (${role})`, 'success');
    if (role === 'patient') navigate('/care');
    else if (role === 'volunteer') navigate('/volunteer');
    else navigate('/provider');
  };

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section with Animated Gradient Mesh */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-teal-50/90 via-blue-50/80 to-violet-50/90 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/60 px-6 py-10 sm:px-10 sm:py-14">
        {/* Floating gradient blobs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-20 h-72 w-72 rounded-full bg-teal-400/25 blur-3xl animate-blob"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-10 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl animate-blob-delayed"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.04)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(248,250,252,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(248,250,252,0.03)_1px,transparent_1px)] bg-[size:36px_36px]"
        />

        <div className="relative z-10 grid items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs font-semibold tracking-wide text-teal-700 dark:text-teal-400">
              Pune Community Healthcare Network
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl leading-[1.12] text-balance">
              {t(language, 'tagline')}
            </h1>
            <p className="mt-4 max-w-xl text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {t(language, 'heroSubtitle')}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/care"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
              >
                {t(language, 'heroPrimaryCta')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/assistance"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 px-5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Blood & Medical Aid
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-64 sm:h-72 lg:h-full min-h-[260px] overflow-hidden rounded-2xl border border-white/60 dark:border-slate-700/60 bg-gradient-to-br from-teal-600 to-blue-700 shadow-xl">
              <img
                src="/src/assets/images/hero_care_network_1796793710660.jpg"
                alt="CareConnect community clinic and medical care network in Pune"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <p className="text-xs font-medium text-teal-200">
                  Kondhwa · Deccan · Kothrud · Baner · Hadapsar
                </p>
                <p className="mt-0.5 font-display text-sm font-semibold">
                  10 Hospitals & Clinics · 16 Verified Specialists · 24 Donors
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Cards */}
      <section>
        <div className="mb-5">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {t(language, 'chooseRole')}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Instant role switching with pre-seeded Pune profiles—no sign-up required.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              role: 'patient' as UserRole,
              title: t(language, 'rolePatient'),
              demoName: 'Riya Sharma · Kondhwa',
              desc: t(language, 'rolePatientDesc'),
              icon: Stethoscope,
              accent: 'from-teal-600 to-emerald-600',
            },
            {
              role: 'provider' as UserRole,
              title: t(language, 'roleProvider'),
              demoName: 'Dr. Meera Kulkarni · Sanjeevani Hospital',
              desc: t(language, 'roleProviderDesc'),
              icon: Activity,
              accent: 'from-blue-600 to-indigo-600',
            },
            {
              role: 'volunteer' as UserRole,
              title: t(language, 'roleVolunteer'),
              demoName: 'Sameer Joshi · 180 pts',
              desc: t(language, 'roleVolunteerDesc'),
              icon: HeartHandshake,
              accent: 'from-violet-600 to-purple-600',
            },
          ].map((card, i) => (
            <motion.button
              key={card.role}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.28 }}
              whileHover={{ y: -3 }}
              onClick={() => handleRoleSelect(card.role)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md p-6 text-left shadow-sm hover:border-teal-500/70 hover:shadow-md transition-all cursor-pointer"
            >
              <div>
                <div
                  className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-sm`}
                >
                  <card.icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {card.title}
                </h3>
                <p className="mt-1 text-xs font-medium text-teal-700 dark:text-teal-400">
                  {card.demoName}
                </p>
                <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {card.desc}
                </p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400">
                <span>Enter {card.title} View</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Animated Count-up Impact Counters */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Appointments Booked', value: counts.appointments, icon: Stethoscope },
          { label: 'Requests Fulfilled', value: counts.fulfilled, icon: Droplets },
          { label: 'Active Volunteers', value: counts.volunteers, icon: Users },
          { label: 'Lives Helped in Pune', value: counts.livesHelped, icon: HeartHandshake },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {stat.label}
              </p>
              <stat.icon className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
              <CountUpNumber target={stat.value} suffix="+" />
            </p>
          </div>
        ))}
      </section>

      {/* Bento Grid Highlighting Key Features */}
      <section>
        <div className="mb-5">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Built for Fast, Coordinated Care
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            From symptom routing and smart donor matching to live volunteer transport tracking.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-7 flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="p-6">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                <Droplets className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Smart Donor Match & Hospital Blood Stock
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Ranks compatible Pune blood donors by ABO/Rh compatibility, 90-day donation
                eligibility, verification status, and Haversine distance.
              </p>
            </div>
            <img
              src="/src/assets/images/feature_emergency_care_1796793712171.jpg"
              alt="Clinical blood bank and reception coordination"
              referrerPolicy="no-referrer"
              className="h-48 w-full object-cover border-t border-slate-100 dark:border-slate-800"
            />
          </div>

          <div className="md:col-span-5 flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="p-6">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
                <MapPin className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Live Transport & Elderly Care
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Patients track volunteer pickups on an interactive OpenStreetMap route with real-time
                ETA and one-tap call.
              </p>
            </div>
            <img
              src="/src/assets/images/feature_community_support_1796793709281.jpg"
              alt="Community volunteer assisting an elderly patient outside a Pune clinic"
              referrerPolicy="no-referrer"
              className="h-48 w-full object-cover border-t border-slate-100 dark:border-slate-800"
            />
          </div>

          <div className="md:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Bot className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Multilingual AI Triage & CareBot
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Voice and text symptom routing in English, Hindi, and Marathi—plus an action-enabled
              CareBot that navigates and pre-fills requests directly.
            </p>
          </div>

          <div className="md:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              One-Tap Emergency SOS & Health Passport QR
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              5-second SOS countdown dispatches emergency alerts to nearby volunteers and hospitals,
              shares your Health Passport, and connects to 108/112.
            </p>
          </div>
        </div>
      </section>

      {/* 3-Step Flow & Why CareConnect */}
      <section className="grid gap-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            How CareConnect Works
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                step: '01. Discover',
                desc: 'Search verified Pune hospitals, clinics, and doctors by specialty, area, or AI symptom routing.',
              },
              {
                step: '02. Request',
                desc: 'Book a confirmed slot, post urgent blood/medicine needs, or request hospital transport.',
              },
              {
                step: '03. Get Help',
                desc: 'Providers confirm stock and slots while local volunteers accept tasks with live ETA tracking.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4"
              >
                <p className="font-display text-sm font-bold text-teal-700 dark:text-teal-400">
                  {item.step}
                </p>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-center border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-6 lg:pt-0 lg:pl-8">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Why CareConnect?
          </h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Healthcare access rarely stops at a doctor&apos;s prescription—patients also need safe
            rides, compatible blood donors, and timely pharmacy support. CareConnect unifies clinics,
            providers, and neighborhood volunteers into one coordinated network.
          </p>
          <div className="mt-4">
            <Link
              to="/impact"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              Explore Pune Impact Analytics
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
