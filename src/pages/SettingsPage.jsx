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
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#FAFAFA]">
        Settings &amp; Privacy
      </h1>

      {/* Gmail Account */}
      <section className="scam-surface rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">Gmail Account</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#A1A1AA]">
              {gmailConnected ? `${gmailEmail} (read-only)` : 'Not connected'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('connect-mailbox')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#27272A] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-[#FAFAFA] bg-white dark:bg-[#09090B] hover:bg-slate-50 dark:hover:border-[#10B981]/50 transition-colors"
            >
              <MailPlus className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
              {gmailConnected ? 'Manage Gmail' : 'Connect Gmail'}
            </button>
            {gmailConnected && (
              <button
                type="button"
                onClick={onRequestDisconnect}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 dark:border-[#F87171]/30 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-[#F87171] hover:bg-red-50 dark:bg-[#F87171]/10 dark:hover:bg-[#F87171]/20 transition-colors"
              >
                <Unplug className="h-3.5 w-3.5" aria-hidden="true" />
                Disconnect
              </button>
            )}
          </div>
        </div>
      </section>

      {/* How Scanning Works */}
      <section className="scam-surface rounded-xl divide-y divide-slate-200 dark:divide-[#27272A]">
        <div className="px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">Email Checking</h2>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <label htmlFor="settings-folders" className="text-sm font-medium text-slate-900 dark:text-[#FAFAFA]">
            Folders to Check
          </label>
          <select
            id="settings-folders"
            value={folders}
            onChange={(e) => onChangeFolders(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#09090B] px-3 py-2 text-xs text-slate-900 dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
          >
            <option value="inbox">Inbox Only</option>
            <option value="spam">Spam Only</option>
            <option value="all">Inbox and Spam</option>
          </select>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-900 dark:text-[#FAFAFA]">Check New Emails</p>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#09090B] p-1 border border-slate-200/70 dark:border-[#27272A]">
            <button
              type="button"
              onClick={() => onChangeAutoScan(true)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                autoScan
                  ? 'bg-white dark:bg-[#10B981] text-slate-900 dark:text-[#09090B] font-semibold shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-[#A1A1AA]'
              }`}
            >
              Automatic
            </button>
            <button
              type="button"
              onClick={() => onChangeAutoScan(false)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                !autoScan
                  ? 'bg-white dark:bg-[#10B981] text-slate-900 dark:text-[#09090B] font-semibold shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-[#A1A1AA]'
              }`}
            >
              Manual Only
            </button>
          </div>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-900 dark:text-[#FAFAFA]">Warning Strictness</p>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#09090B] p-1 border border-slate-200/70 dark:border-[#27272A]">
            {[
              ['low', 'Relaxed'],
              ['balanced', 'Balanced'],
              ['high', 'Strict'],
            ].map(([lvl, label]) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onChangeSensitivity(lvl)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  sensitivity === lvl
                    ? 'bg-white dark:bg-[#10B981] text-slate-900 dark:text-[#09090B] font-semibold shadow-xs dark:shadow-none'
                    : 'text-slate-600 dark:text-[#A1A1AA]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-[#FAFAFA]">Check Links Against Scam Lists</p>
            <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">Never shares email text.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={threatIntelIndicatorLookup}
            aria-label="Toggle checking links against scam lists"
            onClick={() => onChangeThreatIntelLookup(!threatIntelIndicatorLookup)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              threatIntelIndicatorLookup ? 'bg-[#10B981]' : 'bg-slate-300 dark:bg-[#27272A]'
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
      <section className="scam-surface rounded-xl divide-y divide-slate-200 dark:divide-[#27272A]">
        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-900 dark:text-[#FAFAFA]">Theme</p>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#09090B] p-1 border border-slate-200/70 dark:border-[#27272A]">
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                theme === 'dark'
                  ? 'bg-white dark:bg-[#10B981] text-slate-900 dark:text-[#09090B] font-semibold shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-[#A1A1AA]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              Dark
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                theme === 'light'
                  ? 'bg-white dark:bg-[#10B981] text-slate-900 dark:text-[#09090B] font-semibold shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-[#A1A1AA]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              Light
            </button>
          </div>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-900 dark:text-[#FAFAFA]">Scan Notifications</p>
          <button
            type="button"
            role="switch"
            aria-checked={notificationsEnabled}
            aria-label="Toggle scan notifications"
            onClick={() => onChangeNotifications(!notificationsEnabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              notificationsEnabled ? 'bg-[#10B981]' : 'bg-slate-300 dark:bg-[#27272A]'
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
          <label htmlFor="settings-ttl" className="text-sm font-medium text-slate-900 dark:text-[#FAFAFA]">
            Auto-Clear Results After
          </label>
          <select
            id="settings-ttl"
            value={ttlMinutes}
            onChange={(e) => onChangeTtl(Number(e.target.value))}
            className="rounded-lg border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#09090B] px-3 py-2 text-xs text-slate-900 dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
          >
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={60}>1 hour</option>
          </select>
        </div>
      </section>

      {/* Privacy & Clear Data */}
      <section className="scam-surface rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-[#27272A]">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
                Your Privacy &amp; Temporary Data
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">
                {analytics?.total_scanned ?? 0} checked
                {analytics?.expires_at ? ` · Clears by ${formatTimestamp(analytics.expires_at)}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRequestClearSession}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 dark:border-[#F87171]/30 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-[#F87171] hover:bg-red-50 dark:bg-[#F87171]/10 dark:hover:bg-[#F87171]/20 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear All Results
          </button>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-[#27272A]">
          {privacyPromises.map((item) => (
            <div key={item.label} className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-12 sm:items-center">
              <div className="sm:col-span-4 flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-[#FAFAFA]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#14B8A6]" aria-hidden="true" />
                {item.label}
              </div>
              <div className="sm:col-span-8 text-xs text-slate-600 dark:text-[#A1A1AA]">
                {item.detail}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
