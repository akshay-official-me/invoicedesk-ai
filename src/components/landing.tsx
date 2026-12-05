import Link from "next/link";
import { Icon, Mark, GitHubIcon } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { PLANS } from "@/lib/plans";

const STEPS = [
  ["Reads the invoice", "Pulls vendor, number, dates, PO, tax ID, lines and totals, and shows where each came from in the source."],
  ["Checks it in code", "Totals, tax maths, duplicates, tax IDs and PO matches are plain, testable rules. The model never decides."],
  ["Routes by amount", "Clerks approve up to a limit; bigger invoices wait for a Controller. Flagged invoices need a written reason."],
  ["Exports and records", "QuickBooks-style or Xero-style CSV, with every edit and decision in the audit log."],
] as const;
const FEATURES = [
  ["inbox", "A real review queue", "Saved views, search, sort, filters, bulk approve, reject, assign and export, and keyboard shortcuts."],
  ["shield", "Checks you can read", "Every rule that fired is listed with its reason. PO matching is 2-way and says so."],
  ["flask", "Source highlights and confidence", "Click-free comparison: fields are highlighted in the source, and low-confidence ones are marked “check”."],
  ["chart", "Analytics from your own invoices", "Spend by vendor and account, flag reasons, turnaround and an editable hours-saved estimate."],
  ["users", "Roles and an audit trail", "Controller, AP clerk, Auditor and Viewer, with an approval limit. Every edit and decision records who and when."],
  ["key", "Bring your own model key", "Runs free in a labelled rule-based demo mode, or extracts with OpenAI, Anthropic or Gemini using your key."],
] as const;
const ROWS = [
  ["Which part is AI", "Extraction only. Checks are plain code", "Often unclear where the model stops"],
  ["See the rules that fired", "Listed on every invoice with the reason", "Not described on the public pages we read"],
  ["Try it first", "Free demo, no key, no sign-up", "Quote, trial or gated sandbox"],
  ["Pricing", "Flat sample plans, no per-invoice fees", "Annual contracts or per-document pricing"],
];
const FAQS = [
  ["Is this a real product?", "It is a portfolio demo built by Akshay Kumar. The firm, client, vendors and numbers are made up. Nothing is sent to a ledger, no emails go out and no money moves."],
  ["Does it call an AI model?", "By default no: demo mode uses a rule-based parser for labelled text and CSV and says so on screen. It is not OCR and does not read PDFs or scans. Add your own OpenAI, Anthropic or Gemini key to extract with a model; the key stays in memory only."],
  ["How does it compare with Rossum, Nanonets or BILL?", "Those are real, trained, integrated products with accuracy at scale, ERP sync and compliance; this demo has none of that. What it shows is a clear split between extraction and checks, and a review flow you can try for free. Competitor notes, with unverified items marked, are in research/COMPETITORS.md in the repo."],
  ["Where is my data?", "In your browser's local storage. Nothing is uploaded. Use “Reset demo data” in Settings to start over."],
];

