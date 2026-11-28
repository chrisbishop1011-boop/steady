export function AppHeader({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="border-b border-header-line bg-header px-4 pb-4 text-header-ink pad-top-safe">
      <div className="mx-auto max-w-md">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="display truncate text-xl">{title}</h1>
            {subtitle ? (
              <p className="mt-0.5 text-sm text-header-ink-soft">{subtitle}</p>
            ) : null}
          </div>
          {action}
        </div>
        {children}
      </div>
    </header>
  );
}
