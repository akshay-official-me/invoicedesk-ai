import type { SVGProps } from "react";
const base = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export const SunIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
export const MoonIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /></svg>;
export const LockIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
export const GitHubIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.2a2.8 2.8 0 0 0-.8-2.2c2.7-.3 5.5-1.3 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.3 1.3a11.4 11.4 0 0 0-6 0C6.7 2.9 5.7 3.2 5.7 3.2a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.3 9.6c0 4.7 2.8 5.7 5.5 6A2.8 2.8 0 0 0 9 17.8V21" /></svg>;
/** Brand mark: an invoice page with ruled lines. */
export const Mark = (p: SVGProps<SVGSVGElement>) => <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden {...p}><rect width="32" height="32" rx="8" fill="var(--primary)" /><path d="M9 8h10l4 4v12H9z" fill="none" stroke="var(--primary-foreground)" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12.5 15h7M12.5 18.5h7M12.5 22h4" stroke="var(--primary-foreground)" strokeWidth="1.6" strokeLinecap="round" /></svg>;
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
