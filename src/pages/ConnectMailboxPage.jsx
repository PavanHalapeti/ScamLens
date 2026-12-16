import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Lock,
  Mail,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Unplug,
} from 'lucide-react';
import { GoogleSignInButton } from '../components/GoogleSignInButton.jsx';
import { formatTimestamp } from '../utils/securityHelpers.js';

export function ConnectMailboxPage({
  gmailConnected,
  gmailProfile,
  monitorStatus,
  isConnecting,
  isSyncing,
  fullScanProgress,
  scannedCount = 0,
  folders,
  sensitivity,
  autoScan,
  ttlMinutes,
  authError,
  onConnectGmail,
  onStartMonitoring,
  onStopMonitoring,
  onSyncNow,
  onScanAllEmails,
  onStopFullScan,
  onDisconnect,
  onChangeFolders,
  onChangeSensitivity,
  onChangeAutoScan,
  onChangeTtl,
  onNavigate,
}) {
  const monitoringActive = Boolean(monitorStatus?.monitoring_active);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Gmail Connection &amp; Scanning
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Read-only access. Emails are never edited or saved.
        </p>
      </div>

      {authError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-800 dark:text-red-300"
        >
          <p className="font-semibold">Could not connect Gmail</p>
          <p className="mt-1">{authError}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Left: Gmail Account & Actions */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div>
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Google Gmail Account
                </h2>
              </div>
              <span
                className={`text-xs font-semibold whitespace-nowrap ${
                  gmailConnected
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {gmailConnected ? 'Connected' : 'Not Connected'}
              </span>
            </div>

            {!gmailConnected ? (
              <div className="py-6 space-y-5">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Sign in with Google to scan your inbox or spam folder. Your login clears when you close this tab.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <GoogleSignInButton
                    onClick={onConnectGmail}
                    disabled={isConnecting}
                    label={isConnecting ? 'Connecting Gmail...' : 'Connect Gmail with Google'}
                  />
                  <button
                    type="button"
                    onClick={() => onNavigate('email-scanner', { tab: 'raw' })}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    Or paste an email
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Account</p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-slate-900 dark:text-slate-100">
                      {gmailProfile?.email_address || monitorStatus?.gmail_email}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Read-Only</span>
                </div>

                <dl className="grid grid-cols-3 gap-4 py-4 border-y border-slate-200 dark:border-slate-800">
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Emails in Gmail</dt>
                    <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {(gmailProfile?.messages_total ?? 0).toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Checked</dt>
                    <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {Math.max(monitorStatus?.total_processed ?? 0, scannedCount).toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Auto-Check</dt>
                    <dd
                      className={`mt-1 text-sm font-semibold ${
                        monitoringActive
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {monitoringActive ? 'On' : 'Paused'}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center gap-3">
                  {fullScanProgress ? (
                    <button
                      type="button"
                      onClick={onStopFullScan}
                      className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      Stop Scan ({fullScanProgress.scanned}/{fullScanProgress.total || '...'})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onScanAllEmails}
                      disabled={isSyncing}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      Scan All Emails
                      {gmailProfile?.messages_total ? ` (${gmailProfile.messages_total.toLocaleString()})` : ''}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onSyncNow}
                    disabled={isSyncing || Boolean(fullScanProgress)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                    {isSyncing ? 'Checking...' : 'Check New Emails'}
                  </button>

                  {!monitoringActive ? (
                    <button
                      type="button"
                      onClick={onStartMonitoring}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Resume Auto-Check
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onStopMonitoring}
                      className="inline-flex items-center gap-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-2 text-sm font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      Pause Auto-Check
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onDisconnect}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/60 px-4 py-2 text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Unplug className="h-4 w-4" aria-hidden="true" />
                    Disconnect
                  </button>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Last checked: <strong className="font-mono text-slate-700 dark:text-slate-300">{formatTimestamp(monitorStatus?.last_sync_at)}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('email-scanner', { tab: 'gmail' })}
                    className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Browse Emails
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Scan Options */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <h2 className="pb-3 border-b border-slate-200 dark:border-slate-800 text-base font-semibold text-slate-900 dark:text-slate-100">
            Scan Options
          </h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="connect-folders" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Folders
              </label>
              <select
                id="connect-folders"
                value={folders}
                onChange={(e) => onChangeFolders(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="inbox">Inbox Only</option>
                <option value="spam">Spam Folder Only</option>
                <option value="all">Inbox and Spam</option>
              </select>
            </div>

            <div>
              <label htmlFor="connect-sensitivity" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Warning Strictness
              </label>
              <div id="connect-sensitivity" className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-[#0B0F17] p-1">
                {[
                  ['low', 'Relaxed'],
                  ['balanced', 'Balanced'],
                  ['high', 'Strict'],
                ].map(([level, label]) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onChangeSensitivity(level)}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      sensitivity === level
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="connect-ttl" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Auto-Clear After
              </label>
              <select
                id="connect-ttl"
                value={ttlMinutes}
                onChange={(e) => onChangeTtl(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>1 hour</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Auto-Check New Mail</p>
              <button
                type="button"
                role="switch"
                aria-checked={autoScan}
                aria-label="Toggle automatic new email checks"
                onClick={() => onChangeAutoScan(!autoScan)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  autoScan ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    autoScan ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Compact Privacy Strip */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-5 py-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <Eye className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span><strong className="text-slate-900 dark:text-slate-100">Read-Only:</strong> Cannot edit or delete</span>
          </div>
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <Lock className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span><strong className="text-slate-900 dark:text-slate-100">No Storage:</strong> Clears when tab closes</span>
          </div>
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span><strong className="text-slate-900 dark:text-slate-100">Safe Checks:</strong> Links are never opened</span>
          </div>
        </div>
      </section>
    </div>
  );
}
