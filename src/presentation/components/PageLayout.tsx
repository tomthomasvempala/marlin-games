import type { ReactNode } from "react";
import { Link } from "react-router";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { ChevronLeft } from "./Ornaments";

interface PageLayoutProps {
  /** Shown in the header and the browser tab. Omit on the home page. */
  title?: string;
  /** Where the back arrow goes. Pages without it (home) render their own heading. */
  backTo?: string;
  /** Optional element on the right of the header (e.g. a status indicator). */
  headerAccessory?: ReactNode;
  children: ReactNode;
}

/** Mobile-first page frame with safe-area padding and a compact header. */
export function PageLayout({ title, backTo, headerAccessory, children }: PageLayoutProps) {
  useDocumentTitle(title);
  const hasHeader = backTo !== undefined || headerAccessory !== undefined;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
      {hasHeader && (
        <header className="flex min-h-14 items-center gap-1 border-b border-ink-700/25">
          {backTo && (
            <Link
              to={backTo}
              aria-label="Back"
              className="-ml-2 grid size-11 place-items-center rounded-full text-ink-700 transition hover:bg-ink-900/5 hover:text-ink-900"
            >
              <ChevronLeft className="size-6" />
            </Link>
          )}
          {title && <h1 className="truncate font-display text-lg font-semibold tracking-wide">{title}</h1>}
          <div className="ml-auto">{headerAccessory}</div>
        </header>
      )}
      <main className="flex flex-1 flex-col gap-6 pt-5">{children}</main>
    </div>
  );
}
