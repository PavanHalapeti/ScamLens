import React from 'react';
import {
  ArrowRight,
  MailPlus,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { DoughnutChart, LineChart } from '../components/Charts.jsx';
import { formatTimestamp, getRiskMeta } from '../utils/securityHelpers.js';

export function OverviewPage({ analytics, monitorStatus, theme, onNavigate, onSelectReport }) {
  const total = analytics?.total_scanned ?? 0;
  const safe = analytics?.safe_emails ?? 0;
  const caution = analytics?.caution_emails ?? 0;
  const suspicious = analytics?.suspicious_emails ?? 0;
  const highRisk = analytics?.high_risk_emails ?? 0;
  const campaigns = analytics?.campaigns ?? [];
  const reports = analytics?.reports ?? [];
  const gmailConnected = Boolean(monitorStatus?.gmail_connected);
  const monitoringActive = Boolean(monitorStatus?.monitoring_active);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Email Safety Overview
          </h1>
          {gmailConnected && (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {monitorStatus?.gmail_email || 'Gmail'} · Auto-check {monitoringActive ? 'on' : 'paused'}
            </p>
          )}
        </div>

        {total > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('email-scanner', { tab: 'raw' })}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Paste an Email
            </button>
            <button
              type="button"
              onClick={() => onNavigate('connect-mailbox')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <MailPlus className="h-4 w-4" aria-hidden="true" />
              {gmailConnected ? 'Manage Gmail' : 'Connect Gmail'}
            </button>
          </div>
        )}
      </div>

      {/* 4 Summary Cards */}
      <section aria-label="Checked email summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Emails Checked</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">{total}</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Safe</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{safe}</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Suspicious</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-orange-700 dark:text-orange-400">
            {suspicious + caution}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">High Risk</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">{highRisk}</p>
        </div>
      </section>

      {total === 0 ? (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 md:p-10">
          <div className="mx-auto max-w-lg text-center">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              No Emails Checked Yet
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Connect Gmail or paste an email to check for scams.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('connect-mailbox')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <MailPlus className="h-4 w-4" aria-hidden="true" />
                Connect Gmail
              </button>
              <button
                type="button"
                onClick={() => onNavigate('email-scanner', { tab: 'raw' })}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Paste an Email to Check
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Recent Checked Emails Table */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Checked Emails
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('email-scanner', { tab: 'session' })}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                See All ({reports.length})
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">From</th>
                    <th className="px-5 py-3">Subject</th>
                    <th className="px-5 py-3 text-right">Risk Score</th>
                    <th className="px-5 py-3">Result</th>
                    <th className="px-5 py-3">Main Clue</th>
                    <th className="px-5 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {reports.slice(0, 8).map((r) => {
                    const meta = getRiskMeta(r.risk_score);
                    return (
                      <tr key={r.report_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3 font-mono text-xs text-slate-700 dark:text-slate-300 max-w-[200px] truncate">
                          {r.email_overview.sender}
                        </td>
                        <td className="px-5 py-3 text-slate-900 dark:text-slate-100 max-w-[260px] truncate">
                          {r.email_overview.subject}
                        </td>
                        <td className={`px-5 py-3 text-right font-mono font-semibold tabular-nums ${meta.textClass}`}>
                          {r.risk_score}/100
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.textClass}`}>
                            {r.risk_score >= 40 ? (
                              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {r.classification}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400 max-w-[260px] truncate">
                          {r.main_detection_reason}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectReport(r)}
                            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            View Report
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {monitorStatus?.last_sync_at && (
              <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                Last checked: {formatTimestamp(monitorStatus.last_sync_at)}
              </div>
            )}
          </section>

          {/* 2 Visual Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Safety Breakdown
              </h2>
              <div className="mt-4">
                <DoughnutChart
                  theme={theme}
                  ariaLabel="Safety breakdown chart"
                  labels={['Safe (Low Risk)', 'Caution', 'Suspicious', 'High Risk']}
                  values={[safe, caution, suspicious, highRisk]}
                  colors={['#16a34a', '#d97706', '#ea580c', '#dc2626']}
                />
              </div>
            </section>

            <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Recent Email Risk Scores
                </h2>
                {campaigns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate('email-scanner', { tab: 'campaigns' })}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    {campaigns.length} Scam Group(s)
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="mt-4">
                <LineChart
                  theme={theme}
                  ariaLabel="Recent email risk scores chart"
                  labels={(analytics?.timeline || []).map((t) => t.label)}
                  values={(analytics?.timeline || []).map((t) => t.score)}
                  datasetLabel="Risk Score"
                />
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
