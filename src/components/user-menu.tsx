export function UserMenu({ name, email }: { name: string; email: string }) {
  return (
    <details className="relative">
      <summary
        className="flex size-8 cursor-pointer list-none items-center justify-center border-2 border-line-strong bg-field-sunken [&::-webkit-details-marker]:hidden"
        aria-label={`Account menu for ${name}`}
      >
        <span className="tas-arcade text-xs font-bold">{name.slice(0, 1)}</span>
      </summary>
      <div className="tas-card absolute right-0 z-20 mt-2 w-60 p-4">
        <p className="font-semibold">{name}</p>
        <p className="tas-muted mb-4 truncate text-sm">{email}</p>
        <form action="/auth/signout" method="post">
          <button type="submit" className="tas-btn w-full">
            Sign out
          </button>
        </form>
      </div>
    </details>
  );
}
