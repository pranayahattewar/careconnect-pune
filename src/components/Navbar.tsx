import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  HeartPulse,
  Menu,
  Moon,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { formatTimeAgo } from '../utils/geo';
import { Language } from '../types';

export function Navbar() {
  const {
    currentUser,
    users,
    switchUser,
    language,
    setLanguage,
    theme,
    toggleTheme,
    largeText,
    toggleLargeText,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();

  const location = useLocation();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks =
    currentUser.role === 'patient'
      ? [
          { to: '/care', label: t(language, 'navFindCare') },
          { to: '/appointments', label: t(language, 'navAppointments') },
          { to: '/assistance', label: t(language, 'navAssistance') },
          { to: '/community', label: t(language, 'navCommunity') },
          { to: '/my-requests', label: t(language, 'navMyRequests') },
          { to: '/profile', label: t(language, 'navPassport') },
        ]
      : currentUser.role === 'volunteer'
      ? [
          { to: '/volunteer', label: t(language, 'navDashboard') },
          { to: '/care', label: t(language, 'navFindCare') },
          { to: '/impact', label: t(language, 'navImpact') },
        ]
      : [
          { to: '/provider', label: t(language, 'navDashboard') },
          { to: '/care', label: t(language, 'navFindCare') },
          { to: '/impact', label: t(language, 'navImpact') },
        ];

  const handleRoleSwitch = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    await switchUser(userId);
    setRoleMenuOpen(false);
    setMobileMenuOpen(false);
    if (target) {
      if (target.role === 'patient') navigate('/care');
      else if (target.role === 'volunteer') navigate('/volunteer');
      else navigate('/provider');
    }
  };

  return (
    <header className="sticky top-0 z-40 h-14 sm:h-16 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-600 to-blue-600 text-white">
            <HeartPulse className="h-4.5 w-4.5" />
          </span>
          <span>CareConnect</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-5">
          {navLinks.map((link) => {
            const active =
              location.pathname === link.to ||
              (link.to === '/care' && location.pathname.startsWith('/care'));
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 py-1 ${
                  active
                    ? 'border-teal-600 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <select
            aria-label="Select language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="hidden sm:block h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-teal-600"
          >
            <option value="en">EN</option>
            <option value="hi">हिंदी</option>
            <option value="mr">मराठी</option>
          </select>

          <button
            type="button"
            onClick={toggleLargeText}
            aria-label="Toggle large text size"
            title="Toggle text size (A+)"
            className={`hidden sm:flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-teal-600 ${
              largeText
                ? 'border-teal-600 bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            A+
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-teal-600"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setRoleMenuOpen(false);
              }}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-teal-600"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold tabular-nums text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xl z-50">
                <div className="mb-2 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Notifications ({unreadCount})
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-medium text-teal-600 hover:underline dark:text-teal-400"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 space-y-1.5 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">No notifications yet.</p>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className={`w-full rounded-xl p-2.5 text-left transition-colors ${
                          n.read
                            ? 'bg-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                            : 'bg-teal-50/70 dark:bg-teal-950/30 text-slate-900 dark:text-slate-100 hover:bg-teal-50 dark:hover:bg-teal-950/50'
                        }`}
                      >
                        <p className="text-xs leading-relaxed">{n.message}</p>
                        <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                          {formatTimeAgo(n.createdAt)}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Role / Demo User Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setRoleMenuOpen((o) => !o);
                setNotifOpen(false);
              }}
              aria-label="Switch demo role"
              className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <UserCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="max-w-[100px] truncate">{currentUser.name}</span>
              <span className="hidden md:inline text-slate-400">·</span>
              <span className="hidden md:inline capitalize text-teal-700 dark:text-teal-400">
                {currentUser.role}
              </span>
            </button>

            {roleMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 shadow-xl z-50">
                <p className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-400">
                  Switch Demo Account
                </p>
                <div className="space-y-1">
                  {users.map((u) => {
                    const selected = u.id === currentUser.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleRoleSwitch(u.id)}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                          selected
                            ? 'bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-100'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div>
                          <p className="font-semibold">{u.name}</p>
                          <p className="text-[11px] capitalize text-slate-500 dark:text-slate-400">
                            {u.role} · {u.area}
                          </p>
                        </div>
                        {selected && <Check className="h-4 w-4 text-teal-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          >
            {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-2 shadow-lg">
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                  location.pathname === link.to
                    ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-2.5">
            <select
              aria-label="Select language mobile"
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="mr">मराठी</option>
            </select>
            <button
              type="button"
              onClick={toggleLargeText}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {largeText ? 'Text: Large (A+)' : 'Text: Standard'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
