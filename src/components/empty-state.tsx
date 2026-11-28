import Link from "next/link";

export function EmptyState({
  title,
  body,
  cta,
}: {
  title: string;
  body: string;
  cta?: { href: string; label: string };
}) {
  return (
    <div className="mx-auto max-w-md px-6 py-16 text-center">
      <div
        aria-hidden
        className="mx-auto mb-5 h-14 w-14 rounded-full border border-line bg-moss-tint"
      />
      <h2 className="display text-lg">{title}</h2>
      <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted">
        {body}
      </p>
      {cta ? (
        <Link
          href={cta.href}
          className="tap mt-6 inline-flex items-center justify-center rounded-field bg-moss px-6 font-medium text-moss-ink"
        >
          {cta.label}
        </Link>
      ) : null}
    </div>
  );
}
