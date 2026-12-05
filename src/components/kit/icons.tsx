import type { SVGProps } from "react";
const base = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export const SunIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
export const MoonIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /></svg>;
export const LockIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
export const GitHubIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.2a2.8 2.8 0 0 0-.8-2.2c2.7-.3 5.5-1.3 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.3 1.3a11.4 11.4 0 0 0-6 0C6.7 2.9 5.7 3.2 5.7 3.2a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.3 9.6c0 4.7 2.8 5.7 5.5 6A2.8 2.8 0 0 0 9 17.8V21" /></svg>;
/** Brand mark: an invoice page with ruled lines. */
export const Mark = (p: SVGProps<SVGSVGElement>) => <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden {...p}><rect width="32" height="32" rx="3" fill="var(--primary)" /><path d="M9 8h10l4 4v12H9z" fill="none" stroke="var(--primary-foreground)" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12.5 15h7M12.5 18.5h7M12.5 22h4" stroke="var(--primary-foreground)" strokeWidth="1.6" strokeLinecap="round" /></svg>;
export const CheckIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const FlagIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M6 21V4M6 5h11l-2 4 2 4H6" /></svg>;
export const DownloadIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>;
export const HeroArt = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 420 200" role="img" aria-label="Illustration: an invoice document is read into fields, two fields are flagged, and a checked row is approved for export" {...p}>
    <rect x="8" y="14" width="150" height="172" rx="10" fill="var(--card)" stroke="var(--border)" strokeWidth="1.5" />
    <rect x="24" y="32" width="70" height="8" rx="4" fill="var(--foreground)" opacity=".75" />
    {[58, 76, 94, 112].map((y) => <rect key={y} x="24" y={y} width={y % 36 === 4 ? 100 : 118} height="5" rx="2.5" fill="var(--muted-foreground)" opacity=".45" />)}
    <rect x="24" y="140" width="118" height="26" rx="6" fill="var(--accent)" opacity=".16" />
    <text x="34" y="158" fontSize="11" fontFamily="var(--font-plex-mono)" fill="var(--accent)">Total 1,220.00</text>
    <path d="M158 100h46" stroke="var(--primary)" strokeWidth="1.8" strokeDasharray="4 4" /><path d="M198 94l8 6-8 6" fill="none" stroke="var(--primary)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="212" y="14" width="200" height="172" rx="10" fill="var(--card)" stroke="var(--border)" strokeWidth="1.5" />
    {[["number", "NF-5521", 0], ["date", "2026-11-20", 0], ["subtotal", "1,180.00", 0], ["total", "1,220.00", 1], ["tax id", "found", 0]].map(([k, v, bad], n) => (
      <g key={k as string}><rect x="224" y={28 + n * 31} width="176" height="25" rx="6" fill={bad ? "var(--bad)" : "var(--muted)"} opacity={bad ? 0.16 : 1} />
        <text x="234" y={45 + n * 31} fontSize="10.5" fontFamily="var(--font-plex-mono)" fill="var(--muted-foreground)">{k as string}</text>
        <text x="390" y={45 + n * 31} textAnchor="end" fontSize="10.5" fontFamily="var(--font-plex-mono)" fill={bad ? "var(--bad)" : "var(--foreground)"}>{v as string}</text></g>
    ))}
  </svg>
);

const PATHS: Record<string, string> = {
  close: "M6 6l12 12M18 6L6 18",
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  inbox: "M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 13h5l1.5 3h5L16 13h5",
  book: "M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3",
  card: "M3 6h18v12H3zM3 10h18M7 15h3",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  bell: "M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8zM10 21a2 2 0 0 0 4 0",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5",
  plug: "M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  flask: "M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 14h9",
  plus: "M12 5v14M5 12h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M6 6l12 12M18 6L6 18",
  send: "M21 3L3 10.5l7 3L13 21zM10 13.5L21 3",
  refresh: "M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4",
  download: "M12 3v12M7 10l5 5 5-5M4 20h16",
  command: "M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z",
  menu: "M4 6h16M4 12h16M4 18h16",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  alert: "M12 3l10 18H2zM12 10v5M12 18v.5",
  chevron: "M9 6l6 6-6 6",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  edit: "M4 20l4-1 11-11-3-3L5 16zM14 6l3 3",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  key: "M15 8a4 4 0 1 1-1.2 2.8L4 21v-3l2-1v-2l2-1 3.8-3.8A4 4 0 0 1 15 8zM16.5 8.5h.01",
  filter: "M3 5h18l-7 8v6l-4 2v-8z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  chat: "M4 5h16v11H9l-5 4z",
  copy: "M8 8h12v12H8zM4 4h12v3M4 4v12h3",
  file:"M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  upload:"M12 16V4M7 9l5-5 5 5M4 20h16",
  building:"M4 21V4h10v17M14 9h6v12M7 8h4M7 12h4M7 16h4M2 21h20",
  receipt:"M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  tag:"M3 12V4h8l10 10-8 8zM7.5 8.5h.01",
  calendar:"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  logout: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
};
export const Icon = ({ name, size = 18, ...p }: { name: keyof typeof PATHS | string; size?: number } & SVGProps<SVGSVGElement>) => (
  <svg {...base} width={size} height={size} {...p}><path d={PATHS[name] ?? PATHS.home} /></svg>
);
