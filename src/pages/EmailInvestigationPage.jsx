import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileDown,
  FileSearch,
  Link2,
  Paperclip,
  QrCode,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  formatBytes,
  formatTimestamp,
  getRiskMeta,
  getSimpleAuthLabel,
  getSimpleCategoryLabel,
} from '../utils/securityHelpers.js';
import { exportForensicReportPdf } from '../utils/pdfReportExporter.js';

export function EmailInvestigationPage({
  report,
  allReports,
  interfaceMode,
  onChangeInterfaceMode,
  onSelectReport,
  onNavigate,
}) {
  const [exported, setExported] = useState(false);
  const showTechnical = interfaceMode === 'technical';

  if (!report) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#FAFAFA]">
          Email Report
        </h1>

        <section className="scam-surface rounded-xl p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-[#09090B] dark:border dark:border-[#27272A] text-slate-500 dark:text-[#14B8A6]">
            <FileSearch className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-[#FAFAFA]">
            No Email Selected Yet
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#A1A1AA]">
            Scan an email first, then click View Report.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('email-scanner', { tab: 'raw' })}
              className="rounded-lg bg-[#10B981] px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#34D399] transition-colors"
            >
              Paste an Email
            </button>
            <button
              type="button"
              onClick={() => onNavigate('connect-mailbox')}
              className="rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#09090B] px-4 py-2 text-sm font-medium text-slate-700 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:border-[#10B981]/50 transition-colors"
            >
              Connect Gmail
            </button>
          </div>
        </section>
      </div>
    );
  }

  const meta = getRiskMeta(report.risk_score);

  const handleExportPdf = () => {
    try {
      exportForensicReportPdf(report, interfaceMode);
      setExported(true);
      setTimeout(() => setExported(false), 2500);
    } catch {
      // PDF generation failed
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-[#A1A1AA]">
            <span className="dark:text-[#14B8A6]">{report.source === 'live_gmail' ? 'From Gmail' : 'Pasted Email'}</span>
            <span aria-hidden="true">·</span>
            <span>{formatTimestamp(report.email_overview.received_at || report.analyzed_at)}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-[#FAFAFA]">
            {report.email_overview.subject}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {allReports.length > 1 && (
            <select
              aria-label="Switch selected email report"
              value={report.report_id}
              onChange={(e) => {
                const target = allReports.find((r) => r.report_id === e.target.value);
                if (target) onSelectReport(target);
              }}
              className="max-w-[240px] rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#09090B] px-3 py-2 text-xs text-slate-900 dark:text-[#FAFAFA]"
            >
              {allReports.map((r) => (
                <option key={r.report_id} value={r.report_id}>
                  [{r.risk_score}] {r.email_overview.subject.slice(0, 38)}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleExportPdf}
            aria-label="Export Forensic Report as PDF"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#18181B] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:border-[#10B981]/50 transition-colors whitespace-nowrap shrink-0"
          >
            {exported ? <Check className="h-3.5 w-3.5 text-[#4ADE80]" /> : <FileDown className="h-3.5 w-3.5 text-[#14B8A6]" />}
            {exported ? 'PDF Exported' : 'Export Forensic Report'}
          </button>
        </div>
      </div>

      {/* Safety Score + Email Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <section className="lg:col-span-5 scam-surface rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-[#A1A1AA]">Risk Score</p>
              <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-bold ${meta.badgeClass}`}>
                {report.risk_score >= 40 ? (
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                )}
                {report.classification}
              </span>
            </div>

            {/* Crisp Radial Risk Gauge */}
            <div className="mt-5 flex items-center gap-5">
              <div className="relative h-28 w-28 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-slate-200/80 dark:text-[#27272A]"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 42}
                    strokeDashoffset={2 * Math.PI * 42 * (1 - Math.max(2, report.risk_score) / 100)}
                    className={meta.textClass}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`font-mono text-3xl font-bold tabular-nums leading-none ${meta.textClass}`}>
                    {report.risk_score}
                  </span>
                  <span className="mt-1 font-mono text-[11px] text-slate-400 dark:text-[#A1A1AA]">/ 100</span>
                </div>
              </div>

              <div className="min-w-0 space-y-2">
                <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">0 = Safe · 100 = High Risk</p>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-[#FAFAFA]">
                  {report.beginner_summary}
                </p>
              </div>
            </div>
          </div>

          <dl className="mt-6 pt-4 border-t border-slate-200/80 dark:border-[#27272A] grid grid-cols-2 gap-4 text-xs">
            <div>
              <dt className="text-slate-500 dark:text-[#A1A1AA]">Checks Completed</dt>
              <dd className="mt-1 font-mono font-semibold tabular-nums text-slate-900 dark:text-[#FAFAFA]">
                {report.coverage_summary.completed} of {report.coverage_summary.total_modules} checks
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-[#A1A1AA]">Clue Strength</dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-[#FAFAFA]">
                {report.evidence.length === 0 ? 'No issues found' : `${report.evidence.length} clue(s) spotted`}
              </dd>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-7 scam-surface rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">Email Details</h2>
            <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-[#A1A1AA]">From</dt>
                <dd className="mt-0.5 font-mono text-slate-900 dark:text-[#FAFAFA] break-all">
                  {report.email_overview.sender_display_name
                    ? `${report.email_overview.sender_display_name} <${report.email_overview.sender}>`
                    : report.email_overview.sender}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-[#A1A1AA]">Replies Go To</dt>
                <dd className="mt-0.5 font-mono text-slate-900 dark:text-[#FAFAFA] break-all">
                  {report.email_overview.reply_to || 'Same as sender'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-[#A1A1AA]">To</dt>
                <dd className="mt-0.5 font-mono text-slate-900 dark:text-[#FAFAFA] break-all">
                  {report.email_overview.recipient || 'Not listed'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-[#A1A1AA]">Received</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-[#FAFAFA]">
                  {formatTimestamp(report.email_overview.received_at)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-[#27272A]">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
              Why This Score Was Given
            </h2>

            <div className="mt-3 space-y-2.5">
              {report.score_breakdown.map((cat) => {
                const pct = Math.round((cat.score / Math.max(1, cat.max_score)) * 100);
                return (
                  <div key={cat.category_key}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-[#A1A1AA]">
                        {getSimpleCategoryLabel(cat.category_key, cat.category_label)}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-[#FAFAFA]">
                        {cat.score} / {cat.max_score}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#09090B]">
                      <div
                        className={`h-full ${
                          pct >= 70
                            ? 'bg-[#F87171]'
                            : pct >= 35
                            ? 'bg-[#FBBF24]'
                            : 'bg-[#8B5CF6]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Clues Found + What You Should Do */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 scam-surface rounded-xl p-6">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
            Warning Signs Found ({report.evidence.length})
          </h2>
          {report.evidence.length === 0 ? (
            <p className="mt-3 text-sm text-emerald-700 dark:text-[#4ADE80]">
              No suspicious patterns or fake links were spotted in this email.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-200 dark:divide-[#27272A]">
              {report.evidence.map((ev) => (
                <div key={ev.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">{ev.title}</p>
                    <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                      <span className="capitalize text-slate-500 dark:text-[#A1A1AA]">{ev.severity}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-[#27272A]">·</span>
                      <span className={ev.points > 0 ? 'font-semibold text-red-700 dark:text-[#F87171]' : 'text-slate-500 dark:text-[#A1A1AA]'}>
                        +{ev.points} pts
                      </span>
                    </div>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-[#A1A1AA]">
                    {showTechnical ? ev.technical_detail : ev.beginner_explanation}
                  </p>
                  {showTechnical && (
                    <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-[#14B8A6]">
                      Rule: {ev.module} · Key: {ev.dedup_key}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 scam-surface rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">What You Should Do</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-700 dark:text-[#FAFAFA]">
              {report.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#14B8A6]" aria-hidden="true" />
                  <span className="leading-relaxed">{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-[#27272A]">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
              Sender Verification Checks
            </h2>
            <div className="mt-3 divide-y divide-slate-200 dark:divide-[#27272A]">
              {report.auth_checks.map((chk) => {
                const statusColor =
                  chk.status === 'pass'
                    ? 'text-emerald-700 dark:text-[#4ADE80]'
                    : chk.status === 'fail' || chk.status === 'softfail'
                    ? 'text-red-700 dark:text-[#F87171]'
                    : 'text-slate-500 dark:text-[#A1A1AA]';
                const statusText =
                  chk.status === 'pass'
                    ? 'Passed'
                    : chk.status === 'fail' || chk.status === 'softfail'
                    ? 'Failed'
                    : 'Not available';
                return (
                  <div key={chk.mechanism} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-slate-900 dark:text-[#FAFAFA]">
                        {getSimpleAuthLabel(chk.mechanism)}
                      </span>
                      <span className={`font-semibold whitespace-nowrap ${statusColor}`}>
                        {statusText}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-[#A1A1AA]">
                      {showTechnical ? chk.detail : chk.beginner_note}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Links Inside This Email */}
      <section className="scam-surface rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-200 dark:border-[#27272A]">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
              Links Inside This Email ({report.urls.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-[#A1A1AA]">Disabled for safety</span>
        </div>

        {report.urls.length === 0 ? (
          <p className="p-5 text-xs text-slate-500 dark:text-[#A1A1AA]">No links found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-[#27272A] font-semibold text-slate-500 dark:text-[#A1A1AA]">
                <tr>
                  <th className="px-5 py-3">Link Text</th>
                  <th className="px-5 py-3">Website Domain</th>
                  <th className="px-5 py-3">Disabled Web Address</th>
                  <th className="px-5 py-3">Safety Check</th>
                  <th className="px-5 py-3 text-right">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#27272A]">
                {report.urls.map((u, idx) => {
                  const uMeta = getRiskMeta(
                    u.risk_level === 'High' ? 80 : u.risk_level === 'Suspicious' ? 50 : u.risk_level === 'Caution' ? 25 : 0
                  );
                  return (
                    <tr key={`${u.raw_url}-${idx}`}>
                      <td className="px-5 py-3 text-slate-800 dark:text-[#FAFAFA] max-w-[180px] truncate">
                        {u.display_text}
                      </td>
                      <td className="px-5 py-3 font-mono font-semibold text-slate-900 dark:text-[#FAFAFA]">
                        {u.destination_domain}
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-600 dark:text-[#A1A1AA] max-w-[260px] break-all">
                        {u.defanged_url}
                      </td>
                      <td className="px-5 py-3 text-slate-600 dark:text-[#A1A1AA]">
                        <p className="font-medium text-slate-800 dark:text-[#FAFAFA]">{u.reputation_status}</p>
                        {u.findings.length > 0 && (
                          <p className="mt-1 text-red-700 dark:text-[#F87171]">{u.findings.join(' ')}</p>
                        )}
                      </td>
                      <td className={`px-5 py-3 text-right font-semibold whitespace-nowrap ${uMeta.textClass}`}>
                        {u.risk_level}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Attachments & QR Codes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="scam-surface rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#27272A]">
            <div className="flex items-center gap-2">
              <Paperclip className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
                Attached Files ({report.attachments.length})
              </h2>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-[#A1A1AA]">Never opened</span>
          </div>

          {report.attachments.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-[#A1A1AA]">No files attached.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-200 dark:divide-[#27272A]">
              {report.attachments.map((att, i) => (
                <div key={`${att.filename}-${i}`} className="py-3 first:pt-0 last:pb-0 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-slate-900 dark:text-[#FAFAFA]">{att.filename}</span>
                    <span className="font-semibold text-slate-600 dark:text-[#A1A1AA]">{att.risk_level}</span>
                  </div>
                  <p className="mt-1 font-mono text-slate-500 dark:text-[#A1A1AA]">
                    {formatBytes(att.size_bytes)} · {att.extension || att.mime_type}
                  </p>
                  {att.warnings.length > 0 && (
                    <p className="mt-1 text-red-700 dark:text-[#F87171]">{att.warnings.join(' ')}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="scam-surface rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#27272A]">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
                QR Code Warnings ({report.qr_findings.length})
              </h2>
            </div>
          </div>

          {report.qr_findings.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-[#A1A1AA]">No QR code warnings.</p>
          ) : (
            <div className="mt-3 space-y-3 text-xs">
              {report.qr_findings.map((q, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-[#FAFAFA]">{q.source_hint}</span>
                    <span className="font-semibold text-red-700 dark:text-[#F87171]">{q.risk_level}</span>
                  </div>
                  <p className="text-slate-600 dark:text-[#A1A1AA]">{q.explanation}</p>
                  {q.defanged_destination && (
                    <p className="font-mono text-slate-800 dark:text-[#FAFAFA] break-all">
                      Points to: {q.defanged_destination}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Optional Collapsible Technical Details */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => onChangeInterfaceMode?.(showTechnical ? 'beginner' : 'technical')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#18181B] px-4 py-2 text-xs font-medium text-slate-600 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:border-[#10B981]/50 transition-colors"
        >
          {showTechnical ? <ChevronUp className="h-3.5 w-3.5 text-[#14B8A6]" /> : <ChevronDown className="h-3.5 w-3.5 text-[#14B8A6]" />}
          {showTechnical ? 'Hide Technical Details' : 'Show Technical Details'}
        </button>

        {showTechnical && (
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7 scam-surface rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
                Email Routing Headers
              </h2>
              {Object.keys(report.selected_headers || {}).length === 0 ? (
                <p className="mt-3 text-xs text-slate-500 dark:text-[#A1A1AA]">
                  No raw email headers were included with this message.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <tbody className="divide-y divide-slate-200 dark:divide-[#27272A]">
                      {Object.entries(report.selected_headers).map(([k, v]) => (
                        <tr key={k}>
                          <td className="py-2 pr-4 font-semibold text-slate-600 dark:text-[#14B8A6] whitespace-nowrap align-top">
                            {k}
                          </td>
                          <td className="py-2 text-slate-900 dark:text-[#FAFAFA] break-all">{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="lg:col-span-5 scam-surface rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
                Checks Run ({report.module_statuses.length})
              </h2>
              <div className="mt-3 divide-y divide-slate-200 dark:divide-[#27272A] text-xs">
                {report.module_statuses.map((m) => (
                  <div key={m.module_name} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-mono text-slate-900 dark:text-[#FAFAFA]">{m.module_name}</p>
                      {m.error_message && (
                        <p className="text-red-600 dark:text-[#F87171] flex items-center gap-1 mt-0.5">
                          <AlertTriangle className="h-3 w-3" /> {m.error_message}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums text-slate-500 dark:text-[#A1A1AA]">
                      <span className="capitalize">{m.status}</span>
                      <span>·</span>
                      <span>{m.duration_ms}ms</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
