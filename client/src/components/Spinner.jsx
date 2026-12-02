export default function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center py-16" role="status" aria-label={label}>
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-ink/15 border-t-pine" />
    </div>
  );
}
