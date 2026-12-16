export function getRiskClassification(score) {
  if (score >= 70) return 'High Risk';
  if (score >= 40) return 'Suspicious';
  if (score >= 20) return 'Caution';
  return 'Low Risk';
}

export function getRiskMeta(scoreOrClass) {
  const cls = typeof scoreOrClass === 'number' ? getRiskClassification(scoreOrClass) : scoreOrClass;
  switch (cls) {
    case 'High Risk':
      return {
        classification: 'High Risk',
        verdictLabel: 'Scam',
        textClass: 'text-[#F87171]',
        badgeClass: 'bg-[#F87171]/12 border border-[#F87171]/30 text-[#F87171]',
        barClass: 'bg-[#F87171]',
        shortLabel: 'High Risk',
      };
    case 'Suspicious':
      return {
        classification: 'Suspicious',
        verdictLabel: 'Suspicious',
        textClass: 'text-[#FBBF24]',
        badgeClass: 'bg-[#FBBF24]/12 border border-[#FBBF24]/30 text-[#FBBF24]',
        barClass: 'bg-[#FBBF24]',
        shortLabel: 'Suspicious',
      };
    case 'Caution':
      return {
        classification: 'Caution',
        verdictLabel: 'Suspicious',
        textClass: 'text-[#FBBF24]',
        badgeClass: 'bg-[#FBBF24]/12 border border-[#FBBF24]/30 text-[#FBBF24]',
        barClass: 'bg-[#FBBF24]',
        shortLabel: 'Caution',
      };
    default:
      return {
        classification: 'Low Risk',
        verdictLabel: 'Safe',
        textClass: 'text-[#4ADE80]',
        badgeClass: 'bg-[#4ADE80]/12 border border-[#4ADE80]/30 text-[#4ADE80]',
        barClass: 'bg-[#4ADE80]',
        shortLabel: 'Low Risk',
      };
  }
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatTimestamp(iso) {
  if (!iso) return 'Not yet synced';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function filterReports(reports, filters) {
  const q = (filters.query || '').trim().toLowerCase();
  const senderQ = (filters.sender || '').trim().toLowerCase();
  const risk = filters.risk || 'all';
  const category = filters.category || 'all';
  const dateFromMs = filters.dateFrom ? Date.parse(filters.dateFrom) : NaN;

  return reports.filter((r) => {
    if (risk !== 'all' && r.classification !== risk) return false;
    if (senderQ && !`${r.email_overview.sender} ${r.email_overview.sender_display_name}`.toLowerCase().includes(senderQ)) {
      return false;
    }
    if (q) {
      const hay = `${r.email_overview.subject} ${r.email_overview.sender} ${r.main_detection_reason} ${r.email_overview.snippet}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (category !== 'all') {
      const hit = r.score_breakdown.some((b) => b.category_key === category && b.score > 0);
      if (!hit) return false;
    }
    if (!Number.isNaN(dateFromMs)) {
      const recMs = Date.parse(r.email_overview.received_at || r.analyzed_at);
      if (!Number.isNaN(recMs) && recMs < dateFromMs) return false;
    }
    return true;
  });
}

const SIMPLE_CATEGORY_LABELS = {
  sender_domain: 'Sender & Address Trust',
  url_destination: 'Links Inside the Email',
  auth_headers: 'Sender Verification Checks',
  social_engineering: 'Pressure & Scam Tricks',
  brand_impersonation: 'Fake Brand Copying',
  attachments_qr: 'Attached Files & QR Codes',
};

export function getSimpleCategoryLabel(categoryKey, fallbackLabel = '') {
  return SIMPLE_CATEGORY_LABELS[categoryKey] || fallbackLabel;
}

const SIMPLE_AUTH_LABELS = {
  SPF: 'Approved Sender Server (SPF)',
  DKIM: 'Email Digital Signature (DKIM)',
  DMARC: 'Sender Domain Protection (DMARC)',
};

export function getSimpleAuthLabel(mechanism) {
  return SIMPLE_AUTH_LABELS[mechanism] || mechanism;
}
