import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Layers,
  Mail,
  MailPlus,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { filterReports, formatTimestamp, getRiskMeta } from '../utils/securityHelpers.js';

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
  const [activeTab, setActiveTab] = useState(gmailConnected ? 'gmail' : 'raw');
  const [gmailQuery, setGmailQuery] = useState('');
  const [gmailFolder, setGmailFolder] = useState(folders);
  const [selectedIds, setSelectedIds] = useState([]);

  // Session result filters
  const [searchQuery, setSearchQuery] = useState('');
  const [senderFilter, setSenderFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Paste-an-email state
  const [rawEml, setRawEml] = useState('');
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

  const handleRawSubmit = async (e) => {
    e.preventDefault();
    setRawError(null);
    if (rawEml.trim().length < 10) {
      setRawError('Please paste an email or message (at least 10 characters).');
      return;
    }
    setIsScanningRaw(true);
    try {
      await onScanRawEmail(rawEml);
      setRawEml('');
    } catch (err) {
      setRawError(err instanceof Error ? err.message : 'Could not check that email.');
    } finally {
      setIsScanningRaw(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Scan Emails
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('raw')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'raw'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Paste an Email
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gmail')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'gmail'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Gmail Inbox
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('session')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'session'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Results ({reports.length})
            </button>
            {campaigns.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('campaigns')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'campaigns'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Scam Groups ({campaigns.length})
              </button>
            )}
          </div>

          {reports.length > 0 && (
            <button
              type="button"
              onClick={onRequestClearSession}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Results
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: GMAIL MAILBOX */}
      {activeTab === 'gmail' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          {!gmailConnected ? (
            <div className="p-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
                Gmail Not Connected
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Sign in with read-only access to browse your inbox.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('connect-mailbox')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
                >
                  <MailPlus className="h-4 w-4" aria-hidden="true" />
                  Connect Gmail
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('raw')}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Paste an Email Instead
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3 p-4 border-b border-slate-200 dark:border-slate-800">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
                  <input
                    type="text"
                    value={gmailQuery}
                    onChange={(e) => setGmailQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onLoadGmailEmails({ q: gmailQuery, folder: gmailFolder, pageToken: null });
                    }}
                    placeholder="Search your emails (sender, word, or topic)..."
                    aria-label="Search connected Gmail mailbox"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <select
                  aria-label="Select Gmail folder"
                  value={gmailFolder}
                  onChange={(e) => {
                    const nextFolder = e.target.value;
                    setGmailFolder(nextFolder);
                    onLoadGmailEmails({ q: gmailQuery, folder: nextFolder, pageToken: null });
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="inbox">Inbox</option>
                  <option value="spam">Spam</option>
                  <option value="all">Inbox &amp; Spam</option>
                </select>

                <button
                  type="button"
                  onClick={() => onLoadGmailEmails({ q: gmailQuery, folder: gmailFolder, pageToken: null })}
                  disabled={isLoadingGmail}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoadingGmail ? 'animate-spin' : ''}`} aria-hidden="true" />
                  Load Emails
                </button>

                {fullScanProgress ? (
                  <button
                    type="button"
                    onClick={onStopFullScan}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-amber-700 transition-colors whitespace-nowrap"
                  >
                    Stop Scan
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onScanAllEmails({ folder: gmailFolder, q: gmailQuery })}
                    disabled={Boolean(batchProgress)}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Scan All Emails
                  </button>
                )}

                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onScanBatch(selectedIds);
                      setSelectedIds([]);
                    }}
                    disabled={Boolean(batchProgress) || Boolean(fullScanProgress)}
                    className="inline-flex items-center gap-2 rounded-lg border border-blue-600 px-3.5 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors whitespace-nowrap"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Scan Selected ({selectedIds.length})
                  </button>
                )}
              </div>

              {batchProgress && (
                <div className="px-4 py-2.5 bg-blue-50 dark:bg-blue-950/30 border-b border-blue-200 dark:border-blue-900/50 text-xs text-blue-800 dark:text-blue-300 flex items-center justify-between">
                  <span>Checking selected emails...</span>
                  <span className="font-mono tabular-nums">
                    {batchProgress.current} of {batchProgress.total}
                  </span>
                </div>
              )}

              {gmailEmails.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  {isLoadingGmail
                    ? 'Loading emails...'
                    : 'Click Load Emails or Scan All Emails above.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-3 w-10">
                          <span className="sr-only">Select</span>
                        </th>
                        <th className="px-4 py-3">From</th>
                        <th className="px-4 py-3">Subject</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3 text-right">Result</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {gmailEmails.map((em) => {
                        const checked = selectedIds.includes(em.message_id);
                        const matchingReport = reports.find((r) => r.message_id === em.message_id);
                        const meta = matchingReport ? getRiskMeta(matchingReport.risk_score) : null;
                        return (
                          <tr key={em.message_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleSelect(em.message_id)}
                                aria-label={`Select email ${em.subject}`}
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                              />
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300 max-w-[200px] truncate">
                              {em.sender}
                            </td>
                            <td className="px-4 py-3 text-slate-900 dark:text-slate-100 max-w-[300px] truncate">
                              {em.subject}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {formatTimestamp(em.received_at)}
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              {matchingReport && meta ? (
                                <span className={`font-mono text-xs font-semibold tabular-nums ${meta.textClass}`}>
                                  {matchingReport.risk_score}/100 · {matchingReport.classification}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-500 dark:text-slate-400">Not checked</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              {matchingReport ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectReport(matchingReport)}
                                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                                >
                                  View Report
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onScanGmailEmail(em.message_id)}
                                  disabled={scanningMessageId === em.message_id}
                                  className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
                                >
                                  {scanningMessageId === em.message_id ? 'Checking...' : 'Check Email'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {gmailNextPageToken && (
                <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onLoadGmailEmails({ q: gmailQuery, folder: gmailFolder, pageToken: gmailNextPageToken })}
                    disabled={isLoadingGmail}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Load More Emails
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* TAB 2: PASTE AN EMAIL */}
      {activeTab === 'raw' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-200 dark:border-slate-800">
            <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Paste an Email to Check
            </h2>
          </div>

          <form onSubmit={handleRawSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="raw-eml-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email Text or Original Message
              </label>
              <textarea
                id="raw-eml-input"
                rows={10}
                value={rawEml}
                onChange={(e) => setRawEml(e.target.value)}
                placeholder={'From: Security Team <alerts@example.org>\nSubject: Urgent Account Verification Required\n\nPaste the email text here...'}
                className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] p-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {rawError && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {rawError}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isScanningRaw}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                {isScanningRaw ? 'Checking...' : 'Check This Email'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TAB 3: CHECKED RESULTS */}
      {activeTab === 'session' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="grid grid-cols-1 gap-3 p-4 border-b border-slate-200 dark:border-slate-800 md:grid-cols-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by subject or clue..."
              aria-label="Search checked emails"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={senderFilter}
              onChange={(e) => {
                setSenderFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by sender email..."
              aria-label="Filter by sender"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <select
              aria-label="Filter by safety result"
              value={riskFilter}
              onChange={(e) => {
                setRiskFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="all">All Risk Levels</option>
              <option value="High Risk">High Risk (70–100)</option>
              <option value="Suspicious">Suspicious (40–69)</option>
              <option value="Caution">Caution (20–39)</option>
              <option value="Low Risk">Low Risk / Safe (0–19)</option>
            </select>
          </div>

          {pagedReports.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {reports.length === 0
                  ? 'No emails checked yet'
                  : 'No emails match your search'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {reports.length === 0
                  ? 'Switch to "Paste an Email" or "Gmail Inbox" above to check your first email.'
                  : 'Try clearing your search or risk filter.'}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3">From</th>
                      <th className="px-5 py-3">Subject</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3 text-right">Score</th>
                      <th className="px-5 py-3">Result</th>
                      <th className="px-5 py-3">Main Clue</th>
                      <th className="px-5 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {pagedReports.map((r) => {
                      const meta = getRiskMeta(r.risk_score);
                      return (
                        <tr key={r.report_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-5 py-3 font-mono text-xs text-slate-700 dark:text-slate-300 max-w-[190px] truncate">
                            {r.email_overview.sender}
                          </td>
                          <td className="px-5 py-3 text-slate-900 dark:text-slate-100 max-w-[240px] truncate">
                            {r.email_overview.subject}
                          </td>
                          <td className="px-5 py-3 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {formatTimestamp(r.email_overview.received_at)}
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
                          <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400 max-w-[240px] truncate">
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

              <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <span className="tabular-nums">
                  Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredReports.length)} of {filteredReports.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1 disabled:opacity-40"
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
                    className="rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 4: REPEATED SCAM GROUPS (only when matched) */}
      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          {campaigns.length === 0 ? (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center">
              <Layers className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                No repeated scam groups found yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                When two or more suspicious emails share the same sender domain, links, or trick, they are grouped here.
              </p>
            </section>
          ) : (
            campaigns.map((cmp) => {
              const meta = getRiskMeta(cmp.peak_risk_score);
              return (
                <section
                  key={cmp.campaign_id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {cmp.email_count} related emails
                      </p>
                      <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">{cmp.name}</h2>
                    </div>
                    <div className="text-right">
                      <p className={`inline-flex items-center gap-1.5 text-sm font-bold ${meta.textClass}`}>
                        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                        {cmp.combined_threat_assessment}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        Highest score: {cmp.peak_risk_score}/100
                      </p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 dark:border-slate-800 font-semibold text-slate-500 dark:text-slate-400">
                        <tr>
                          <th className="px-6 py-3">From</th>
                          <th className="px-6 py-3">Subject</th>
                          <th className="px-6 py-3 text-right">Score</th>
                          <th className="px-6 py-3">Result</th>
                          <th className="px-6 py-3 text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {cmp.related_reports.map((rel) => {
                          const rMeta = getRiskMeta(rel.risk_score);
                          const fullReport = reports.find((r) => r.report_id === rel.report_id);
                          return (
                            <tr key={rel.report_id}>
                              <td className="px-6 py-3 font-mono text-slate-700 dark:text-slate-300">{rel.sender}</td>
                              <td className="px-6 py-3 text-slate-900 dark:text-slate-100">{rel.subject}</td>
                              <td className={`px-6 py-3 text-right font-mono font-semibold tabular-nums ${rMeta.textClass}`}>
                                {rel.risk_score}/100
                              </td>
                              <td className={`px-6 py-3 font-semibold ${rMeta.textClass}`}>{rel.classification}</td>
                              <td className="px-6 py-3 text-right">
                                {fullReport && (
                                  <button
                                    type="button"
                                    onClick={() => onSelectReport(fullReport)}
                                    className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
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
