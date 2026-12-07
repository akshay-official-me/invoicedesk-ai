"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useDb, resetDb } from "@/lib/use-db";
import { me, nowMs, can, ROLE_LABEL, type State } from "@/lib/db";
import { cn } from "@/lib/cn";
import { filterInvoices, defaultFilters, timeAgo, list } from "@/lib/queue";
import { Icon, Mark } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { Dialog, Skeleton } from "@/components/kit/ui";
import { ToastProvider, useToast } from "@/components/kit/toast";
import { WorkspaceCtx } from "./workspace";

const NAV = [
  { href: "/app/", label: "Payables desk", icon: "home" },
  { href: "/app/invoices/", label: "Invoices", icon: "inbox" },
  { href: "/app/upload/", label: "Add invoices", icon: "upload" },
  { href: "/app/vendors/", label: "Vendors", icon: "users" },
  { href: "/app/rules/", label: "Rules", icon: "flask" },
  { href: "/app/analytics/", label: "Analytics", icon: "chart" },
  { href: "/app/exports/", label: "Exports", icon: "download" },
  { href: "/app/audit/", label: "Audit log", icon: "shield" },
] as const;
const NAV2 = [
  { href: "/app/team/", label: "Team & roles", icon: "users" },
  { href: "/app/integrations/", label: "Integrations & API", icon: "plug" },
  { href: "/app/billing/", label: "Usage & billing", icon: "card" },
  { href: "/app/settings/", label: "Settings", icon: "gear" },
] as const;
const LABELS: Record<string, string> = { app: "Desk", invoices: "Invoices", upload: "Add invoices", vendors: "Vendors", rules: "Rules", analytics: "Analytics", exports: "Exports", audit: "Audit log", team: "Team & roles", integrations: "Integrations & API", billing: "Usage & billing", settings: "Settings" };

export function AppShell({ children }: { children: ReactNode }) {
  return <ToastProvider><Inner>{children}</Inner></ToastProvider>;
}

