import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { PageHeader, SkeletonCard } from '../components/ui/SharedUI';
import { useApp } from '../context/AppContext';
import { db } from '../services/db';
import { BloodGroup, HealthPassport } from '../types';
import { BLOOD_GROUPS } from '../utils/blood';

export function HealthPassportPage() {
  const { currentUser, addToast } = useApp();
  const [passport, setPassport] = useState<HealthPassport | null>(null);
  const [allergiesText, setAllergiesText] = useState('');
  const [conditionsText, setConditionsText] = useState('');
  const [medicationsText, setMedicationsText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    db.getPassport(currentUser.id).then((p) => {
      setPassport(p);
      setAllergiesText(p.allergies.join(', '));
      setConditionsText(p.conditions.join(', '));
      setMedicationsText(p.medications.join(', '));
    });
  }, [currentUser.id]);

  if (!passport) return <SkeletonCard />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const splitCsv = (val: string) =>
        val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

      const updated: HealthPassport = {
        ...passport,
        allergies: splitCsv(allergiesText),
        conditions: splitCsv(conditionsText),
        medications: splitCsv(medicationsText),
      };
      await db.savePassport(updated);
      setPassport(updated);
      addToast('Health Passport saved and Emergency QR updated.', 'success');
    } finally {
      setSaving(false);
    }
  };

  const addContact = () => {
    setPassport({
      ...passport,
      emergencyContacts: [
        ...passport.emergencyContacts,
        { name: '', phone: '', relation: 'Family' },
      ],
    });
  };

  const removeContact = (idx: number) => {
    setPassport({
      ...passport,
      emergencyContacts: passport.emergencyContacts.filter((_, i) => i !== idx),
    });
  };

  const qrSummary = [
    `CARECONNECT EMERGENCY PASSPORT`,
    `Name: ${currentUser.name} (${currentUser.area}, Pune)`,
    `Blood Group: ${passport.bloodGroup}`,
    `Allergies: ${allergiesText || 'None listed'}`,
    `Conditions: ${conditionsText || 'None listed'}`,
    `Medications: ${medicationsText || 'None listed'}`,
    `Emergency Contact: ${
      passport.emergencyContacts[0]
        ? `${passport.emergencyContacts[0].name} (${passport.emergencyContacts[0].relation}) ${passport.emergencyContacts[0].phone}`
        : 'None'
    }`,
  ].join('\n');

  return (
    <div className="space-y-8">
      <PageHeader
        title="Emergency Health Passport"
        subtitle={`Editable medical summary and scannable Emergency QR for ${currentUser.name}.`}
      />

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 space-y-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="hp-blood"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Blood Group
              </label>
              <select
                id="hp-blood"
                value={passport.bloodGroup}
                onChange={(e) =>
                  setPassport({ ...passport, bloodGroup: e.target.value as BloodGroup })
                }
                className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm font-semibold text-slate-900 dark:text-white"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={Boolean(passport.shareOnSos)}
                  onChange={(e) =>
                    setPassport({ ...passport, shareOnSos: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                Share passport automatically when I use SOS
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="hp-allergies"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Allergies (comma-separated)
            </label>
            <input
              id="hp-allergies"
              type="text"
              value={allergiesText}
              onChange={(e) => setAllergiesText(e.target.value)}
              placeholder="e.g. Penicillin, Peanuts"
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="hp-conditions"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Chronic Conditions (comma-separated)
            </label>
            <input
              id="hp-conditions"
              type="text"
              value={conditionsText}
              onChange={(e) => setConditionsText(e.target.value)}
              placeholder="e.g. Mild Asthma, Hypertension"
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="hp-meds"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Current Medications (comma-separated)
            </label>
            <input
              id="hp-meds"
              type="text"
              value={medicationsText}
              onChange={(e) => setMedicationsText(e.target.value)}
              placeholder="e.g. Salbutamol inhaler"
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Emergency Contacts
              </span>
              <button
                type="button"
                onClick={addContact}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-semibold text-teal-700 dark:text-teal-400"
              >
                <Plus className="h-3.5 w-3.5" /> Add Contact
              </button>
            </div>

            {passport.emergencyContacts.map((c, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
                <input
                  type="text"
                  value={c.name}
                  placeholder="Contact name"
                  aria-label="Emergency contact name"
                  onChange={(e) => {
                    const next = [...passport.emergencyContacts];
                    next[idx] = { ...c, name: e.target.value };
                    setPassport({ ...passport, emergencyContacts: next });
                  }}
                  className="sm:col-span-4 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="tel"
                  value={c.phone}
                  placeholder="Phone"
                  aria-label="Emergency contact phone"
                  onChange={(e) => {
                    const next = [...passport.emergencyContacts];
                    next[idx] = { ...c, phone: e.target.value };
                    setPassport({ ...passport, emergencyContacts: next });
                  }}
                  className="sm:col-span-4 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs tabular-nums text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={c.relation}
                  placeholder="Relation"
                  aria-label="Emergency contact relation"
                  onChange={(e) => {
                    const next = [...passport.emergencyContacts];
                    next[idx] = { ...c, relation: e.target.value };
                    setPassport({ ...passport, emergencyContacts: next });
                  }}
                  className="sm:col-span-3 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  aria-label="Remove contact"
                  onClick={() => removeContact(idx)}
                  className="sm:col-span-1 flex h-10 items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Health Passport'}
          </button>
        </form>

        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col items-center text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
            <ShieldCheck className="h-4 w-4" />
            Emergency Responder QR
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <QRCodeSVG value={qrSummary} size={184} />
          </div>
          <div className="space-y-1">
            <p className="font-display text-base font-bold text-slate-900 dark:text-white">
              {currentUser.name} · {passport.bloodGroup}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              First responders can scan this QR code offline to read allergies, medications, and
              emergency contact details.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
