import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Star } from 'lucide-react';
import { LiveTrackingMap } from '../components/LiveMap';
import {
  EmptyState,
  PageHeader,
  SkeletonCard,
  StarRating,
  StatusBadge,
  StatusStepper,
} from '../components/ui/SharedUI';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { db } from '../services/db';
import { AssistanceRequest, SupportRequest, User } from '../types';
import { formatTimeAgo } from '../utils/geo';

export function MyRequestsPage() {
  const { currentUser, language, addToast, refreshNotifications } = useApp();
  const [assistance, setAssistance] = useState<AssistanceRequest[]>([]);
  const [support, setSupport] = useState<SupportRequest[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [ratingDrafts, setRatingDrafts] = useState<
    Record<string, { rating: number; feedback: string }>
  >({});

  const loadData = async () => {
    const [ar, sr, allUsers] = await Promise.all([
      db.getAssistanceRequests(),
      db.getSupportRequests(),
      db.getUsers(),
    ]);
    const sortByPriority = <T extends { urgency?: string; createdAt: string }>(arr: T[]) =>
      [...arr].sort((a, b) => {
        const rank = (u?: string) => (u === 'emergency' ? 0 : u === 'urgent' ? 1 : 2);
        const diff = rank(a.urgency) - rank(b.urgency);
        return diff !== 0 ? diff : b.createdAt.localeCompare(a.createdAt);
      });

    setAssistance(sortByPriority(ar.filter((r) => r.userId === currentUser.id)));
    setSupport(sortByPriority(sr.filter((r) => r.userId === currentUser.id)));
    setUsers(allUsers);
    setLoading(false);
  };

  useEffect(() => {
    setLoading(true);
    loadData();
    const handler = () => loadData();
    window.addEventListener('careconnect_db_updated', handler);
    return () => window.removeEventListener('careconnect_db_updated', handler);
  }, [currentUser.id]);

  const handleRateSubmit = async (reqId: string) => {
    const draft = ratingDrafts[reqId] || { rating: 5, feedback: '' };
    await db.rateSupportRequest(reqId, draft.rating, draft.feedback);
    await refreshNotifications();
    addToast('Thank you for rating your volunteer!', 'success');
    await loadData();
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(language, 'navMyRequests')}
        subtitle={`Track medical assistance and community support requests for ${currentUser.name}.`}
        action={
          <div className="flex gap-2">
            <Link
              to="/assistance"
              className="inline-flex h-10 items-center rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              + Medical Aid
            </Link>
            <Link
              to="/community"
              className="inline-flex h-10 items-center rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white hover:bg-teal-700"
            >
              + Community Help
            </Link>
          </div>
        }
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : assistance.length === 0 && support.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No requests submitted yet"
          description="Request blood, medicines, hospital transport, or elderly care to track progress here."
        />
      ) : (
        <div className="space-y-8">
          {/* Community Support Requests */}
          {support.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Community Support & Transport ({support.length})
              </h2>
              <div className="space-y-4">
                {support.map((req) => {
                  const vol = users.find((u) => u.id === req.volunteerId);
                  const stepIdx =
                    req.status === 'open'
                      ? 0
                      : req.status === 'accepted'
                      ? 1
                      : req.status === 'in_progress'
                      ? 2
                      : 3;
                  const draft = ratingDrafts[req.id] || { rating: 5, feedback: '' };
                  const isHighUrgency = req.urgency === 'urgent' || req.urgency === 'emergency';

                  return (
                    <div
                      key={req.id}
                      className={`rounded-2xl border bg-white dark:bg-slate-900 p-5 ${
                        req.urgency === 'emergency'
                          ? 'border-red-400 dark:border-red-700'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold capitalize text-slate-900 dark:text-white">
                              {req.type.replace('_', ' ')} Request
                            </h3>
                            <StatusBadge status={req.status} />
                            {isHighUrgency && (
                              <StatusBadge status={req.urgency!} pulse />
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            Posted {formatTimeAgo(req.createdAt)} · {req.pickupArea || 'Pune'}
                          </p>
                        </div>

                        {vol && (
                          <div className="text-right text-xs">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              Volunteer: {vol.name}
                            </p>
                            <p className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 tabular-nums">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {vol.ratingAvg?.toFixed(1) ?? '4.8'}
                            </p>
                          </div>
                        )}
                      </div>

                      <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
                        {req.details}
                      </p>

                      <div className="mt-4 grid gap-6 md:grid-cols-12 items-start">
                        <div className="md:col-span-4">
                          <StatusStepper
                            steps={['Open', 'Accepted', 'In Progress', 'Completed']}
                            currentStepIndex={stepIdx}
                          />
                        </div>

                        <div className="md:col-span-8">
                          {req.type === 'transport' && req.status === 'in_progress' && (
                            <LiveTrackingMap
                              pickupArea={req.pickupArea || 'Kondhwa'}
                              destinationArea={req.destinationArea || 'Deccan'}
                              volunteer={vol}
                              status={req.status}
                            />
                          )}

                          {req.status === 'completed' && !req.rating && (
                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                Rate your experience with {vol?.name ?? 'the volunteer'}
                              </p>
                              <StarRating
                                value={draft.rating}
                                onChange={(r) =>
                                  setRatingDrafts((prev) => ({
                                    ...prev,
                                    [req.id]: { ...draft, rating: r },
                                  }))
                                }
                              />
                              <input
                                type="text"
                                value={draft.feedback}
                                onChange={(e) =>
                                  setRatingDrafts((prev) => ({
                                    ...prev,
                                    [req.id]: { ...draft, feedback: e.target.value },
                                  }))
                                }
                                placeholder="Write brief feedback (optional)..."
                                className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() => handleRateSubmit(req.id)}
                                className="h-9 rounded-lg bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700"
                              >
                                Submit Rating
                              </button>
                            </div>
                          )}

                          {req.status === 'completed' && req.rating && (
                            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/30 p-3.5 text-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                                  Your Rating:
                                </span>
                                <StarRating value={req.rating} readonly />
                              </div>
                              {req.feedback && (
                                <p className="mt-1 text-slate-600 dark:text-slate-300">
                                  &ldquo;{req.feedback}&rdquo;
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Medical Assistance Requests */}
          {assistance.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Medical Assistance Requests ({assistance.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {assistance.map((req) => {
                  const stepIdx =
                    req.status === 'open' ? 0 : req.status === 'accepted' ? 1 : 2;
                  return (
                    <div
                      key={req.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold capitalize text-slate-900 dark:text-white">
                              {req.type} {req.bloodGroup ? `(${req.bloodGroup})` : ''}
                            </h3>
                            <StatusBadge status={req.status} />
                            {(req.urgency === 'urgent' || req.urgency === 'emergency') && (
                              <StatusBadge status={req.urgency} pulse />
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {req.area} · {formatTimeAgo(req.createdAt)}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{req.details}</p>
                      {req.acceptedByName && (
                        <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                          Handled by: {req.acceptedByName}
                        </p>
                      )}
                      <StatusStepper
                        steps={['Open', 'Accepted', 'Fulfilled']}
                        currentStepIndex={stepIdx}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
