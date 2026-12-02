export const STATUS_LABELS = {
  applied: 'Applied', under_review: 'Under review', shortlisted: 'Shortlisted',
  interview: 'Interview', offered: 'Offered', rejected: 'Rejected', withdrawn: 'Withdrawn',
};
export const STATUS_STYLES = {
  applied: 'bg-slate-100 text-slate-700',
  under_review: 'bg-blue-50 text-blue-700',
  shortlisted: 'bg-pine-tint text-pine-dark',
  interview: 'bg-amber-50 text-amber-800',
  offered: 'bg-green-100 text-green-800',
  rejected: 'bg-red-50 text-red-700',
  withdrawn: 'bg-slate-100 text-slate-500',
};
export const STATUS_COLORS = {
  applied: '#94A3B8', under_review: '#3B82F6', shortlisted: '#0E6B5C',
  interview: '#C98A00', offered: '#16A34A', rejected: '#DC2626', withdrawn: '#CBD5E1',
};

const lpa = (n) => `${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)}`;
export const formatSalary = (min, max) =>
  !max ? 'Not disclosed' : `₹${lpa(min)}–${lpa(max)} LPA`;
export const formatExp = (min, max) => (min === max ? `${min} yr` : `${min}–${max} yrs`);
export const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const timeAgo = (d) => {
  const days = Math.floor((Date.now() - new Date(d)) / 86400000);
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
};
export const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';
