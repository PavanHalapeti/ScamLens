import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { formatTimestamp } from '../utils/securityHelpers.js';

export function ThreatIntelligencePage({ catalog, onLookupIndicator }) {
  const [query, setQuery] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [showFeeds, setShowFeeds] = useState(false);

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupError(null);
    if (query.trim().length < 3) {
      setLookupError('Enter a website link or domain name (for example: paypal-verify.xyz).');
      return;
    }
    setIsLookingUp(true);
    try {
      const res = await onLookupIndicator(query.trim());
      setLookupResult(res);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Could not check that link.');
    } finally {
      setIsLookingUp(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#FAFAFA]">
          Link Checker
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-[#A1A1AA]">
          Check any website link without opening it.
        </p>
      </div>

      {/* Link Lookup Card */}
      <section className="scam-surface rounded-xl p-6">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
          Check a Website Link or Domain
        </h2>

        <form onSubmit={handleLookup} className="mt-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-[#A1A1AA]" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Paste a link or website (e.g. paypal-verify.xyz)..."
              aria-label="Website link or domain to check"
              className="w-full rounded-lg border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#09090B] pl-9 pr-3 py-2 font-mono text-sm text-slate-900 dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
            />
          </div>
          <button
            type="submit"
            disabled={isLookingUp}
            className="rounded-lg bg-[#8B5CF6] px-5 py-2 text-sm font-semibold text-[#FAFAFA] hover:bg-[#7C3AED] disabled:opacity-50 transition-all whitespace-nowrap"
          >
            {isLookingUp ? 'Checking...' : 'Check Link'}
          </button>
        </form>

        {lookupError && (
          <p role="alert" className="mt-3 text-xs font-medium text-red-600 dark:text-[#F87171]">
            {lookupError}
          </p>
        )}

        {lookupResult && (
          <div
            className={`mt-5 rounded-lg border px-4 py-3.5 space-y-1.5 text-xs ${
              lookupResult.matched
                ? 'border-red-200 bg-red-50/70 dark:border-[#F87171]/30 dark:bg-[#F87171]/12'
                : lookupResult.verdict.includes('Lookalike')
                ? 'border-amber-200 bg-amber-50/70 dark:border-[#FBBF24]/30 dark:bg-[#FBBF24]/12'
                : 'border-emerald-200 bg-emerald-50/70 dark:border-[#4ADE80]/30 dark:bg-[#4ADE80]/12'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
                {lookupResult.defanged || lookupResult.indicator}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  lookupResult.matched
                    ? 'text-red-700 dark:text-[#F87171]'
                    : lookupResult.verdict.includes('Lookalike')
                    ? 'text-amber-700 dark:text-[#FBBF24]'
                    : 'text-emerald-700 dark:text-[#4ADE80]'
                }`}
              >
                {lookupResult.matched ? (
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                )}
                {lookupResult.verdict}
              </span>
            </div>
            <p className="text-slate-600 dark:text-[#A1A1AA]">
              Type: <strong className="text-slate-800 dark:text-[#FAFAFA]">{lookupResult.threat_category}</strong> · Checked:{' '}
              <span className="font-mono tabular-nums">{formatTimestamp(lookupResult.checked_at)}</span>
            </p>
            {lookupResult.note && <p className="text-slate-600 dark:text-[#FAFAFA]">{lookupResult.note}</p>}
          </div>
        )}
      </section>

      {/* Risky Links Spotted in Checked Emails */}
      <section className="scam-surface rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#27272A]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#FAFAFA]">
            Suspicious Links Found in Your Emails ({catalog?.session_indicators?.length ?? 0})
          </h2>
        </div>

        {(catalog?.session_indicators || []).length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-[#A1A1AA]">
            No suspicious links found yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-[#27272A] font-semibold text-slate-500 dark:text-[#A1A1AA]">
                <tr>
                  <th className="px-5 py-3">Disabled Web Link</th>
                  <th className="px-5 py-3">Issue</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#27272A]">
                {(catalog?.session_indicators || []).map((ind, i) => (
                  <tr key={`${ind.report_id}-${i}`}>
                    <td className="px-5 py-3 font-mono text-slate-900 dark:text-[#FAFAFA] break-all">
                      {ind.defanged}
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-[#A1A1AA]">{ind.type}</td>
                    <td className="px-5 py-3 font-medium text-red-700 dark:text-[#F87171]">{ind.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Collapsible Safety Lists Details */}
      <div>
        <button
          type="button"
          onClick={() => setShowFeeds((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#18181B] px-4 py-2 text-xs font-medium text-slate-600 dark:text-[#FAFAFA] hover:bg-slate-50 dark:hover:border-[#8B5CF6]/50 transition-colors"
        >
          {showFeeds ? <ChevronUp className="h-3.5 w-3.5 text-[#14B8A6]" /> : <ChevronDown className="h-3.5 w-3.5 text-[#14B8A6]" />}
          {showFeeds ? 'Hide Scam Lists Checked' : 'See Scam Lists Checked'}
        </button>

        {showFeeds && (
          <section className="mt-3 scam-surface rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-[#27272A] font-semibold text-slate-500 dark:text-[#A1A1AA]">
                  <tr>
                    <th className="px-5 py-3">Safety List</th>
                    <th className="px-5 py-3">Checks For</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-[#27272A]">
                  {(catalog?.feeds || []).map((f) => (
                    <tr key={f.id}>
                      <td className="px-5 py-3 font-semibold text-slate-900 dark:text-[#FAFAFA]">{f.name}</td>
                      <td className="px-5 py-3 text-slate-600 dark:text-[#A1A1AA]">{f.category}</td>
                      <td className="px-5 py-3 text-right font-medium text-emerald-700 dark:text-[#4ADE80]">
                        {f.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
