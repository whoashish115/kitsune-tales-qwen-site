import type { ReactNode } from "react";
import { T } from "./i18n";

/** A page section on the framed grid: a full-width top rule, and on wide screens a label column (number, title, sticky
 *  while scrolling) divided from the content by a vertical rule that runs the full height of the section. */
export function Section({ id, n, title, lede, children }: { id: string; n?: string; title: ReactNode; lede?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-16 border-t border-line lg:grid-cols-[15rem_minmax(0,1fr)]">
      <header className="border-line px-5 pt-12 sm:px-8 lg:border-r lg:pb-20 lg:pt-16">
        <div className="flex flex-col gap-2 lg:sticky lg:top-28">
          {n && <span className="num text-xs font-semibold tracking-widest text-accent">{n.padStart(2, "0")}</span>}
          <h2 className="text-3xl font-semibold leading-tight tracking-tight lg:text-[1.75rem]">{title}</h2>
          <svg aria-hidden width="64" height="10" viewBox="0 0 64 10" className="mt-2 text-gold">
            <path d="M0 5h24M40 5h24" stroke="currentColor" strokeWidth="1.2" />
            <path d="M32 0.5 36.5 5 32 9.5 27.5 5Z" fill="currentColor" />
          </svg>
        </div>
      </header>
      <div className="flex min-w-0 flex-col gap-10 px-5 pb-14 pt-6 sm:px-8 lg:px-14 lg:pb-20 lg:pt-16">
        {lede && <div className="prose-k max-w-[68ch] leading-relaxed text-ink-2">{lede}</div>}
        {children}
      </div>
    </section>
  );
}

export function Sub({ id, n, title, children }: { id?: string; n: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div id={id} className="flex scroll-mt-24 flex-col gap-2 pt-2">
      <h3 className="flex flex-wrap items-baseline gap-x-2.5 text-xl font-semibold tracking-tight">
        <span className="num text-sm font-semibold text-accent">{n}</span>
        <span>{title}</span>
      </h3>
      {children && <div className="prose-k max-w-[68ch] text-ink-2">{children}</div>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card-fx min-w-0 rounded-sm border border-line bg-surface p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "bad" | "accent" | "gold" }) {
  const cls = {
    neutral: "border-line text-ink-2",
    good: "border-good/40 text-good",
    bad: "border-bad/40 text-bad",
    accent: "border-accent/40 text-accent",
    gold: "border-gold/50 bg-gold-soft text-gold-ink",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="-mx-1 overflow-x-auto px-1">{children}</div>;
}

/** Further charts, folded away so the page leads with the main ones. */
export function MoreFigures({ en, ja, children }: { en: string; ja: string; children: ReactNode }) {
  return (
    <details className="group rounded-sm border border-line bg-surface">
      <summary className="btn-fx flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-medium text-ink hover:text-accent [&::-webkit-details-marker]:hidden">
        <span>
          <T en={en} ja={ja} mix="side" />
        </span>
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 transition-transform group-open:rotate-180">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="flex flex-col gap-12 border-t border-line px-3 py-8 sm:px-6">{children}</div>
    </details>
  );
}

export function Ext({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`text-accent underline-offset-4 hover:underline ${className}`}>
      {children}
    </a>
  );
}
