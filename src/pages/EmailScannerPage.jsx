import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Layers,
  Mail,
  MailPlus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { filterReports, formatTimestamp, getRiskMeta } from '../utils/securityHelpers.js';

const SAMPLE_PHISHING_EML = `From: PayPal Security <security@paypa1-account-verify.xyz>
Reply-To: collect-help@gmail.com
Subject: Urgent: Account Suspended Within 24 Hours
Authentication-Results: mx.google.com; spf=fail; dkim=fail; dmarc=fail

Your account has been suspended due to unusual login activity.
Click http://paypa1-account-verify.xyz/login immediately to verify your details.`;

export function EmailScannerPage({
  gmailConnected,
  reports,
  campaigns = [],
  gmailEmails,
  gmailNextPageToken,
  isLoadingGmail,
  scanningMessageId,
  batchProgress,
  fullScanProgress,
  folders,
  tabRequest,
  onLoadGmailEmails,
  onScanGmailEmail,
  onScanBatch,
  onScanAllEmails,
  onStopFullScan,
  onScanRawEmail,
  onSelectReport,
  onRequestClearSession,
  onNavigate,
}) {
  const [activeTab, setActiveTab] = useState('gmail');
  const [gmailQuery, setGmailQuery] = useState('');
  const [gmailFolder, setGmailFolder] = useState(folders);
  const [selectedIds, setSelectedIds] = useState([]);

  // Session result filters
  const [searchQuery, setSearchQuery] = useState('');
  const [senderFilter, setSenderFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Raw EML paste state
  const [rawText, setRawText] = useState('');
  const [rawError, setRawError] = useState(null);
  const [isScanningRaw, setIsScanningRaw] = useState(false);

  useEffect(() => {
    if (tabRequest?.tab) {
      setActiveTab(tabRequest.tab);
    }
  }, [tabRequest]);

  const filteredReports = useMemo(
    () =>
      filterReports(reports, {
        query: searchQuery,
        sender: senderFilter,
        risk: riskFilter,
        category: 'all',
        dateFrom: '',
      }),
    [reports, searchQuery, senderFilter, riskFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / pageSize));
  const pagedReports = filteredReports.slice((page - 1) * pageSize, page * pageSize);

  const handleToggleSelect = (mid) => {
    setSelectedIds((prev) => (prev.includes(mid) ? prev.filter((id) => id !== mid) : [...prev, mid]));
  };

  const handleScanRawSubmit = async (e) => {
    e.preventDefault();
    setRawError(null);
    if (rawText.trim().length < 20) {
      setRawError('Paste the full email text (at least 20 characters).');
      return;
    }
    setIsScanningRaw(true);
    try {
      await onScanRawEmail(rawText);
    } catch (err) {
      setRawError(err instanceof Error ? err.message : 'Could not scan that email.');
    } finally {
      setIsScanningRaw(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Clean Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#FAFAFA]">
          Email Scanner
        </h1>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-[#18181B] p-1 border border-slate-200/70 dark:border-[#27272A]">
          <button
            type="button"
            onClick={() => setActiveTab('gmail')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'gmail'
                ? 'bg-white dark:bg-[#10B981] text-slate-900 dark:text-[#09090B] font-semibold shadow-xs dark:shadow-none'
                : 'text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#FAFAFA]'
            }`}
          >
            Gmail Emails
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('session')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors tabular-nums whitespace-nowrap shrink-0 ${
              activeTab === 'session'
                ? 'bg-white dark:bg-[#10B981] text-slate-900 dark:text-[#09090B] font-semibold shadow-xs dark:shadow-none'
                : 'text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#FAFAFA]'
            }`}
          >
            Checked Emails ({reports.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('raw')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'raw'
                ? 'bg-white dark:bg-[#10B981] text-slate-900 dark:text-[#09090B] font-semibold shadow-xs dark:shadow-none'
                : 'text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#FAFAFA]'
            }`}
          >
            Paste Email
          </button>
          {campaigns.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('campaigns')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                activeTab === 'campaigns'
                  ? 'bg-white dark:bg-[#10B981] text-slate-900 dark:text-[#09090B] font-semibold shadow-xs dark:shadow-none'
                  : 'text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#FAFAFA]'
              }`}
            >
              Scam Groups ({campaigns.length})
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: GMAIL */}
      {activeTab === 'gmail' && (
        <div className="space-y-4">
          {!gmailConnected ? (
            <section className="scam-surface rounded-xl p-10 text-center">
              <Mail className="mx-auto h-7 w-7 text-[#8B5CF6]" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-[#FAFAFA]">
                Gmail Is Not Connected
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#A1A1AA]">
                Connect your Gmail account to browse and check emails with one click.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('connect-mailbox')}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#10B981] px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#34D399] transition-colors"
              >
                <MailPlus className="h-4 w-4" aria-hidden="true" />
                Connect Gmail
              </button>
            </section>
          ) : (
            <section className="scam-surface rounded-xl overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-slate-200 dark:border-[#27272A]">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onLoadGmailEmails({ q: gmailQuery, folder: gmailFolder });
                  }}
                  className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]"
                >
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-[#A1A1AA]" aria-hidden="true" />
                    <input
                      type="text"
                      value={gmailQuery}
                      onChange={(e) => setGmailQuery(e.target.value)}
                      placeholder="Search Gmail by sender or subject..."
                      aria-label="Search Gmail messages"
                      className="w-full rounded-lg border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#09090B] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                    />
                  </div>
                  <select
                    aria-label="Gmail folder filter"
                    value={gmailFolder}
                    onChange={(e) => {
                      setGmailFolder(e.target.value);
                      onLoadGmailEmails({ q: gmailQuery, folder: e.target.value });
                    }}
                    className="rounded-lg border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#09090B] px-3 py-2 text-xs text-slate-900 dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                  >
                    <option value="inbox">Inbox</option>
                    <option value="spam">Spam</option>
                    <option value="all">Inbox + Spam</option>
                  </select>
                  <button
                    type="submit"
                    disabled={isLoadingGmail}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#09090B] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:border-[#10B981]/50 disabled:opacity-50 whitespace-nowrap"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 text-[#14B8A6] ${isLoadingGmail ? 'animate-spin' : ''}`} aria-hidden="true" />
                    {isLoadingGmail ? 'Loading...' : 'Refresh'}
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  {fullScanProgress ? (
                    <button
                      type="button"
                      onClick={onStopFullScan}
                      className="rounded-lg bg-amber-600 dark:border dark:border-[#FBBF24]/30 dark:bg-[#FBBF24]/12 px-4 py-2 text-xs font-semibold text-white dark:text-[#FBBF24] hover:bg-amber-700 whitespace-nowrap"
                    >
                      Stop ({fullScanProgress.scanned}/{fullScanProgress.total || '...'})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onScanAllEmails({ folder: gmailFolder, q: gmailQuery })}
                      disabled={Boolean(batchProgress)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#34D399] disabled:opacity-50 whitespace-nowrap"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      Scan All Emails
                    </button>
                  )}

                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      disabled={Boolean(batchProgress) || Boolean(fullScanProgress)}
                      onClick={async () => {
                        await onScanBatch(selectedIds);
                        setSelectedIds([]);
                      }}
                      className="rounded-lg bg-slate-800 dark:border dark:border-[#14B8A6]/30 dark:bg-[#14B8A6]/12 px-4 py-2 text-xs font-semibold text-white dark:text-[#14B8A6] hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap"
                    >
                      {batchProgress
                        ? `Checking ${batchProgress.current}/${batchProgress.total}...`
                        : `Check Selected (${selectedIds.length})`}
                    </button>
                  )}
                </div>
              </div>

              {gmailEmails.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm text-slate-600 dark:text-[#A1A1AA]">
                    Click Refresh to load emails, or click Scan All Emails above.
                  </p>
                  <button
                    type="button"
                    onClick={() => onLoadGmailEmails({ q: gmailQuery, folder: gmailFolder })}
                    className="rounded-lg border border-slate-200 dark:border-[#27272A] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:border-[#10B981]/50"
                  >
                    Load Recent Emails
                  </button>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 dark:border-[#27272A] text-xs font-semibold text-slate-500 dark:text-[#A1A1AA]">
                        <tr>
                          <th className="px-4 py-3 w-10">
                            <input
                              type="checkbox"
                              aria-label="Select all loaded emails"
                              checked={gmailEmails.length > 0 && selectedIds.length === gmailEmails.length}
                              onChange={(e) =>
                                setSelectedIds(e.target.checked ? gmailEmails.map((m) => m.message_id) : [])
                              }
                              className="accent-[#8B5CF6]"
                            />
                          </th>
                          <th className="px-4 py-3">From</th>
                          <th className="px-4 py-3">Subject</th>
                          <th className="px-4 py-3">Result</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[#27272A]">
                        {gmailEmails.map((m) => {
                          const rep = reports.find((r) => r.message_id === m.message_id);
                          const effectiveScore = rep ? rep.risk_score : m.risk_score;
                          const meta = effectiveScore !== null && effectiveScore !== undefined ? getRiskMeta(effectiveScore) : null;
                          const isScanningThis = scanningMessageId === m.message_id;

                          return (
                            <tr key={m.message_id} className="hover:bg-slate-50/90 dark:hover:bg-[#09090B]/60 transition-colors">
                              <td className="px-4 py-3">
                                <input
                                  type="checkbox"
                                  aria-label={`Select email ${m.subject}`}
                                  checked={selectedIds.includes(m.message_id)}
                                  onChange={() => handleToggleSelect(m.message_id)}
                                  className="accent-[#8B5CF6]"
                                />
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-[#A1A1AA] max-w-[190px] truncate">
                                {m.sender}
                              </td>
                              <td className="px-4 py-3 max-w-[300px]">
                                <p className="font-medium text-slate-900 dark:text-[#FAFAFA] truncate">{m.subject}</p>
                                <p className="text-xs text-slate-500 dark:text-[#A1A1AA] truncate">{m.snippet}</p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {meta ? (
                                  <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${meta.badgeClass}`}>
                                    {meta.classification} · {effectiveScore}/100
                                  </span>
                                ) : (
                                  <span className="text-xs text-slate-400 dark:text-[#A1A1AA]">Not checked</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                {rep ? (
                                  <button
                                    type="button"
                                    onClick={() => onSelectReport(rep)}
                                    className="text-xs font-semibold text-emerald-700 dark:text-[#34D399] hover:underline"
                                  >
                                    View Report
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isScanningThis}
                                    onClick={() => onScanGmailEmail(m.message_id)}
                                    className="rounded-md bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#34D399] disabled:opacity-50"
                                  >
                                    {isScanningThis ? 'Checking...' : 'Check'}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {gmailNextPageToken && (
                    <div className="px-5 py-3 border-t border-slate-200 dark:border-[#27272A] text-center">
                      <button
                        type="button"
                        disabled={isLoadingGmail}
                        onClick={() =>
                          onLoadGmailEmails({
                            q: gmailQuery,
                            folder: gmailFolder,
                            pageToken: gmailNextPageToken,
                          })
                        }
                        className="text-xs font-semibold text-emerald-700 dark:text-[#34D399] hover:underline disabled:opacity-50"
                      >
                        {isLoadingGmail ? 'Loading...' : 'Load More Emails'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 2: CHECKED EMAILS */}
      {activeTab === 'session' && (
        <section className="scam-surface rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-slate-200 dark:border-[#27272A]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by subject or clue..."
                aria-label="Search checked emails"
                className="rounded-lg border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#09090B] px-3 py-2 text-xs text-slate-900 dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              />
              <input
                type="text"
                value={senderFilter}
                onChange={(e) => {
                  setSenderFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by sender..."
                aria-label="Filter by sender"
                className="rounded-lg border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#09090B] px-3 py-2 text-xs text-slate-900 dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              />
              <select
                aria-label="Filter by safety result"
                value={riskFilter}
                onChange={(e) => {
                  setRiskFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#09090B] px-3 py-2 text-xs text-slate-900 dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              >
                <option value="all">All Results</option>
                <option value="High Risk">High Risk (70–100)</option>
                <option value="Suspicious">Suspicious (40–69)</option>
                <option value="Caution">Caution (20–39)</option>
                <option value="Low Risk">Safe (0–19)</option>
              </select>
            </div>
            {reports.length > 0 && (
              <button
                type="button"
                onClick={onRequestClearSession}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-[#F87171]/30 px-3 py-2 text-xs font-medium text-red-700 dark:text-[#F87171] hover:bg-red-50 dark:bg-[#F87171]/10 dark:hover:bg-[#F87171]/20 transition-colors whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear Results
              </button>
            )}
          </div>

          {pagedReports.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-[#FAFAFA]">
                {reports.length === 0 ? 'No emails checked yet' : 'No emails match your search'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#A1A1AA]">
                {reports.length === 0
                  ? 'Check emails from Gmail or paste an email to inspect.'
                  : 'Try clearing your search filters.'}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-[#27272A] text-xs font-semibold text-slate-500 dark:text-[#A1A1AA]">
                    <tr>
                      <th className="px-5 py-3">From</th>
                      <th className="px-5 py-3">Subject</th>
                      <th className="px-5 py-3">Checked</th>
                      <th className="px-5 py-3 text-right">Score</th>
                      <th className="px-5 py-3">Result</th>
                      <th className="px-5 py-3">Main Clue</th>
                      <th className="px-5 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#27272A]">
                    {pagedReports.map((r) => {
                      const meta = getRiskMeta(r.risk_score);
                      return (
                        <tr key={r.report_id} className="hover:bg-slate-50/90 dark:hover:bg-[#09090B]/60 transition-colors">
                          <td className="px-5 py-3 font-mono text-xs text-slate-700 dark:text-[#A1A1AA] max-w-[180px] truncate">
                            {r.email_overview.sender}
                          </td>
                          <td className="px-5 py-3 text-slate-900 dark:text-[#FAFAFA] max-w-[220px] truncate">
                            {r.email_overview.subject}
                          </td>
                          <td className="px-5 py-3 font-mono text-xs text-slate-500 dark:text-[#A1A1AA] whitespace-nowrap">
                            {formatTimestamp(r.email_overview.received_at || r.analyzed_at)}
                          </td>
                          <td className={`px-5 py-3 text-right font-mono font-semibold tabular-nums ${meta.textClass}`}>
                            {r.risk_score}/100
                          </td>
                          <td className="px-5 py-3 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
                              {r.risk_score >= 40 ? (
                                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {r.classification}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-xs text-slate-600 dark:text-[#A1A1AA] max-w-[230px] truncate">
                            {r.main_detection_reason}
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onSelectReport(r)}
                              className="text-xs font-semibold text-emerald-700 dark:text-[#34D399] hover:underline"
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

              <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 dark:border-[#27272A] text-xs text-slate-500 dark:text-[#A1A1AA]">
                <span className="tabular-nums">
                  Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredReports.length)} of {filteredReports.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded border border-slate-200 dark:border-[#27272A] px-2.5 py-1 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-[#09090B]"
                  >
                    Previous
                  </button>
                  <span className="font-mono tabular-nums">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded border border-slate-200 dark:border-[#27272A] px-2.5 py-1 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-[#09090B]"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 3: PASTE EMAIL */}
      {activeTab === 'raw' && (
        <section className="scam-surface rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#FAFAFA]">
              Paste Email Text
            </h2>
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_PHISHING_EML)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#09090B] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:border-[#10B981]/50 transition-colors"
            >
              <FileText className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
              Try Sample Email
            </button>
          </div>

          <form onSubmit={handleScanRawSubmit} className="space-y-4">
            <textarea
              rows={9}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste the full email here (sender, subject, and message)..."
              aria-label="Email text to check"
              className="w-full rounded-lg border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#09090B] p-3.5 font-mono text-xs text-slate-900 dark:text-[#FAFAFA] placeholder:text-slate-400 dark:placeholder:text-[#A1A1AA]/60 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
            />

            {rawError && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-[#F87171]">
                {rawError}
              </p>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setRawText('');
                  setRawError(null);
                }}
                className="rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#09090B] px-4 py-2 text-sm font-medium text-slate-700 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:border-[#10B981]/50 transition-colors"
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={isScanningRaw}
                className="rounded-lg bg-[#10B981] px-5 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#34D399] disabled:opacity-50 transition-colors"
              >
                {isScanningRaw ? 'Checking...' : 'Check Email'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TAB 4: REPEATED SCAM GROUPS */}
      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          {campaigns.length === 0 ? (
            <section className="scam-surface rounded-xl p-10 text-center">
              <Layers className="mx-auto h-6 w-6 text-slate-400 dark:text-[#A1A1AA]" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-900 dark:text-[#FAFAFA]">
                No repeated scam groups found yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#A1A1AA]">
                When two or more suspicious emails share the same sender domain, links, or trick, they are grouped here.
              </p>
            </section>
          ) : (
            campaigns.map((cmp) => {
              const meta = getRiskMeta(cmp.peak_risk_score);
              return (
                <section key={cmp.campaign_id} className="scam-surface rounded-xl overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-[#27272A]">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">{cmp.email_count} related emails</p>
                      <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-[#FAFAFA]">{cmp.name}</h2>
                    </div>
                    <div className="text-right">
                      <span className={`inline-flex rounded-md px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
                        {cmp.combined_threat_assessment}
                      </span>
                      <p className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-[#A1A1AA]">
                        Peak score: {cmp.peak_risk_score}/100
                      </p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 dark:border-[#27272A] font-semibold text-slate-500 dark:text-[#A1A1AA]">
                        <tr>
                          <th className="px-6 py-3">From</th>
                          <th className="px-6 py-3">Subject</th>
                          <th className="px-6 py-3 text-right">Score</th>
                          <th className="px-6 py-3">Result</th>
                          <th className="px-6 py-3 text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[#27272A]">
                        {cmp.related_reports.map((rel) => {
                          const rMeta = getRiskMeta(rel.risk_score);
                          const fullReport = reports.find((r) => r.report_id === rel.report_id);
                          return (
                            <tr key={rel.report_id} className="hover:bg-slate-50/90 dark:hover:bg-[#09090B]/60">
                              <td className="px-6 py-3 font-mono text-slate-700 dark:text-[#A1A1AA]">{rel.sender}</td>
                              <td className="px-6 py-3 text-slate-900 dark:text-[#FAFAFA]">{rel.subject}</td>
                              <td className={`px-6 py-3 text-right font-mono font-semibold tabular-nums ${rMeta.textClass}`}>
                                {rel.risk_score}/100
                              </td>
                              <td className={`px-6 py-3 font-semibold ${rMeta.textClass}`}>{rel.classification}</td>
                              <td className="px-6 py-3 text-right">
                                {fullReport && (
                                  <button
                                    type="button"
                                    onClick={() => onSelectReport(fullReport)}
                                    className="font-semibold text-emerald-700 dark:text-[#34D399] hover:underline"
                                  >
                                    View Report
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
