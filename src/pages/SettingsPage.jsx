import React from 'react';
import { CheckCircle2, Lock, MailPlus, Moon, Sun, Trash2, Unplug } from 'lucide-react';
import { formatTimestamp } from '../utils/securityHelpers.js';

export function SettingsPage({
  gmailConnected,
  gmailEmail,
  analytics,
  theme,
  folders,
  autoScan,
  notificationsEnabled,
  sensitivity,
  ttlMinutes,
  threatIntelIndicatorLookup,
  onChangeTheme,
  onChangeFolders,
  onChangeAutoScan,
  onChangeNotifications,
  onChangeSensitivity,
  onChangeTtl,
  onChangeThreatIntelLookup,
  onRequestDisconnect,
  onRequestClearSession,
  onNavigate,
}) {
  const privacyPromises = [
    { label: 'Read-Only Gmail', detail: 'Only reads emails; never edits, moves, or deletes.' },
    { label: 'No Database', detail: 'Nothing is stored on disk or servers.' },
    { label: 'No Outside AI', detail: 'Emails are never sent to AI chatbots.' },
    { label: 'Auto-Clear', detail: `Clears after ${ttlMinutes} min idle or when you click Disconnect.` },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
        Settings &amp; Privacy
      </h1>

      {/* Gmail Account */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Gmail Account</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {gmailConnected ? `${gmailEmail} (read-only)` : 'Not connected'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('connect-mailbox')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <MailPlus className="h-3.5 w-3.5" aria-hidden="true" />
              {gmailConnected ? 'Manage Gmail' : 'Connect Gmail'}
            </button>
            {gmailConnected && (
              <button
                type="button"
                onClick={onRequestDisconnect}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/60 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              >
                <Unplug className="h-3.5 w-3.5" aria-hidden="true" />
                Disconnect
              </button>
            )}
          </div>
        </div>
      </section>

      {/* How Scanning Works */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-200 dark:divide-slate-800">
        <div className="px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Email Checking</h2>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <label htmlFor="settings-folders" className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Folders to Check
          </label>
          <select
            id="settings-folders"
            value={folders}
            onChange={(e) => onChangeFolders(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="inbox">Inbox Only</option>
            <option value="spam">Spam Only</option>
            <option value="all">Inbox and Spam</option>
          </select>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Check New Emails</p>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#0B0F17] p-1">
            <button
              type="button"
              onClick={() => onChangeAutoScan(true)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                autoScan
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Automatic
            </button>
            <button
              type="button"
              onClick={() => onChangeAutoScan(false)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                !autoScan
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Manual Only
            </button>
          </div>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Warning Strictness</p>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#0B0F17] p-1">
            {[
              ['low', 'Relaxed'],
              ['balanced', 'Balanced'],
              ['high', 'Strict'],
            ].map(([lvl, label]) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onChangeSensitivity(lvl)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  sensitivity === lvl
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Check Links Against Scam Lists</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Never shares email text.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={threatIntelIndicatorLookup}
            aria-label="Toggle checking links against scam lists"
            onClick={() => onChangeThreatIntelLookup(!threatIntelIndicatorLookup)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              threatIntelIndicatorLookup ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                threatIntelIndicatorLookup ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Appearance & Notifications */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Theme</p>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#0B0F17] p-1">
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                theme === 'dark'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              Dark
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                theme === 'light'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              Light
            </button>
          </div>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Scan Notifications</p>
          <button
            type="button"
            role="switch"
            aria-checked={notificationsEnabled}
            aria-label="Toggle scan notifications"
            onClick={() => onChangeNotifications(!notificationsEnabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              notificationsEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <label htmlFor="settings-ttl" className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Auto-Clear Results After
          </label>
          <select
            id="settings-ttl"
            value={ttlMinutes}
            onChange={(e) => onChangeTtl(Number(e.target.value))}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={60}>1 hour</option>
          </select>
        </div>
      </section>

      {/* Privacy & Clear Data */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Your Privacy &amp; Temporary Data
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {analytics?.total_scanned ?? 0} checked
                {analytics?.expires_at ? ` · Clears by ${formatTimestamp(analytics.expires_at)}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRequestClearSession}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/60 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear All Results
          </button>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {privacyPromises.map((item) => (
            <div key={item.label} className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-12 sm:items-center">
              <div className="sm:col-span-4 flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                {item.label}
              </div>
              <div className="sm:col-span-8 text-xs text-slate-600 dark:text-slate-400">
                {item.detail}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
