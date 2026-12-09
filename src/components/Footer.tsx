import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';

export function Footer() {
  const { language, resetDemo } = useApp();
  const [resetting, setResetting] = useState(false);

  const handleReset = async () => {
    setResetting(true);
    try {
      await resetDemo();
    } finally {
      setResetting(false);
    }
  };

  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/70">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            CareConnect · Pune Community Healthcare Network
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(language, 'footerDisclaimer')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <Link
            to="/impact"
            className="text-xs font-medium text-slate-600 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400 whitespace-nowrap"
          >
            {t(language, 'navImpact')}
          </Link>
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} />
            {t(language, 'btnResetDemo')}
          </button>
        </div>
      </div>
    </footer>
  );
}