function Inner({ children }: { children: ReactNode }) {
  const [s, update] = useDb();
  const router = useRouter();
  const path = usePathname();
  const [crumb, setCrumb] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const [bell, setBell] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 30_000); return () => clearInterval(t); }, []);
  useEffect(() => { if (s && !s.me) router.replace("/signin/"); }, [s, router]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setNavOpen(false); setBell(false); }, [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); }
      else if (e.key === "?" && !/INPUT|TEXTAREA|SELECT/.test(tag ?? "")) { setHelp(true); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  const openPalette = useCallback(() => setPalette(true), []);
  const now = useMemo(() => (s ? nowMs(s) : 0), [s, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!s || !s.me) {
    return (
      <div className="flex min-h-screen" aria-busy="true" aria-label="Loading workspace">
        <div className="hidden w-[84px] shrink-0 bg-rail p-2 lg:block">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="mb-3 h-8" />)}</div>
        <div className="flex-1 space-y-4 p-6"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-28" /><Skeleton className="h-64" /></div>
      </div>
    );
  }
  const user = me(s)!;
  const unread = s.notices.filter((n) => !n.read).length;
  const openCount = filterInvoices(s, { ...defaultFilters(), view: "review" }).length;
  const segs = path.split("/").filter(Boolean);
  const crumbs = segs.map((seg, i) => ({ label: LABELS[seg] ?? seg, href: "/" + segs.slice(0, i + 1).join("/") + "/" })).filter((c) => c.href !== "/app/" || segs.length === 1);
  const active = (h: string) => (h === "/app/" ? path === "/app/" : path.startsWith(h));

  const navLink = (n: { href: string; label: string; icon: string }) => (
    <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
      className={cn("flex min-h-11 items-center gap-3 border-l-4 px-3 text-sm", active(n.href) ? "border-primary bg-info-bg font-semibold" : "border-transparent hover:bg-muted")}>
      <Icon name={n.icon} /><span className="flex-1">{n.label}</span>
      {n.href === "/app/invoices/" && openCount > 0 && <span className="num bg-accent px-1.5 text-xs font-semibold text-background">{openCount}</span>}
    </Link>
  );
  const RAIL = ["/app/", "/app/invoices/", "/app/upload/", "/app/vendors/", "/app/analytics/", "/app/exports/", "/app/audit/"];
  const SHORT: Record<string, string> = { "/app/": "Desk", "/app/invoices/": "Ledger", "/app/upload/": "Add", "/app/vendors/": "Vendors", "/app/analytics/": "Analytics", "/app/exports/": "Exports", "/app/audit/": "Audit" };
  const all = [...NAV, ...NAV2];
  const tab = (href: string) => { const n = all.find((x) => x.href === href)!; const on = active(href); return (
    <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cn("relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium lg:flex-none", on ? "bg-rail-fg text-rail" : "text-rail-dim hover:text-rail-fg")}>
      <Icon name={n.icon} />{SHORT[href]}
      {href === "/app/invoices/" && openCount > 0 && <span className="num absolute right-1.5 top-1.5 bg-accent px-1 text-[10px] leading-4 text-background">{openCount}</span>}
    </Link>
  ); };
  const more = (
    <button onClick={() => setNavOpen(true)} aria-label="Open navigation" aria-expanded={navOpen} className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium text-rail-dim hover:text-rail-fg lg:flex-none"><Icon name="menu" />More</button>
  );
  const drawer = (
    <nav aria-label="All pages" className="flex h-full flex-col gap-0.5 overflow-y-auto py-3">
      <p className="rule-double mx-3 mb-2 flex items-center gap-2.5 pb-3"><Mark /><span className="font-display text-lg font-bold">InvoiceDesk</span></p>
      {NAV.map(navLink)}
      <p className="label mt-4 px-4">Workspace</p>
      {NAV2.map(navLink)}
      <p className="mt-auto px-4 pt-4 text-xs text-muted-foreground">{s.settings.workspace} · sample data, fictional client</p>
    </nav>
  );

  return (
    <WorkspaceCtx.Provider value={{ s, update, now, setCrumb, openPalette }}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">Skip to content</a>
      <div className="flex min-h-screen">
        <nav aria-label="Main" className="no-print sticky top-0 hidden h-screen w-[84px] shrink-0 flex-col overflow-y-auto bg-rail lg:flex">
          <Link href="/app/" aria-label="InvoiceDesk home" className="flex min-h-16 items-center justify-center"><Mark /></Link>
          {RAIL.map(tab)}
          <span className="flex-1" />{more}
        </nav>
        <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-40 flex bg-rail pb-[env(safe-area-inset-bottom)] lg:hidden">
          {["/app/", "/app/invoices/", "/app/upload/", "/app/exports/"].map(tab)}{more}
        </nav>
        {navOpen && (
          <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Navigation" onKeyDown={(e) => e.key === "Escape" && setNavOpen(false)}>
            <button className="absolute inset-0 bg-black/50" aria-label="Close navigation" onClick={() => setNavOpen(false)} />
            <div className="slidein absolute inset-y-0 right-0 w-72 max-w-[85%] bg-card shadow-xl lg:left-[84px] lg:right-auto">{drawer}</div>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
          <header className="sticky top-0 z-30 flex min-h-16 items-center gap-2 border-b border-foreground/80 bg-background/95 px-3 backdrop-blur sm:px-5">
            <Link href="/app/" className="flex min-h-11 items-center lg:hidden" aria-label="InvoiceDesk home"><Mark /></Link>
            <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
              <p className="label hidden truncate sm:block">{s.settings.workspace} · sample books</p>
              <ol className="flex items-center gap-1.5 truncate text-sm">
                {crumbs.map((c, i) => (
                  <li key={c.href} className={cn("items-center gap-1.5", crumb ? "hidden sm:flex" : "flex")}>
                    {i > 0 && <Icon name="chevron" size={12} />}
                    {i === crumbs.length - 1 && !crumb ? <span aria-current="page" className="truncate font-semibold">{c.label}</span> : <Link href={c.href} className="hover:underline">{c.label}</Link>}
                  </li>
                ))}
                {crumb && <li className="flex shrink-0 items-center gap-1.5"><Icon name="chevron" size={12} className="max-sm:hidden" /><span aria-current="page" className="num whitespace-nowrap font-semibold">{crumb}</span></li>}
              </ol>
            </nav>
            <button onClick={() => setPalette(true)} className="flex min-h-11 items-center max-sm:hidden gap-2 rounded-lg border border-border bg-card px-3 text-sm text-muted-foreground hover:bg-muted" aria-label="Open command palette">
              <Icon name="search" size={16} /><span className="hidden md:inline">Search or jump to…</span><kbd className="hidden rounded border border-border px-1.5 text-xs md:inline">⌘K</kbd>
            </button>
            <div className="relative">
              <button onClick={() => setBell((b) => !b)} className="relative flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card hover:bg-muted" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} aria-expanded={bell}>
                <Icon name="bell" />{unread > 0 && <span className="tnum absolute -right-1 -top-1 min-w-5 rounded-full bg-accent px-1 text-center text-[11px] font-bold text-background">{unread}</span>}
              </button>
              {bell && <NoticePanel s={s} update={update} now={now} close={() => setBell(false)} />}
            </div>
            <ThemeToggle />
            <UserMenu s={s} user={user} />
          </header>
          <main id="main" className="mx-auto w-full max-w-[1480px] flex-1 px-3 py-5 sm:px-5" tabIndex={-1}>{children}</main>
        </div>
      </div>
      <Palette open={palette} onClose={() => setPalette(false)} s={s} now={now} />
      <Dialog open={help} onClose={() => setHelp(false)} title="Keyboard shortcuts">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {[["⌘K / Ctrl K", "Command palette: jump anywhere, run actions"], ["?", "This list"], ["j / k", "Next / previous invoice in the queue"], ["/", "Focus queue search"], ["a", "Approve the open invoice"], ["x", "Reject the open invoice (needs a note)"], ["r", "Re-run extraction"], ["Esc", "Close dialogs and menus"]].map(([k, v]) => (
            <div key={k} className="contents"><dt><kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-xs">{k}</kbd></dt><dd className="text-muted-foreground">{v}</dd></div>
          ))}
        </dl>
      </Dialog>
    </WorkspaceCtx.Provider>
  );
}

