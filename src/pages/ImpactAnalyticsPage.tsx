import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Clock, MapPin, Sparkles, TrendingUp } from 'lucide-react';
import { PageHeader, SkeletonCard, StatCard } from '../components/ui/SharedUI';
import { useApp } from '../context/AppContext';
import { generateWeeklyInsight } from '../services/ai';
import { db } from '../services/db';
import { AssistanceRequest, SupportRequest, WeeklyTrendPoint } from '../types';

const PIE_COLORS = ['#0D9488', '#2563EB', '#7C3AED', '#F59E0B'];

export function ImpactAnalyticsPage() {
  const { language } = useApp();
  const [assistance, setAssistance] = useState<AssistanceRequest[]>([]);
  const [support, setSupport] = useState<SupportRequest[]>([]);
  const [trends, setTrends] = useState<WeeklyTrendPoint[]>([]);
  const [insight, setInsight] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      db.getAssistanceRequests(),
      db.getSupportRequests(),
      db.getWeeklyTrends(),
    ]).then(async ([ar, sr, wk]) => {
      setAssistance(ar);
      setSupport(sr);
      setTrends(wk);
      setLoading(false);

      const fulfilled =
        ar.filter((r) => r.status === 'fulfilled').length +
        sr.filter((r) => r.status === 'completed').length;
      const total = ar.length + sr.length || 1;
      const rate = Math.round((fulfilled / total) * 100);

      const areaTotals: Record<string, number> = {};
      ar.forEach((r) => {
        areaTotals[r.area] = (areaTotals[r.area] || 0) + 1;
      });
      sr.forEach((r) => {
        const a = r.pickupArea || 'Kondhwa';
        areaTotals[a] = (areaTotals[a] || 0) + 1;
      });
      const topArea =
        Object.entries(areaTotals).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Kondhwa';

      const text = await generateWeeklyInsight(
        {
          totalRequests: total,
          fulfilled,
          fulfilmentRate: rate,
          topArea,
          weeklyTrendLast: wk[wk.length - 1],
        },
        language
      );
      setInsight(text);
    });
  }, [language]);

  const byTypeData = useMemo(() => {
    const counts = {
      Blood: assistance.filter((r) => r.type === 'blood').length,
      Medicine: assistance.filter((r) => r.type === 'medicine').length,
      Transport: support.filter((r) => r.type === 'transport').length,
      'Care & Supplies':
        support.filter((r) => r.type === 'supplies' || r.type === 'elderly_care').length +
        assistance.filter((r) => r.type === 'other').length,
    };
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [assistance, support]);

  const statusData = useMemo(() => {
    return [
      {
        status: 'Open',
        count:
          assistance.filter((r) => r.status === 'open').length +
          support.filter((r) => r.status === 'open').length,
      },
      {
        status: 'Accepted',
        count:
          assistance.filter((r) => r.status === 'accepted').length +
          support.filter((r) => r.status === 'accepted').length,
      },
      {
        status: 'In Progress',
        count: support.filter((r) => r.status === 'in_progress').length,
      },
      {
        status: 'Completed',
        count:
          assistance.filter((r) => r.status === 'fulfilled').length +
          support.filter((r) => r.status === 'completed').length,
      },
    ];
  }, [assistance, support]);

  const areaDemand = useMemo(() => {
    const map: Record<string, { total: number; open: number }> = {};
    assistance.forEach((r) => {
      if (!map[r.area]) map[r.area] = { total: 0, open: 0 };
      map[r.area].total += 1;
      if (r.status === 'open') map[r.area].open += 1;
    });
    support.forEach((r) => {
      const a = r.pickupArea || 'Kondhwa';
      if (!map[a]) map[a] = { total: 0, open: 0 };
      map[a].total += 1;
      if (r.status === 'open') map[a].open += 1;
    });
    return Object.entries(map)
      .map(([area, v]) => ({ area, ...v }))
      .sort((a, b) => b.total - a.total);
  }, [assistance, support]);

  const totalRequests = assistance.length + support.length;
  const completedTotal =
    assistance.filter((r) => r.status === 'fulfilled').length +
    support.filter((r) => r.status === 'completed').length;
  const fulfilmentRate = totalRequests
    ? Math.round((completedTotal / totalRequests) * 100)
    : 0;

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
        title="Pune Community Impact Analytics"
        subtitle="Real-time operational overview of medical requests, volunteer response speed, and area demand."
      />

      {/* AI Insight of the Week */}
      <div className="rounded-2xl border border-teal-200 dark:border-teal-800 bg-gradient-to-r from-teal-50/80 to-blue-50/80 dark:from-teal-950/50 dark:to-blue-950/40 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-teal-800 dark:text-teal-300">
              AI Insight of the Week
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
              {insight || 'Analyzing current Pune community demand and fulfilment trends...'}
            </p>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Avg Response Time" value="18 min" subtext="Across Pune zones" icon={Clock} />
        <StatCard
          label="Fulfilment Rate"
          value={`${fulfilmentRate}%`}
          subtext={`${completedTotal} of ${totalRequests} resolved`}
          icon={TrendingUp}
        />
        <StatCard label="Total Community Requests" value={totalRequests} icon={Activity} />
        <StatCard
          label="Active Pune Hotspots"
          value={areaDemand.filter((a) => a.open > 0).length}
          icon={MapPin}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Requests by Type
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byTypeData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {byTypeData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Status Distribution
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            6-Week Activity Trend
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" />
                <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="appointments" stroke="#0D9488" strokeWidth={2.5} />
                <Line type="monotone" dataKey="assistance" stroke="#2563EB" strokeWidth={2.5} />
                <Line type="monotone" dataKey="support" stroke="#7C3AED" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Top Pune Areas by Demand
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={areaDemand}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" />
                <XAxis dataKey="area" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="total" fill="#0D9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Unmet Need Hotspots */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">
          Unmet Need Hotspots (Open Requests)
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {areaDemand
            .filter((a) => a.open > 0)
            .sort((a, b) => b.open - a.open)
            .map((spot) => (
              <div
                key={spot.area}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3"
              >
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {spot.area}
                </span>
                <span className="rounded-md bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 text-xs font-bold tabular-nums text-amber-800 dark:text-amber-300">
                  {spot.open} open
                </span>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
