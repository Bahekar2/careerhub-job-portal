export default function EmptyState({ title, text, action }) {
  return (
    <div className="panel px-6 py-12 text-center">
      <p className="font-semibold">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-ink/60">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