function UserMenu({ s, user }: { s: State; user: ReturnType<typeof me> & object }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", h); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("keydown", k); };
  }, [open]);
  const initials = user.name.split(" ").map((w) => w[0]).join("");
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Account menu for ${user.name}`} className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{initials}</button>
      {open && (
        <div className="absolute right-0 top-12 z-40 w-64 rounded-xl border border-border bg-card p-2 shadow-xl">
          <div className="px-3 py-2"><p className="text-sm font-semibold">{user.name}</p><p className="text-xs text-muted-foreground">{user.email}</p><p className="mt-1 text-xs">Role: {ROLE_LABEL[user.role]}</p></div>
          <Link href="/app/settings/" className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-muted"><Icon name="gear" size={16} />Settings</Link>
          <button className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-sm hover:bg-muted" onClick={() => { void s; router.push("/signin/?out=1"); }}><Icon name="logout" size={16} />Sign out</button>
        </div>
      )}
    </div>
  );
}

function NoticePanel({ s, update, now, close }: { s: State; update: (f: (s: State) => State) => void; now: number; close: () => void }) {
  const router = useRouter();
  return (
    <div className="absolute right-0 top-12 z-40 w-[min(22rem,calc(100vw-24px))] rounded-xl border border-border bg-card shadow-xl" role="region" aria-label="Notifications">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5"><p className="text-sm font-semibold">Notifications</p>
        <button className="min-h-9 text-xs text-accent underline" onClick={() => update((x) => ({ ...x, notices: x.notices.map((n) => ({ ...n, read: true })) }))}>Mark all read</button></div>
      <ul className="max-h-80 overflow-y-auto">
        {s.notices.length === 0 && <li className="p-4 text-sm text-muted-foreground">You&apos;re all caught up.</li>}
        {s.notices.map((n) => (
          <li key={n.id} className="border-b border-border/60 last:border-0">
            <button className="block min-h-11 w-full px-4 py-2.5 text-left hover:bg-muted" onClick={() => { update((x) => ({ ...x, notices: x.notices.map((m) => (m.id === n.id ? { ...m, read: true } : m)) })); close(); if (n.href) router.push(n.href); }}>
              <span className="flex items-center gap-2 text-sm font-medium">{!n.read && <span className="h-2 w-2 rounded-full bg-accent" aria-label="unread" />}{n.title}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{n.body}</span><span className="mt-0.5 block text-xs text-muted-foreground">{timeAgo(n.at, now)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Cmd = { id: string; label: string; hint: string; run: () => void };
function Palette({ open, onClose, s, now }: { open: boolean; onClose: () => void; s: State; now: number }) {
  const router = useRouter();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const go = useCallback((href: string) => () => router.push(href), [router]);
  const cmds = useMemo<Cmd[]>(() => {
    const pages = [...NAV, ...NAV2].map((n) => ({ id: n.href, label: `Go to ${n.label}`, hint: "Page", run: go(n.href) }));
    const actions: Cmd[] = [
      { id: "new", label: "Add invoices", hint: "Action", run: go("/app/upload/") },
      { id: "theme", label: "Toggle light / dark", hint: "Action", run: () => { const d = !document.documentElement.classList.contains("dark"); document.documentElement.classList.toggle("dark", d); try { localStorage.setItem("theme", d ? "dark" : "light"); } catch { /* */ } } },
      { id: "export", label: "Export to QuickBooks / Xero", hint: "Action", run: go("/app/exports/") },
      { id: "reset", label: "Reset demo data", hint: "Action", run: () => { if (can(me(s)?.role, "reset")) { resetDb(); router.push("/signin/"); } else toast("Only an Admin can reset the workspace.", { tone: "bad" }); } },
    ];
    const tickets = list(s).slice().sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)).map((t) => ({ id: `t-${t.id}`, label: `${t.id} · ${t.inv.vendor || t.docName} · ${t.inv.number}`, hint: `${t.status} · ${timeAgo(t.receivedAt, now)}`, run: go(`/app/invoices/?i=${t.id}`) }));
    return [...pages, ...actions, ...tickets];
  }, [s, go, router, toast, now]);
  const shown = useMemo(() => { const t = q.trim().toLowerCase(); return (t ? cmds.filter((c) => `${c.label} ${c.hint}`.toLowerCase().includes(t)) : cmds.slice(0, 14)).slice(0, 12); }, [cmds, q]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (open) { setQ(""); setI(0); setTimeout(() => inputRef.current?.focus(), 30); } }, [open]);
  const run = (c?: Cmd) => { if (!c) return; onClose(); c.run(); };
  return (
    <Dialog open={open} onClose={onClose} title="Command palette">
      <div role="combobox" aria-expanded="true" aria-haspopup="listbox" aria-controls="pal-list">
        <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} aria-label="Search pages, invoices and actions" aria-activedescendant={shown[i] ? `pal-${i}` : undefined}
          placeholder="Search pages, invoices, vendors…" className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(shown.length - 1, x + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(0, x - 1)); } else if (e.key === "Enter") run(shown[i]); }} />
      </div>
      <ul id="pal-list" role="listbox" aria-label="Results" className="mt-2 max-h-72 overflow-y-auto">
        {shown.length === 0 && <li className="p-3 text-sm text-muted-foreground">No match. Try an invoice id, a vendor or “settings”.</li>}
        {shown.map((c, n) => (
          <li key={c.id} id={`pal-${n}`} role="option" aria-selected={n === i} onMouseMove={() => setI(n)} onClick={() => run(c)}
            className={cn("flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-sm", n === i && "bg-muted")}>
            <span className="truncate">{c.label}</span><span className="shrink-0 text-xs text-muted-foreground">{c.hint}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
