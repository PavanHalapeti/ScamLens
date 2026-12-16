import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Mail,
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

  const metricCards = [
    {
      label: 'Emails Checked',
      value: total,
      icon: Mail,
      valueClass: 'text-slate-900 dark:text-[#FAFAFA]',
      iconBoxClass: 'bg-violet-50 text-violet-600 dark:bg-[#8B5CF6]/15 dark:text-[#8B5CF6] dark:border dark:border-[#8B5CF6]/30',
    },
    {
      label: 'Safe',
      value: safe,
      icon: ShieldCheck,
      valueClass: 'text-emerald-700 dark:text-[#4ADE80]',
      iconBoxClass: 'bg-emerald-50 text-emerald-600 dark:bg-[#4ADE80]/12 dark:text-[#4ADE80] dark:border dark:border-[#4ADE80]/30',
    },
    {
      label: 'Suspicious',
      value: suspicious + caution,
      icon: AlertTriangle,
      valueClass: 'text-amber-700 dark:text-[#FBBF24]',
      iconBoxClass: 'bg-amber-50 text-amber-600 dark:bg-[#FBBF24]/12 dark:text-[#FBBF24] dark:border dark:border-[#FBBF24]/30',
    },
    {
      label: 'High Risk',
      value: highRisk,
      icon: ShieldAlert,
      valueClass: 'text-red-700 dark:text-[#F87171]',
      iconBoxClass: 'bg-red-50 text-red-600 dark:bg-[#F87171]/12 dark:text-[#F87171] dark:border dark:border-[#F87171]/30',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#FAFAFA]">
            Email Safety Overview
          </h1>
          {gmailConnected && (
            <p className="mt-1 text-sm text-slate-600 dark:text-[#A1A1AA]">
              {monitorStatus?.gmail_email || 'Gmail'} · Auto-check {monitoringActive ? 'on' : 'paused'}
            </p>
          )}
        </div>

        {total > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('email-scanner', { tab: 'raw' })}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#18181B] px-4 py-2 text-sm font-medium text-slate-700 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:border-[#8B5CF6]/50 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
              Paste an Email
            </button>
            <button
              type="button"
              onClick={() => onNavigate('connect-mailbox')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-4 py-2 text-sm font-medium text-[#FAFAFA] hover:bg-[#7C3AED] transition-colors whitespace-nowrap shrink-0"
            >
              <MailPlus className="h-4 w-4" aria-hidden="true" />
              {gmailConnected ? 'Manage Gmail' : 'Connect Gmail'}
            </button>
          </div>
        )}
      </div>

      {/* 4 Summary Cards */}
      <section aria-label="Checked email summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="scam-surface rounded-xl p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500 dark:text-[#A1A1AA]">{card.label}</p>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.iconBoxClass}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className={`mt-3 font-mono text-3xl font-bold tabular-nums tracking-tight ${card.valueClass}`}>
                {card.value}
              </p>
            </div>
          );
        })}
      </section>

      {total === 0 ? (
        <section className="scam-surface rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-8 lg:p-10 flex flex-col justify-center">
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-[#FAFAFA] text-balance">
              Protect Your Inbox from Scams
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-[#A1A1AA]">
              Connect Gmail or paste any suspicious email to see clear warnings before you click.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('connect-mailbox')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-[#FAFAFA] hover:bg-[#7C3AED] transition-all whitespace-nowrap"
              >
                <MailPlus className="h-4 w-4" aria-hidden="true" />
                Connect Gmail
              </button>
              <button
                type="button"
                onClick={() => onNavigate('email-scanner', { tab: 'raw' })}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#09090B] px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:border-[#8B5CF6]/50 transition-colors whitespace-nowrap"
              >
                Paste an Email to Check
              </button>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-200/80 dark:border-[#27272A] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-[#A1A1AA]">
              <span className="dark:text-[#14B8A6]">Read-only Gmail</span>
              <span aria-hidden="true">·</span>
              <span>Nothing saved</span>
              <span aria-hidden="true">·</span>
              <span>Links never opened</span>
            </div>
          </div>

          {/* Clean Bespoke Vector Security Graphic */}
          <div
            aria-hidden="true"
            className="lg:col-span-5 relative flex items-center justify-center p-8 lg:p-10 bg-slate-50/90 dark:bg-[#09090B] border-t lg:border-t-0 lg:border-l border-slate-200/80 dark:border-[#27272A] overflow-hidden"
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(139,92,246,0.12),_rgba(20,184,166,0.06)_45%,_transparent_68%)] dark:bg-[radial-gradient(circle_at_center,_rgba(139,92,246,0.18),_rgba(20,184,166,0.10)_45%,_transparent_68%)]" />
            <div className="relative flex items-center justify-center">
              <svg
                viewBox="0 0 240 240"
                className="h-52 w-52 text-[#8B5CF6]"
                fill="none"
              >
                <circle cx="120" cy="120" r="108" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
                <circle
                  cx="120"
                  cy="120"
                  r="82"
                  stroke="#14B8A6"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <circle cx="120" cy="120" r="56" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.5" />
                <path
                  d="M120 12 A108 108 0 0 1 228 120"
                  stroke="#14B8A6"
                  strokeOpacity="0.7"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="228" cy="120" r="3" fill="#14B8A6" fillOpacity="0.9" />
              </svg>
              <img
                src="/scamlens-icon.png"
                alt=""
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-20 w-20 rounded-2xl object-cover ring-1 ring-slate-200 dark:ring-[#27272A]"
              />
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Recent Checked Emails Table */}
          <section className="scam-surface rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/80 dark:border-[#27272A]">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
                Recent Checked Emails
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('email-scanner', { tab: 'session' })}
                className="text-xs font-medium text-[#8B5CF6] hover:underline whitespace-nowrap"
              >
                See All ({reports.length})
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200/80 dark:border-[#27272A] text-xs font-semibold text-slate-500 dark:text-[#A1A1AA]">
                  <tr>
                    <th className="px-5 py-3">From</th>
                    <th className="px-5 py-3">Subject</th>
                    <th className="px-5 py-3 text-right">Risk Score</th>
                    <th className="px-5 py-3">Result</th>
                    <th className="px-5 py-3">Main Clue</th>
                    <th className="px-5 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-[#27272A]">
                  {reports.slice(0, 8).map((r) => {
                    const meta = getRiskMeta(r.risk_score);
                    return (
                      <tr key={r.report_id} className="hover:bg-slate-50/90 dark:hover:bg-[#09090B]/60 transition-colors">
                        <td className="px-5 py-3 font-mono text-xs text-slate-700 dark:text-[#A1A1AA] max-w-[200px] truncate">
                          {r.email_overview.sender}
                        </td>
                        <td className="px-5 py-3 text-slate-900 dark:text-[#FAFAFA] max-w-[260px] truncate">
                          {r.email_overview.subject}
                        </td>
                        <td className={`px-5 py-3 text-right font-mono font-semibold tabular-nums ${meta.textClass}`}>
                          {r.risk_score}/100
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
                            {r.risk_score >= 40 ? (
                              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {r.classification}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600 dark:text-[#A1A1AA] max-w-[260px] truncate">
                          {r.main_detection_reason}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectReport(r)}
                            className="text-xs font-semibold text-[#8B5CF6] hover:underline"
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
              <div className="px-5 py-3 border-t border-slate-200/80 dark:border-[#27272A] text-xs text-slate-500 dark:text-[#A1A1AA]">
                Last checked: {formatTimestamp(monitorStatus.last_sync_at)}
              </div>
            )}
          </section>

          {/* 2 Visual Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-5 scam-surface rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
                Safety Breakdown
              </h2>
              <div className="mt-4">
                <DoughnutChart
                  theme={theme}
                  ariaLabel="Safety breakdown chart"
                  labels={['Safe (Low Risk)', 'Caution', 'Suspicious', 'High Risk']}
                  values={[safe, caution, suspicious, highRisk]}
                  colors={['#4ADE80', '#FBBF24', '#F59E0B', '#F87171']}
                />
              </div>
            </section>

            <section className="lg:col-span-7 scam-surface rounded-xl p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
                  Recent Email Risk Scores
                </h2>
                {campaigns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate('email-scanner', { tab: 'campaigns' })}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#14B8A6] hover:underline whitespace-nowrap"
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
