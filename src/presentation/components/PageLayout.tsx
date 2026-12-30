import type { ReactNode } from "react";
import { Link } from "react-router";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { Logo } from "./Logo";

interface PageLayoutProps {
  /** Shown in the header and the browser tab. Omit on the home page. */
  title?: string;
  /** Where the back arrow goes. Omit to show the logo instead. */
  backTo?: string;
  /** Optional element on the right of the header (e.g. a status pill). */
  headerAccessory?: ReactNode;
  children: ReactNode;
}

/** Mobile-first page frame with safe-area padding and a compact header. */
export function PageLayout({ title, backTo, headerAccessory, children }: PageLayoutProps) {
  useDocumentTitle(title);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
      <header className="flex min-h-14 items-center gap-2">
        {backTo ? (
          <Link
            to={backTo}
            aria-label="Back"
            className="-ml-2 grid size-11 place-items-center rounded-full text-2xl text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <span aria-hidden>‹</span>
          </Link>
        ) : (
          <Link to="/" className="flex items-center gap-2" aria-label="Marlin Games home">
            <Logo className="size-8" />
            <span className="text-lg font-bold tracking-tight">Marlin Games</span>
          </Link>
        )}
        {backTo && title && <h1 className="truncate text-lg font-bold">{title}</h1>}
        <div className="ml-auto">{headerAccessory}</div>
      </header>
      <main className="flex flex-1 flex-col gap-6 pt-4">{children}</main>
    </div>
  );
}
