export const formatBDT = (amount, showSymbol = true) => {
  const num = Number(amount) || 0;
  const formatted = num.toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return showSymbol ? `৳ ${formatted}` : formatted;
};

export const formatNumber = (num) => {
  return Number(num || 0).toLocaleString('en-BD');
};

export const formatDate = (dateString) => {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
};

export const formatDateTime = (dateString) => {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return dateString;
  }
};

export const formatPaymentMethod = (method) => {
  if (!method) return '—';
  const normalized = String(method).toLowerCase();
  if (normalized === 'cash') return 'Cash';
  if (normalized === 'cheque') return 'Cheque';
  if (normalized === 'online_banking') return 'Online Banking / MFS';
  return method;
};

export const formatPaidByRole = (role) => {
  if (!role) return null;
  switch (role) {
    case 'tenant':
      return 'Tenant Self-Paid';
    case 'accounts_officer':
      return 'Accounts Officer';
    case 'super_admin':
      return 'Super Admin';
    default:
      return role;
  }
};

export const formatRelativeTime = (dateString) => {
  if (!dateString) return 'Just now';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return 'Recently';
    const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return formatDate(dateString);
  } catch {
    return 'Recently';
  }
};
