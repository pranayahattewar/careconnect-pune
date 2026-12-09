import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  CheckCircle2,
  Clock,
  HeartHandshake,
  MapPin,
  Navigation,
  Star,
  Trophy,
} from 'lucide-react';
import {
  BadgeChip,
  EmptyState,
  PageHeader,
  SkeletonCard,
  StatCard,
  StatusBadge,
} from '../components/ui/SharedUI';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { db } from '../services/db';
import { SupportRequest, User } from '../types';
import { formatTimeAgo, getAreaCoords, getDistanceKm } from '../utils/geo';

export function VolunteerDashboard() {
  const { currentUser, language, refreshUsers, refreshNotifications, addToast } = useApp();
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'open' | 'active' | 'completed' | 'leaderboard'>('open');
  const [unlockedBanner, setUnlockedBanner] = useState<string | null>(null);

  const loadData = async () => {
    const [reqs, allUsers] = await Promise.all([db.getSupportRequests(), db.getUsers()]);
    setRequests(reqs);
    setUsers(allUsers);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener('careconnect_db_updated', handler);
    return () => window.removeEventListener('careconnect_db_updated', handler);
  }, []);

  const myCoords = getAreaCoords(currentUser.area);

  const openRequests = useMemo(() => {
    return requests
      .filter((r) => r.status === 'open')
      .map((r) => {
        const coords = getAreaCoords(r.pickupArea || 'Kondhwa');
        const dist = getDistanceKm(myCoords.lat, myCoords.lng, coords.lat, coords.lng);
        return { req: r, dist };
      })
      .sort((a, b) => {
        const rank = (u?: string) => (u === 'emergency' ? 0 : u === 'urgent' ? 1 : 2);
        const diff = rank(a.req.urgency) - rank(b.req.urgency);
        if (diff !== 0) return diff;
        return a.dist - b.dist;
      });
  }, [requests, myCoords]);

  const myActiveTasks = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.volunteerId === currentUser.id &&
          (r.status === 'accepted' || r.status === 'in_progress')
      ),
    [requests, currentUser.id]
  );

  const completedTasks = useMemo(
    () =>
      requests.filter(
        (r) => r.volunteerId === currentUser.id && r.status === 'completed'
      ),
    [requests, currentUser.id]
  );

  const volunteersLeaderboard = useMemo(
    () =>
      users
        .filter((u) => u.role === 'volunteer')
        .sort((a, b) => (b.points || 0) - (a.points || 0)),
    [users]
  );

  const handleStatusUpdate = async (
    reqId: string,
    nextStatus: 'accepted' | 'in_progress' | 'completed'
  ) => {
    const res = await db.updateSupportRequestStatus(reqId, nextStatus, currentUser.id);
    await Promise.all([loadData(), refreshUsers(), refreshNotifications()]);

    if (res.pointsAwarded > 0) {
      addToast(`Task updated! +${res.pointsAwarded} volunteer points earned.`, 'success');
    } else {
      addToast('Task moved to In Progress.', 'info');
    }

    if (res.unlockedBadges.length > 0) {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      setUnlockedBanner(`New Badge Unlocked: ${res.unlockedBadges.join(', ')}!`);
    }
  };

  const points = currentUser.points || 0;
  const level = Math.floor(points / 100) + 1;
  const levelProgress = points % 100;

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome back, ${currentUser.name}`}
        subtitle={`Volunteer Hub · ${currentUser.area}, Pune · Level ${level} Responder`}
      />

      {/* Profile Progress & Badges Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2 flex-1 max-w-md">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-700 dark:text-slate-200 tabular-nums">
              {points} Points · Level {level}
            </span>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {100 - levelProgress} pts to Level {level + 1}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-600 to-blue-600 transition-all duration-300"
              style={{ width: `${levelProgress}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(currentUser.badges || []).map((b) => (
            <BadgeChip key={b} name={b} />
          ))}
          <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200 ml-2">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            {currentUser.ratingAvg?.toFixed(1) ?? '4.8'}
          </span>
        </div>
      </div>

      {unlockedBanner && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 p-4 text-sm font-semibold text-amber-900 dark:text-amber-200">
          <span className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-600" />
            {unlockedBanner}
          </span>
          <button
            type="button"
            onClick={() => setUnlockedBanner(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Open Requests" value={openRequests.length} icon={Clock} />
        <StatCard label="My Active Tasks" value={myActiveTasks.length} icon={Navigation} />
        <StatCard label="Completed Cases" value={completedTasks.length} icon={CheckCircle2} />
        <StatCard
          label="Total Handled"
          value={myActiveTasks.length + completedTasks.length}
          icon={HeartHandshake}
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 w-fit">
        {[
          { id: 'open' as const, label: `Open Requests (${openRequests.length})` },
          { id: 'active' as const, label: `My Active Tasks (${myActiveTasks.length})` },
          { id: 'completed' as const, label: `Completed (${completedTasks.length})` },
          { id: 'leaderboard' as const, label: 'Leaderboard' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-teal-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : tab === 'open' ? (
        openRequests.length === 0 ? (
          <EmptyState
            icon={HeartHandshake}
            title="All community requests are handled!"
            description="Check back shortly or review your active tasks."
          />
        ) : (
          <div className="space-y-4">
            {openRequests.map(({ req, dist }, idx) => {
              const requester = users.find((u) => u.id === req.userId);
              const isEmergency = req.urgency === 'emergency';
              return (
                <div
                  key={req.id}
                  className={`rounded-2xl border bg-white dark:bg-slate-900 p-5 ${
                    isEmergency
                      ? 'border-2 border-red-500 ring-4 ring-red-500/15 animate-pulse'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold capitalize text-slate-900 dark:text-white">
                          {req.type.replace('_', ' ')}
                        </h3>
                        {(req.urgency === 'urgent' || isEmergency) && (
                          <StatusBadge status={req.urgency!} pulse />
                        )}
                        {idx === 0 && (
                          <span className="rounded-md bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                            Best match for you
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {requester?.name ?? 'Patient'} ·{' '}
                        <MapPin className="inline h-3 w-3" /> {req.pickupArea || 'Pune'} ({dist} km
                        away) · {formatTimeAgo(req.createdAt)}
                      </p>
                      <p className="pt-1 text-sm text-slate-700 dark:text-slate-300">
                        {req.details}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(req.id, 'accepted')}
                      className="h-10 rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700 whitespace-nowrap shrink-0"
                    >
                      {t(language, 'btnAcceptTask')} (+10 pts)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : tab === 'active' ? (
        myActiveTasks.length === 0 ? (
          <EmptyState
            icon={Navigation}
            title="No active tasks"
            description="Accept an open task to start helping patients and earning points."
          />
        ) : (
          <div className="space-y-4">
            {myActiveTasks.map((req) => {
              const requester = users.find((u) => u.id === req.userId);
              return (
                <div
                  key={req.id}
                  className={`rounded-2xl border bg-white dark:bg-slate-900 p-5 ${
                    req.urgency === 'emergency'
                      ? 'border-2 border-red-500'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base font-bold capitalize text-slate-900 dark:text-white">
                          {req.type.replace('_', ' ')} · {requester?.name ?? 'Patient'}
                        </h3>
                        <StatusBadge status={req.status} />
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300">{req.details}</p>
                      {req.destinationArea && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Route: {req.pickupArea} → {req.destinationArea}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {req.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(req.id, 'in_progress')}
                          className="h-10 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-700 whitespace-nowrap"
                        >
                          {t(language, 'btnStartTask')}
                        </button>
                      )}
                      {req.status === 'in_progress' && (
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(req.id, 'completed')}
                          className="h-10 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                        >
                          Arrived &amp; {t(language, 'btnCompleteTask')} (+50 pts)
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : tab === 'completed' ? (
        <div className="grid gap-4 md:grid-cols-2">
          {completedTasks.map((req) => (
            <div
              key={req.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold capitalize text-slate-900 dark:text-white">
                  {req.type.replace('_', ' ')}
                </span>
                <StatusBadge status={req.status} />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{req.details}</p>
              {req.rating && (
                <p className="text-xs font-medium text-amber-600 dark:text-amber-400 tabular-nums">
                  Rated {req.rating}/5 {req.feedback ? `· "${req.feedback}"` : ''}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {volunteersLeaderboard.map((vol, i) => (
              <div
                key={vol.id}
                className="flex items-center justify-between px-5 py-4 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 font-bold tabular-nums text-xs">
                    {i === 0 ? <Trophy className="h-4 w-4" /> : `#${i + 1}`}
                  </span>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {vol.name} {vol.id === currentUser.id ? '(You)' : ''}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {vol.area} · {(vol.badges || []).join(', ') || 'Volunteer'}
                    </p>
                  </div>
                </div>
                <span className="font-display text-base font-bold tabular-nums text-teal-700 dark:text-teal-400">
                  {vol.points || 0} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
