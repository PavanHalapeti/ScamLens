import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FileSearch,
  LayoutDashboard,
  MailPlus,
  Menu,
  Moon,
  ScanSearch,
  Settings,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';
import { ConnectMailboxPage } from './pages/ConnectMailboxPage.jsx';
import { EmailInvestigationPage } from './pages/EmailInvestigationPage.jsx';
import { EmailScannerPage } from './pages/EmailScannerPage.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { ThreatIntelligencePage } from './pages/ThreatIntelligencePage.jsx';
import * as api from './services/api.js';
import {
  clearExpiredGmailToken,
  connectGmailWithGoogle,
  disconnectGmailAuth,
  initGmailAuth,
  updateStoredMonitoringState,
} from './services/gmailAuth.js';
import {
  computeSessionAnalytics,
  extractSessionIndicators,
  mergeSessionReports,
} from './utils/sessionAnalytics.js';
import {
  chunkArray,
  computeScanPercent,
  dedupeUnscannedIds,
} from './utils/batchScanHelpers.js';

const NAV_ITEMS = [
  { id: 'overview', label: 'Home', icon: LayoutDashboard },
  { id: 'connect-mailbox', label: 'Connect Gmail', icon: MailPlus },
  { id: 'email-scanner', label: 'Email Scanner', icon: ScanSearch },
  { id: 'email-investigation', label: 'Email Report', icon: FileSearch },
  { id: 'threat-intelligence', label: 'Link Checker', icon: ShieldAlert },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES = {
  overview: 'Home',
  'connect-mailbox': 'Connect Gmail',
  'email-scanner': 'Email Scanner',
  'email-investigation': 'Email Report',
  'threat-intelligence': 'Link Checker',
  settings: 'Settings',
};

export default function App() {
  // Strictly React RAM state — ZERO localStorage / sessionStorage / IndexedDB usage.
  const [activePage, setActivePage] = useState('overview');
  const [scannerTabRequest, setScannerTabRequest] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [interfaceMode, setInterfaceMode] = useState('beginner');

  // Gmail & Monitoring state (starts cleanly disconnected with 0 user data)
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailProfile, setGmailProfile] = useState(null);
  const [monitorStatus, setMonitorStatus] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authError, setAuthError] = useState(null);

  // Preferences (in RAM)
  const [folders, setFolders] = useState('inbox');
  const [sensitivity, setSensitivity] = useState('balanced');
  const [autoScan, setAutoScan] = useState(true);
  const [ttlMinutes, setTtlMinutes] = useState(30);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [threatIntelIndicatorLookup, setThreatIntelIndicatorLookup] = useState(true);

  // Session-only scan results & analytics (strictly volatile React RAM)
  const [serverAnalyticsMeta, setServerAnalyticsMeta] = useState(null);
  const [sessionReports, setSessionReports] = useState([]);
  const [sessionCampaigns, setSessionCampaigns] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [threatCatalog, setThreatCatalog] = useState(null);
  const [gmailHistoryId, setGmailHistoryId] = useState(null);
  const sessionReportsRef = useRef([]);
  sessionReportsRef.current = sessionReports;
  const restoredTokenRef = useRef(null);

  // Gmail Scanner state
  const [gmailEmails, setGmailEmails] = useState([]);
  const [gmailNextPageToken, setGmailNextPageToken] = useState(null);
  const [isLoadingGmail, setIsLoadingGmail] = useState(false);
  const [scanningMessageId, setScanningMessageId] = useState(null);
  const [batchProgress, setBatchProgress] = useState(null);
  const [fullScanProgress, setFullScanProgress] = useState(null);
  const fullScanCancelRef = useRef(false);

  // Dialogs & Toast notifications
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmDisconnectOpen, setConfirmDisconnectOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  // Apply theme class to html root
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const refreshSessionData = useCallback(async () => {
    try {
      const [an, mon, ti] = await Promise.all([
        api.fetchSessionAnalytics(),
        api.fetchMonitorStatus(),
        api.fetchThreatIntelCatalog(),
      ]);
      setServerAnalyticsMeta(an);
      if (Array.isArray(an?.reports) && an.reports.length > 0) {
        setSessionReports((prev) => mergeSessionReports(prev, an.reports));
      }
      if (Array.isArray(an?.campaigns) && an.campaigns.length > 0) {
        setSessionCampaigns(an.campaigns);
      }
      setMonitorStatus((prev) => ({
        ...mon,
        gmail_connected: Boolean(mon?.gmail_connected || prev?.gmail_connected),
        gmail_email: mon?.gmail_email || prev?.gmail_email || null,
        monitoring_active: Boolean(mon?.monitoring_active || prev?.monitoring_active),
        last_sync_at: mon?.last_sync_at || prev?.last_sync_at || null,
        total_processed: Math.max(Number(mon?.total_processed || 0), sessionReportsRef.current.length),
      }));
      setThreatCatalog(ti);
    } catch {
      // Non-fatal background refresh failure
    }
  }, []);

  // Initial load: fetch clean RAM session & restore active Gmail tab session if refreshed
  useEffect(() => {
    refreshSessionData();
    let cancelled = false;

    const unsub = initGmailAuth(
      async (_user, accessToken, storedSession) => {
        if (!accessToken || restoredTokenRef.current === accessToken) return;
        restoredTokenRef.current = accessToken;
        try {
          const profile = await api.fetchGmailProfile(accessToken);
          if (cancelled) return;
          setGmailProfile(profile);
          setGmailConnected(true);
          if (profile.history_id) setGmailHistoryId(profile.history_id);

          if (storedSession?.monitoringActive) {
            try {
              const started = await api.startMonitoring('inbox', 'balanced', accessToken);
              if (!cancelled) {
                if (started.history_id) setGmailHistoryId(started.history_id);
                setMonitorStatus((prev) => ({
                  ...(prev || {}),
                  gmail_connected: true,
                  gmail_email: profile.email_address,
                  monitoring_active: true,
                  last_sync_at: started.last_sync_at || new Date().toISOString(),
                  health: 'Active (RAM Sync)',
                }));
              }
            } catch {
              // Keep Gmail connected even if monitoring restart fails
            }
          }
          await refreshSessionData();
        } catch {
          if (cancelled) return;
          restoredTokenRef.current = null;
          clearExpiredGmailToken();
          setGmailConnected(false);
          setGmailProfile(null);
        }
      },
      () => {
        restoredTokenRef.current = null;
        setGmailConnected(false);
        setGmailProfile(null);
      }
    );

    return () => {
      cancelled = true;
      unsub();
    };
  }, [refreshSessionData]);

  // Periodic automatic monitoring sync when Gmail is connected and monitoring is active
  useEffect(() => {
    if (!gmailConnected || !monitorStatus?.monitoring_active || !autoScan) return;
    const interval = setInterval(async () => {
      try {
        const processedIds = sessionReportsRef.current
          .map((r) => r.message_id)
          .filter(Boolean);
        const res = await api.syncMonitoring(false, undefined, {
          historyId: gmailHistoryId,
          processedMessageIds: processedIds,
          folders,
          sensitivity,
        });
        if (res.history_id) setGmailHistoryId(res.history_id);
        if (Array.isArray(res.new_reports) && res.new_reports.length > 0) {
          setSessionReports((prev) => mergeSessionReports(prev, res.new_reports));
          if (Array.isArray(res.campaigns)) setSessionCampaigns(res.campaigns);
          if (notificationsEnabled) {
            showToast(
              `${res.new_reports.length} new email(s) scanned in RAM (highest score: ${Math.max(
                ...res.new_reports.map((r) => r.risk_score)
              )}/100).`,
              'info'
            );
          }
        }
        if (res.last_sync_at) {
          setMonitorStatus((prev) => (prev ? { ...prev, last_sync_at: res.last_sync_at } : prev));
        }
        await refreshSessionData();
      } catch {
        // Silent recovery on transient network/quota errors
      }
    }, 30_000);
    return () => clearInterval(interval);
  }, [
    gmailConnected,
    monitorStatus?.monitoring_active,
    autoScan,
    notificationsEnabled,
    gmailHistoryId,
    folders,
    sensitivity,
    refreshSessionData,
    showToast,
  ]);

  const handleConnectGmail = async () => {
    setAuthError(null);
    setIsConnecting(true);
    try {
      const { accessToken } = await connectGmailWithGoogle();
      restoredTokenRef.current = accessToken;
      const profile = await api.fetchGmailProfile(accessToken);
      setGmailProfile(profile);
      setGmailConnected(true);
      if (profile.history_id) setGmailHistoryId(profile.history_id);
      if (autoScan) {
        const started = await api.startMonitoring(folders, sensitivity, accessToken);
        if (started.history_id) setGmailHistoryId(started.history_id);
        updateStoredMonitoringState(true, profile.email_address);
        setMonitorStatus((prev) => ({
          ...(prev || {}),
          gmail_connected: true,
          gmail_email: profile.email_address,
          monitoring_active: true,
          folders,
          sensitivity,
          last_sync_at: started.last_sync_at || new Date().toISOString(),
          health: 'Active (RAM Sync)',
        }));
      } else {
        updateStoredMonitoringState(false, profile.email_address);
      }
      await refreshSessionData();
      showToast(`Connected Gmail (${profile.email_address}) with Read-Only access.`, 'success');
    } catch (err) {
      restoredTokenRef.current = null;
      const msg = err instanceof Error ? err.message : 'Google OAuth sign-in failed or was canceled.';
      setAuthError(msg);
      showToast(msg, 'error');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleStartMonitoring = async () => {
    try {
      const started = await api.startMonitoring(folders, sensitivity);
      if (started.history_id) setGmailHistoryId(started.history_id);
      updateStoredMonitoringState(true, started.gmail_email || gmailProfile?.email_address || null);
      setMonitorStatus((prev) => ({
        ...(prev || {}),
        gmail_connected: true,
        gmail_email: started.gmail_email || gmailProfile?.email_address || prev?.gmail_email || null,
        monitoring_active: true,
        folders,
        sensitivity,
        last_sync_at: started.last_sync_at || new Date().toISOString(),
        health: 'Active (RAM Sync)',
      }));
      await refreshSessionData();
      showToast('Live email monitoring started.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not start monitoring.', 'error');
    }
  };

  const handleStopMonitoring = async () => {
    try {
      await api.stopMonitoring();
      updateStoredMonitoringState(false);
      setMonitorStatus((prev) =>
        prev ? { ...prev, monitoring_active: false, health: 'Idle' } : prev
      );
      await refreshSessionData();
      showToast('Live monitoring paused.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not pause monitoring.', 'error');
    }
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      const processedIds = sessionReportsRef.current
        .map((r) => r.message_id)
        .filter(Boolean);
      const res = await api.syncMonitoring(true, undefined, {
        historyId: gmailHistoryId,
        processedMessageIds: processedIds,
        folders,
        sensitivity,
      });
      if (res.history_id) setGmailHistoryId(res.history_id);
      if (Array.isArray(res.new_reports) && res.new_reports.length > 0) {
        setSessionReports((prev) => mergeSessionReports(prev, res.new_reports));
      }
      if (Array.isArray(res.campaigns) && res.campaigns.length > 0) {
        setSessionCampaigns(res.campaigns);
      }
      if (res.last_sync_at) {
        setMonitorStatus((prev) => (prev ? { ...prev, last_sync_at: res.last_sync_at } : prev));
      }
      await refreshSessionData();
      if (res.new_reports.length > 0) {
        showToast(`Scanned ${res.new_reports.length} email(s) from your mailbox.`, 'success');
      } else {
        showToast('Mailbox synchronized — no new unscanned emails detected.', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Mailbox sync failed.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLoadGmailEmails = async (opts) => {
    setIsLoadingGmail(true);
    try {
      const res = await api.fetchGmailEmails({
        q: opts?.q,
        folder: opts?.folder || folders,
        pageToken: opts?.pageToken,
        maxResults: 15,
      });
      setGmailEmails(opts?.pageToken ? [...gmailEmails, ...res.emails] : res.emails);
      setGmailNextPageToken(res.next_page_token);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load Gmail emails.', 'error');
    } finally {
      setIsLoadingGmail(false);
    }
  };

  const handleScanGmailEmail = async (messageId) => {
    setScanningMessageId(messageId);
    try {
      const res = await api.scanGmailEmail(messageId, sensitivity);
      if (res.report) {
        setSessionReports((prev) => mergeSessionReports(prev, [res.report]));
        setSelectedReport(res.report);
      }
      if (Array.isArray(res.campaigns)) setSessionCampaigns(res.campaigns);
      await refreshSessionData();
      const level =
        res.report.risk_score >= 70 ? 'error' : res.report.risk_score >= 40 ? 'warning' : 'success';
      showToast(`Email checked: ${res.report.risk_score}/100 (${res.report.classification}).`, level);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Email scan failed.', 'error');
    } finally {
      setScanningMessageId(null);
    }
  };

  const handleScanBatch = async (messageIds) => {
    const chunks = chunkArray(messageIds, 10);
    setBatchProgress({ current: 0, total: messageIds.length });
    let totalScanned = 0;
    try {
      for (const chunk of chunks) {
        const res = await api.scanBatchEmails(chunk, sensitivity);
        const batchReports = Array.isArray(res.reports) ? res.reports : [];
        totalScanned += batchReports.length;
        setBatchProgress({ current: totalScanned, total: messageIds.length });
        if (batchReports.length > 0) {
          setSessionReports((prev) => mergeSessionReports(prev, batchReports));
        }
        if (Array.isArray(res.campaigns)) setSessionCampaigns(res.campaigns);
      }
      await refreshSessionData();
      showToast(`Checked ${totalScanned} email(s).`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not check selected emails.', 'error');
    } finally {
      setBatchProgress(null);
    }
  };

  const handleStopFullScan = () => {
    fullScanCancelRef.current = true;
  };

  const handleScanAllMailboxEmails = async (opts = {}) => {
    if (!gmailConnected) {
      showToast('Connect your Gmail account first to scan all emails.', 'error');
      return;
    }
    if (fullScanProgress) return;

    const targetFolder = opts.folder || 'all';
    const targetQuery = opts.q || '';
    fullScanCancelRef.current = false;

    setFullScanProgress({
      phase: 'listing',
      scanned: 0,
      total: 0,
      failed: 0,
      folder: targetFolder,
    });

    try {
      // Step 1: Collect every message ID in the mailbox via paginated lightweight ID listing
      const collectedIds = [];
      let pageToken = null;
      let pageCount = 0;
      const MAX_PAGES = 20; // Up to 10,000 message IDs

      do {
        if (fullScanCancelRef.current) break;
        const pageRes = await api.fetchGmailMessageIds({
          folder: targetFolder,
          q: targetQuery,
          pageToken,
          maxResults: 500,
        });
        if (Array.isArray(pageRes.message_ids)) {
          collectedIds.push(...pageRes.message_ids);
        }
        pageToken = pageRes.next_page_token || null;
        pageCount += 1;
        setFullScanProgress({
          phase: 'listing',
          scanned: 0,
          total: collectedIds.length,
          failed: 0,
          folder: targetFolder,
        });
      } while (pageToken && pageCount < MAX_PAGES);

      if (fullScanCancelRef.current) {
        showToast('Full mailbox scan stopped.', 'info');
        return;
      }

      const alreadyScannedIds = sessionReportsRef.current
        .map((r) => r.message_id)
        .filter(Boolean);
      const unscannedIds = dedupeUnscannedIds(collectedIds, alreadyScannedIds);

      if (unscannedIds.length === 0) {
        showToast(
          collectedIds.length > 0
            ? `All ${collectedIds.length.toLocaleString()} emails in this mailbox have already been scanned in this RAM session.`
            : 'No emails found in the selected Gmail folder.',
          'info'
        );
        return;
      }

      // Step 2: Scan unscanned IDs in fast serverless-safe chunks of 10
      const chunks = chunkArray(unscannedIds, 10);
      let scannedCount = 0;
      let failedCount = 0;

      setFullScanProgress({
        phase: 'scanning',
        scanned: 0,
        total: unscannedIds.length,
        failed: 0,
        folder: targetFolder,
      });

      for (const chunk of chunks) {
        if (fullScanCancelRef.current) break;
        let res = null;
        try {
          res = await api.scanBatchEmails(chunk, sensitivity);
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('429') || msg.toLowerCase().includes('rate limit')) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
            if (fullScanCancelRef.current) break;
            try {
              res = await api.scanBatchEmails(chunk, sensitivity);
            } catch {
              failedCount += chunk.length;
            }
          } else if (msg.includes('401') || msg.toLowerCase().includes('expired')) {
            throw err;
          } else {
            failedCount += chunk.length;
          }
        }

        if (res) {
          const batchReports = Array.isArray(res.reports) ? res.reports : [];
          const batchErrors = Array.isArray(res.errors) ? res.errors : [];
          scannedCount += batchReports.length;
          failedCount += batchErrors.length;
          if (batchReports.length > 0) {
            setSessionReports((prev) => mergeSessionReports(prev, batchReports));
          }
          if (Array.isArray(res.campaigns)) {
            setSessionCampaigns(res.campaigns);
          }
        }

        setFullScanProgress({
          phase: 'scanning',
          scanned: scannedCount,
          total: unscannedIds.length,
          failed: failedCount,
          folder: targetFolder,
        });
      }

      await refreshSessionData();
      if (fullScanCancelRef.current) {
        showToast(
          `Paused after checking ${scannedCount.toLocaleString()} of ${unscannedIds.length.toLocaleString()} email(s).`,
          'info'
        );
      } else {
        showToast(
          `Finished checking ${scannedCount.toLocaleString()} email(s)${
            failedCount > 0 ? ` (${failedCount} skipped)` : ''
          }.`,
          'success'
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Mailbox scan could not finish.', 'error');
    } finally {
      fullScanCancelRef.current = false;
      setFullScanProgress(null);
    }
  };

  const handleScanRawEmail = async (rawEml) => {
    const res = await api.scanRawEmail(rawEml, sensitivity);
    if (res.report) {
      setSessionReports((prev) => mergeSessionReports(prev, [res.report]));
      setSelectedReport(res.report);
      setActivePage('email-investigation');
    }
    if (Array.isArray(res.campaigns)) setSessionCampaigns(res.campaigns);
    await refreshSessionData();
    const level =
      res.report.risk_score >= 70 ? 'error' : res.report.risk_score >= 40 ? 'warning' : 'success';
    showToast(`Email checked: ${res.report.risk_score}/100 (${res.report.classification}).`, level);
  };

  const handleSelectReport = (report) => {
    setSelectedReport(report);
    setActivePage('email-investigation');
  };

  const handleConfirmClearSession = async () => {
    setConfirmClearOpen(false);
    fullScanCancelRef.current = true;
    try {
      await api.clearSessionData();
      setSessionReports([]);
      setSessionCampaigns([]);
      setSelectedReport(null);
      setMonitorStatus((prev) => (prev ? { ...prev, total_processed: 0, new_emails_detected: 0 } : prev));
      await refreshSessionData();
      showToast('All checked email results have been cleared.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not clear results.', 'error');
    }
  };

  const handleConfirmDisconnect = async () => {
    setConfirmDisconnectOpen(false);
    fullScanCancelRef.current = true;
    try {
      await api.disconnectAccount();
      await disconnectGmailAuth();
      restoredTokenRef.current = null;
      setGmailConnected(false);
      setGmailProfile(null);
      setGmailHistoryId(null);
      setGmailEmails([]);
      setGmailNextPageToken(null);
      setSessionReports([]);
      setSessionCampaigns([]);
      setSelectedReport(null);
      setMonitorStatus((prev) =>
        prev
          ? {
              ...prev,
              gmail_connected: false,
              gmail_email: null,
              monitoring_active: false,
              total_processed: 0,
              new_emails_detected: 0,
              health: 'Idle',
            }
          : prev
      );
      await refreshSessionData();
      showToast('Gmail disconnected and temporary results cleared.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not disconnect Gmail.', 'error');
    }
  };

  const handleSettingsUpdate = async (patch) => {
    if (patch.sensitivity) setSensitivity(patch.sensitivity);
    if (patch.folders) setFolders(patch.folders);
    if (typeof patch.auto_scan === 'boolean') setAutoScan(patch.auto_scan);
    if (typeof patch.ttl_minutes === 'number') setTtlMinutes(patch.ttl_minutes);
    try {
      await api.updateSessionSettings(patch);
      await refreshSessionData();
    } catch {
      // Non-fatal
    }
  };

  const navigateTo = (page, options = {}) => {
    if (page === 'email-scanner' && options.tab) {
      setScannerTabRequest({ tab: options.tab, nonce: Date.now() });
    }
    setActivePage(page);
    setMobileNavOpen(false);
  };

  const analytics = useMemo(
    () =>
      computeSessionAnalytics(sessionReports, {
        session_id: serverAnalyticsMeta?.session_id || null,
        expires_at: serverAnalyticsMeta?.expires_at || null,
        ttl_minutes: ttlMinutes,
        monitoring_active: Boolean(monitorStatus?.monitoring_active),
        gmail_connected: gmailConnected,
        gmail_email: gmailProfile?.email_address || monitorStatus?.gmail_email || null,
        last_sync_at: monitorStatus?.last_sync_at || serverAnalyticsMeta?.last_sync_at || null,
        campaigns: sessionCampaigns,
      }),
    [
      sessionReports,
      serverAnalyticsMeta,
      ttlMinutes,
      monitorStatus,
      gmailConnected,
      gmailProfile,
      sessionCampaigns,
    ]
  );

  const effectiveThreatCatalog = useMemo(() => {
    if (!threatCatalog) return null;
    const localIndicators = extractSessionIndicators(sessionReports);
    return {
      ...threatCatalog,
      session_indicators:
        localIndicators.length > 0 ? localIndicators : threatCatalog.session_indicators || [],
    };
  }, [threatCatalog, sessionReports]);

  const reports = analytics.reports;
  const campaigns = analytics.campaigns;

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] text-slate-900 dark:bg-[#09090B] dark:text-[#FAFAFA]">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-slate-200/80 dark:border-[#27272A] bg-white dark:bg-[#09090B] flex flex-col transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200/80 dark:border-[#27272A]">
          <button
            type="button"
            onClick={() => navigateTo('overview')}
            className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#10B981] rounded-lg"
          >
            <img
              src="/scamlens-icon.png"
              alt="ScamLens logo"
              className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-[#27272A] shadow-xs dark:shadow-none"
            />
            <div>
              <span className="block font-display text-[15px] font-bold tracking-tight text-slate-900 dark:text-[#FAFAFA] leading-none">
                ScamLens
              </span>
              <span className="mt-1 block text-[11px] font-medium text-slate-500 dark:text-[#A1A1AA] leading-none">
                Your digital protector
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 dark:text-[#A1A1AA] hover:bg-slate-100 dark:hover:bg-[#18181B] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-[#10B981]/15 dark:text-[#FAFAFA] dark:border-[#10B981]/35'
                    : 'border border-transparent text-slate-600 dark:text-[#A1A1AA] hover:bg-slate-100/80 dark:hover:bg-[#18181B] hover:text-slate-900 dark:hover:text-[#FAFAFA]'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-emerald-600 dark:text-[#10B981]' : 'text-slate-400 dark:text-[#A1A1AA]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'email-scanner' && reports.length > 0 && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#8B5CF6] dark:text-[#14B8A6]">
                    {reports.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Subtle violet-to-teal top atmospheric glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.08),_rgba(20,184,166,0.04)_50%,_transparent_75%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.14),_rgba(20,184,166,0.07)_45%,_transparent_72%)]"
        />

        {/* Top Navigation Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200/80 dark:border-[#27272A] bg-white/85 dark:bg-[#09090B]/90 backdrop-blur-md px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-600 dark:text-[#A1A1AA] hover:bg-slate-100 dark:hover:bg-[#18181B] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-display font-semibold text-slate-900 dark:text-[#FAFAFA] truncate">
                {PAGE_TITLES[activePage] || 'Home'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 dark:text-[#A1A1AA] whitespace-nowrap">
              <span
                className={
                  gmailConnected
                    ? 'font-medium text-emerald-700 dark:text-[#4ADE80]'
                    : 'text-slate-500 dark:text-[#A1A1AA]'
                }
              >
                {gmailConnected ? `Connected: ${gmailProfile?.email_address}` : 'Gmail not connected'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#18181B] p-2 text-slate-600 dark:text-[#A1A1AA] hover:bg-slate-100 dark:hover:border-[#10B981]/50 dark:hover:text-[#FAFAFA] transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => navigateTo('connect-mailbox')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                gmailConnected
                  ? 'border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#18181B] text-slate-800 dark:text-[#FAFAFA] hover:bg-slate-100 dark:hover:border-[#10B981]/50'
                  : 'bg-[#10B981] text-[#09090B] hover:bg-[#34D399]'
              }`}
            >
              {gmailConnected ? 'Manage Gmail' : 'Connect Gmail'}
            </button>
          </div>
        </header>

        {/* Unobtrusive Notification Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`mx-4 mt-4 lg:mx-8 rounded-lg border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 ${
              toast.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800 dark:border-[#F87171]/30 dark:bg-[#F87171]/12 dark:text-[#F87171]'
                : toast.type === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-[#FBBF24]/30 dark:bg-[#FBBF24]/12 dark:text-[#FBBF24]'
                : toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-[#4ADE80]/30 dark:bg-[#4ADE80]/12 dark:text-[#4ADE80]'
                : 'border-violet-200 bg-violet-50 text-violet-800 dark:border-[#8B5CF6]/30 dark:bg-[#8B5CF6]/12 dark:text-[#FAFAFA]'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="p-0.5 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Global Full-Mailbox Scan Progress Banner */}
        {fullScanProgress && (
          <div
            role="status"
            aria-live="polite"
            className="mx-4 mt-4 lg:mx-8 rounded-xl border border-violet-200 dark:border-[#27272A] bg-violet-50/90 dark:bg-[#18181B] px-4 py-3 text-xs text-violet-900 dark:text-[#FAFAFA] space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="font-medium">
                {fullScanProgress.phase === 'listing'
                  ? `Finding emails in your mailbox (${fullScanProgress.total.toLocaleString()} found so far)...`
                  : `Checking emails: ${fullScanProgress.scanned.toLocaleString()} of ${fullScanProgress.total.toLocaleString()} (${computeScanPercent(
                      fullScanProgress.scanned,
                      fullScanProgress.total
                    )}%)`}
              </div>
              <button
                type="button"
                onClick={handleStopFullScan}
                className="rounded-md border border-emerald-300 dark:border-[#27272A] bg-white dark:bg-[#09090B] px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-[#FAFAFA] hover:bg-emerald-50 dark:hover:border-[#10B981] transition-colors"
              >
                Stop Scan
              </button>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-violet-200 dark:bg-[#09090B]">
              <div
                className="h-full bg-gradient-to-r from-[#8B5CF6] to-[#14B8A6] transition-all duration-300"
                style={{
                  width:
                    fullScanProgress.phase === 'listing'
                      ? '15%'
                      : `${computeScanPercent(fullScanProgress.scanned, fullScanProgress.total)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="relative z-10 flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activePage === 'overview' && (
            <OverviewPage
              analytics={analytics}
              monitorStatus={monitorStatus}
              theme={theme}
              onNavigate={navigateTo}
              onSelectReport={handleSelectReport}
            />
          )}

          {activePage === 'connect-mailbox' && (
            <ConnectMailboxPage
              gmailConnected={gmailConnected}
              gmailProfile={gmailProfile}
              monitorStatus={monitorStatus}
              isConnecting={isConnecting}
              isSyncing={isSyncing}
              fullScanProgress={fullScanProgress}
              scannedCount={reports.length}
              folders={folders}
              sensitivity={sensitivity}
              autoScan={autoScan}
              ttlMinutes={ttlMinutes}
              authError={authError}
              onConnectGmail={handleConnectGmail}
              onStartMonitoring={handleStartMonitoring}
              onStopMonitoring={handleStopMonitoring}
              onSyncNow={handleSyncNow}
              onScanAllEmails={() => handleScanAllMailboxEmails({ folder: 'all' })}
              onStopFullScan={handleStopFullScan}
              onDisconnect={() => setConfirmDisconnectOpen(true)}
              onChangeFolders={(f) => handleSettingsUpdate({ folders: f })}
              onChangeSensitivity={(s) => handleSettingsUpdate({ sensitivity: s })}
              onChangeAutoScan={(enabled) => handleSettingsUpdate({ auto_scan: enabled })}
              onChangeTtl={(m) => handleSettingsUpdate({ ttl_minutes: m })}
              onNavigate={navigateTo}
            />
          )}

          {activePage === 'email-scanner' && (
            <EmailScannerPage
              gmailConnected={gmailConnected}
              reports={reports}
              campaigns={campaigns}
              gmailEmails={gmailEmails}
              gmailNextPageToken={gmailNextPageToken}
              isLoadingGmail={isLoadingGmail}
              scanningMessageId={scanningMessageId}
              batchProgress={batchProgress}
              fullScanProgress={fullScanProgress}
              folders={folders}
              tabRequest={scannerTabRequest}
              onLoadGmailEmails={handleLoadGmailEmails}
              onScanGmailEmail={handleScanGmailEmail}
              onScanBatch={handleScanBatch}
              onScanAllEmails={handleScanAllMailboxEmails}
              onStopFullScan={handleStopFullScan}
              onScanRawEmail={handleScanRawEmail}
              onSelectReport={handleSelectReport}
              onRequestClearSession={() => setConfirmClearOpen(true)}
              onNavigate={navigateTo}
            />
          )}

          {activePage === 'email-investigation' && (
            <EmailInvestigationPage
              report={selectedReport}
              allReports={reports}
              interfaceMode={interfaceMode}
              onChangeInterfaceMode={setInterfaceMode}
              onSelectReport={setSelectedReport}
              onNavigate={navigateTo}
            />
          )}

          {activePage === 'threat-intelligence' && (
            <ThreatIntelligencePage
              catalog={effectiveThreatCatalog}
              onLookupIndicator={api.lookupThreatIndicator}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              gmailConnected={gmailConnected}
              gmailEmail={gmailProfile?.email_address || monitorStatus?.gmail_email || null}
              analytics={analytics}
              theme={theme}
              folders={folders}
              autoScan={autoScan}
              notificationsEnabled={notificationsEnabled}
              sensitivity={sensitivity}
              ttlMinutes={ttlMinutes}
              threatIntelIndicatorLookup={threatIntelIndicatorLookup}
              onChangeTheme={setTheme}
              onChangeFolders={(f) => handleSettingsUpdate({ folders: f })}
              onChangeAutoScan={(enabled) => handleSettingsUpdate({ auto_scan: enabled })}
              onChangeNotifications={setNotificationsEnabled}
              onChangeSensitivity={(s) => handleSettingsUpdate({ sensitivity: s })}
              onChangeTtl={(m) => handleSettingsUpdate({ ttl_minutes: m })}
              onChangeThreatIntelLookup={setThreatIntelIndicatorLookup}
              onRequestDisconnect={() => setConfirmDisconnectOpen(true)}
              onRequestClearSession={() => setConfirmClearOpen(true)}
              onNavigate={navigateTo}
            />
          )}
        </main>

        {/* Global Footer */}
        <footer className="relative z-10 border-t border-slate-200/80 dark:border-[#27272A] bg-white/80 dark:bg-[#09090B]/90 px-4 py-4 lg:px-8">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-[#A1A1AA]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900 dark:text-[#FAFAFA]">ScamLens</span>
              <span aria-hidden="true">·</span>
              <span className="dark:text-[#14B8A6]">Read-only Gmail</span>
              <span aria-hidden="true">·</span>
              <span>No permanent storage</span>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigateTo('overview')}
                className="hover:text-slate-900 dark:hover:text-[#FAFAFA] transition-colors"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => navigateTo('email-scanner')}
                className="hover:text-slate-900 dark:hover:text-[#FAFAFA] transition-colors"
              >
                Email Scanner
              </button>
              <button
                type="button"
                onClick={() => navigateTo('threat-intelligence')}
                className="hover:text-slate-900 dark:hover:text-[#FAFAFA] transition-colors"
              >
                Link Checker
              </button>
              <button
                type="button"
                onClick={() => navigateTo('settings')}
                className="hover:text-slate-900 dark:hover:text-[#FAFAFA] transition-colors"
              >
                Settings
              </button>
              <span className="text-slate-400 dark:text-[#A1A1AA]/70">
                © {new Date().getFullYear()} ScamLens
              </span>
            </nav>
          </div>
        </footer>
      </div>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear All Checked Results?"
        description="This removes your scanned email results and reports from this session. Nothing in your Gmail account is deleted or changed."
        confirmLabel="Clear Results"
        danger
        onConfirm={handleConfirmClearSession}
        onCancel={() => setConfirmClearOpen(false)}
      />

      <ConfirmDialog
        open={confirmDisconnectOpen}
        title="Disconnect Gmail?"
        description="This signs out of Gmail in ScamLens and clears your temporary scan results. Your Gmail emails stay untouched."
        confirmLabel="Disconnect Gmail"
        danger
        onConfirm={handleConfirmDisconnect}
        onCancel={() => setConfirmDisconnectOpen(false)}
      />
    </div>
  );
}
