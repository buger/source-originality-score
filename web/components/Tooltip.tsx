import { ReactNode } from "react";

// Minimal CSS-only tooltip — no JS, no popper, no library.
// Renders on hover/focus via the `group` mechanic.
export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-20 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-md border border-line bg-bg-panel px-2 py-1 text-xs text-ink opacity-0 shadow-md transition group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}
