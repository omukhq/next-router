import type { ReactNode } from 'react';

/** An opened page, shown under the "Try it" panel. */
export function Platform({
  name,
  busy = false,
  children,
}: {
  name: string;
  busy?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className="platform"
      aria-labelledby="platform-title"
      aria-busy={busy}
    >
      <h3 id="platform-title">{name}</h3>
      <p>{children}</p>
    </section>
  );
}