export function Landing() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex items-center gap-2.5"><Mark /><span className="font-display text-lg font-semibold">InvoiceDesk</span></Link>
          <nav aria-label="Site" className="flex items-center gap-1 text-sm">
            <a href="#how" className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-muted sm:inline-flex">How it works</a>
            <a href="#pricing" className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-muted sm:inline-flex">Pricing</a>
            <a href="https://github.com/akshay-official-me/invoicedesk-ai" target="_blank" rel="noopener noreferrer" aria-label="GitHub repository" className="hidden sm:inline-flex min-h-11 items-center gap-2 rounded-lg px-3 hover:bg-muted"><GitHubIcon /><span className="hidden sm:inline">GitHub</span></a>
            <ThemeToggle />
            <Link href="/signin/" className="ml-1 inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-primary px-3 sm:px-4 font-medium text-primary-foreground hover:opacity-90">Open demo</Link>
          </nav>
        </div>
      </header>
      <main id="main">
        <section className="paper border-b border-border">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-accent">Accounts payable for small firms · demo with sample data</p>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.1] sm:text-5xl">Read the invoice with AI. Check it with code. Approve it yourself.</h1>
              <p className="mt-4 max-w-xl text-lg text-muted-foreground">InvoiceDesk extracts the fields, shows where each came from, runs transparent checks for wrong totals, duplicates, missing tax IDs and PO mismatches, and waits for the right person to approve.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/signin/" className="inline-flex min-h-12 items-center rounded-lg bg-primary px-6 font-medium text-primary-foreground hover:opacity-90">Open the live demo</Link>
                <a href="#how" className="inline-flex min-h-12 items-center rounded-lg border border-border bg-card px-6 font-medium hover:bg-muted">See how it works</a>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">No sign-up, no key, no card. Opens a sample workspace for the fictional firm Hartwell &amp; Pryce LLP.</p>
            </div>
            <Preview />
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="how-h">
          <h2 id="how-h" className="font-display text-3xl font-semibold">From invoice to approved bill</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="rounded-xl border border-border bg-card p-5"><span className="font-mono text-xs text-accent">0{i + 1}</span><h3 className="mt-2 font-display text-lg font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></li>
            ))}
          </ol>
        </section>

        <section className="border-y border-border bg-sidebar" aria-labelledby="feat-h">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 id="feat-h" className="font-display text-3xl font-semibold">What is inside</h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(([i, t, d]) => (
                <li key={t} className="rounded-xl border border-border bg-card p-5"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/12 text-primary"><Icon name={i} /></span><h3 className="mt-3 font-display text-lg font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="cmp-h">
          <h2 id="cmp-h" className="font-display text-3xl font-semibold">Where it differs from typical invoice tools</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Based on public pricing and product pages of Rossum, Nanonets, Docsumo, Veryfi, Dext and BILL read on 1 Dec 2026 (see research/COMPETITORS.md; unverified points are marked there). “Typical” means common, not universal. Those products have trained models, ERP sync and compliance that a demo cannot match.</p>
          <div className="relative mt-6 overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison table, scrollable">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <caption className="sr-only">InvoiceDesk compared with typical invoice tools</caption>
              <thead><tr className="border-b border-border text-muted-foreground"><th scope="col" className="py-3 pr-4 font-medium">Question</th><th scope="col" className="py-3 pr-4 font-medium text-primary">InvoiceDesk</th><th scope="col" className="py-3 font-medium">Typical invoice tool</th></tr></thead>
              <tbody>{ROWS.map((r) => <tr key={r[0]} className="border-b border-border/70"><th scope="row" className="py-3 pr-4 font-medium">{r[0]}</th><td className="py-3 pr-4">{r[1]}</td><td className="py-3 text-muted-foreground">{r[2]}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section id="pricing" className="border-y border-border bg-sidebar" aria-labelledby="price-h">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 id="price-h" className="font-display text-3xl font-semibold">Flat plans, no per-invoice fees</h2>
            <p className="mt-2 text-sm text-muted-foreground">Invented sample pricing for the demo. Nothing can be bought here.</p>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {PLANS.map((p) => (
                <li key={p.id} className={`rounded-xl border bg-card p-6 ${p.id === "growth" ? "border-primary" : "border-border"}`}>
                  <h3 className="font-display text-xl font-semibold">{p.name}</h3><p className="mt-1 text-sm text-muted-foreground">{p.blurb}</p>
                  <p className="tnum mt-4 font-display text-4xl font-semibold">${p.price}<span className="text-base font-normal text-muted-foreground"> / month</span></p>
                  <ul className="mt-4 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-ok" />{f}</li>)}</ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16" aria-labelledby="faq-h">
          <h2 id="faq-h" className="font-display text-3xl font-semibold">Questions</h2>
          <div className="mt-6 divide-y divide-border rounded-xl border border-border bg-card">
            {FAQS.map(([q, a]) => <details key={q} className="group p-4"><summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-medium">{q}<Icon name="chevron" size={16} className="shrink-0 transition-transform group-open:rotate-90" /></summary><p className="pb-2 text-sm text-muted-foreground">{a}</p></details>)}
          </div>
          <div className="mt-10 text-center"><Link href="/signin/" className="inline-flex min-h-12 items-center rounded-lg bg-primary px-6 font-medium text-primary-foreground hover:opacity-90">Open the live demo</Link></div>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        Portfolio demo built by Akshay Kumar, available for freelance AI and full-stack projects. MIT licence. Sample data only; not a real service.
      </footer>
    </>
  );
}

/** Static product preview drawn in HTML so it follows the theme. Decorative. */
function Preview() {
  return (
    <div aria-hidden className="rounded-2xl border border-border bg-card p-3 shadow-lg">
      <div className="flex items-center gap-1.5 border-b border-border px-1 pb-2"><span className="h-2.5 w-2.5 rounded-full bg-bad/60" /><span className="h-2.5 w-2.5 rounded-full bg-warn/60" /><span className="h-2.5 w-2.5 rounded-full bg-ok/60" /><span className="ml-2 font-mono text-[11px] text-muted-foreground">InvoiceDesk · INV-032</span></div>
      <div className="grid grid-cols-[1.1fr_1fr] gap-3 pt-3 text-xs">
        <pre className="whitespace-pre-wrap rounded-lg bg-muted p-2.5 font-mono text-[11px] leading-relaxed">Meridian Print Works Ltd{"\n"}Invoice No: <mark className="rounded text-foreground bg-primary/20 px-0.5">MP-5521</mark>{"\n"}Due Date: <mark className="rounded text-foreground bg-primary/20 px-0.5">2026-12-18</mark>{"\n"}Subtotal: 640.00{"\n"}VAT 20%: 128.00{"\n"}Total: <mark className="rounded text-foreground bg-primary/20 px-0.5">760.00</mark></pre>
        <div className="space-y-2">
          <div className="rounded-lg border border-border p-2.5"><p className="font-medium">Total <span className="float-right rounded-full bg-ok-bg px-2 py-0.5 text-[11px] text-ok">97%</span></p><p className="mt-1 font-medium">Tax ID <span className="float-right rounded-full bg-warn-bg px-2 py-0.5 text-[11px] text-warn">missing</span></p></div>
          <div className="rounded-lg border border-border p-2.5"><p className="font-medium">1 flag</p><p className="mt-0.5 text-muted-foreground">No tax ID on the invoice: needed to reclaim tax.</p></div>
          <div className="flex gap-2"><span className="rounded-lg bg-primary px-3 py-1.5 font-medium text-primary-foreground">Approve with note</span><span className="rounded-lg border border-border px-3 py-1.5">Reject</span></div>
        </div>
      </div>
    </div>
  );
}
