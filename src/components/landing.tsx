"use client"; // On purpose: as a server tree this page arrives in lazy pieces, which intermittently broke hydration (React #418).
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
  ["How does it compare with Rossum, Nanonets or BILL?", "Those are real, trained, integrated products with accuracy at scale, ERP sync and compliance; this demo has none of that. What it shows is a clear split between extraction and checks, and a review flow you can try for free."],
  ["Where is my data?", "In your browser's local storage. Nothing is uploaded. Use “Reset demo data” in Settings to start over."],
];

export function Landing() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex items-center gap-2.5"><Mark /><span className="font-display text-lg font-semibold max-[359px]:sr-only">InvoiceDesk</span></Link>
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
        <section className="border-b border-foreground/80">
          <div className="mx-auto max-w-6xl px-4 pt-12 lg:pt-16">
            <p className="label !text-accent">Accounts payable for small firms · demo with sample data</p>
            <div className="mt-3 grid items-end gap-6 lg:grid-cols-[1.5fr_1fr]">
              <h1 className="font-display text-[2.6rem] font-extrabold leading-[0.98] sm:text-6xl lg:text-7xl">Every figure<br />traced to its<br /><span className="text-primary">source line.</span></h1>
              <div>
                <p className="text-lg text-muted-foreground">InvoiceDesk reads the invoice with AI, checks it with plain code for wrong totals, duplicates, missing tax IDs and PO mismatches, then waits for the right person to approve.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/signin/" className="inline-flex min-h-12 items-center rounded-lg bg-primary px-6 font-semibold text-primary-foreground hover:opacity-90">Open the live demo</Link>
                  <a href="#how" className="inline-flex min-h-12 items-center rounded-lg border border-foreground/60 px-6 font-semibold hover:bg-muted">See how it works</a>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">No sign-up, no key, no card. Opens a sample workspace for the fictional firm Hartwell &amp; Pryce LLP.</p>
              </div>
            </div>
            <Preview />
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="how-h">
          <h2 id="how-h" className="font-display text-3xl font-bold">From invoice to approved bill</h2>
          <ol className="banded mt-8 border-y-2 border-foreground/80">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="grid gap-x-6 gap-y-1 border-b border-border px-3 py-5 last:border-0 sm:grid-cols-[4rem_16rem_1fr] sm:items-baseline"><span className="num text-sm text-accent">0{i + 1}</span><h3 className="font-display text-xl font-bold">{t}</h3><p className="text-muted-foreground">{d}</p></li>
            ))}
          </ol>
        </section>

        <section className="bg-rail text-rail-fg" aria-labelledby="feat-h">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 id="feat-h" className="font-display text-3xl font-bold">What is inside</h2>
            <ul className="mt-8 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(([i, t, d]) => (
                <li key={t} className="border-t border-rail-dim/40 py-6"><span className="flex items-center gap-3"><Icon name={i} size={22} className="text-rail-dim" /><h3 className="font-display text-lg font-bold">{t}</h3></span><p className="mt-2 text-sm text-rail-dim">{d}</p></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="cmp-h">
          <h2 id="cmp-h" className="font-display text-3xl font-bold">Where it differs from typical invoice tools</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Based on public pricing and product pages of Rossum, Nanonets, Docsumo, Veryfi, Dext and BILL read on 1 Dec 2026, not independently tested. “Typical” means common, not universal. Those products have trained models, ERP sync and compliance that a demo cannot match.</p>
          <div className="relative mt-6">
            <table className="w-full border-collapse text-left text-sm max-sm:block">
              <caption className="sr-only">InvoiceDesk compared with typical invoice tools</caption>
              <thead className="max-sm:sr-only"><tr className="border-b border-border text-muted-foreground"><th scope="col" className="py-3 pr-4 font-medium">Question</th><th scope="col" className="py-3 pr-4 font-medium text-primary">InvoiceDesk</th><th scope="col" className="py-3 font-medium">Typical invoice tool</th></tr></thead>
              <tbody className="max-sm:block">{ROWS.map((r) => <tr key={r[0]} className="border-b border-border/70 max-sm:block max-sm:py-3"><th scope="row" className="py-3 pr-4 font-medium max-sm:block max-sm:py-0 max-sm:text-base">{r[0]}</th><td className="py-3 pr-4 max-sm:block max-sm:py-1"><span aria-hidden className="label block !text-primary sm:hidden">InvoiceDesk</span>{r[1]}</td><td className="py-3 text-muted-foreground max-sm:block max-sm:py-1"><span aria-hidden className="label block sm:hidden">Typical tool</span>{r[2]}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section id="pricing" className="border-y border-border bg-sidebar" aria-labelledby="price-h">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 id="price-h" className="font-display text-3xl font-bold">Flat plans, no per-invoice fees</h2>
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
          <h2 id="faq-h" className="font-display text-3xl font-bold">Questions</h2>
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

/** Static product picture: an invoice sheet with the checks written in its margin. Described in text for screen readers. */
function Preview() {
  const line = (k: string, v: React.ReactNode) => <div className="grid grid-cols-[6.5rem_1fr] gap-2 sm:grid-cols-[10rem_1fr]"><span className="text-muted-foreground">{k}</span><span>{v}</span></div>;
  const hl = (v: string, low?: boolean, delay = 0) => <mark className="hl" data-low={low} style={{ animationDelay: `${300 + delay}ms` }}>{v}</mark>;
  return (
    <figure className="mt-10 grid items-end gap-x-6 lg:grid-cols-[1.5fr_1fr]">
      <figcaption className="sr-only">Sample invoice from Meridian Print Works with the found fields highlighted. One check flags a missing tax ID and the bill is held for approval.</figcaption>
      <div aria-hidden className="sheet border border-b-0 border-border">
        <div className="perf" />
        <div className="greenbar px-4 pb-6 font-mono text-[12.5px] leading-[34px] sm:px-8">
          <div className="flex items-center justify-between gap-3 border-b border-foreground/70"><span className="font-sans text-lg font-bold">Meridian Print Works Ltd</span><span className="label hidden sm:block">Sample</span></div>
          {line("Invoice No", hl("MP-5521", false, 0))}
          {line("Due Date", hl("18 Dec 2026", false, 160))}
          {line("Tax ID", hl("not found", true, 320))}
          {line("Subtotal", "640.00")}
          {line("VAT 20%", "128.00")}
          {line("Total", hl("768.00", false, 480))}
          <div className="mt-3 flex justify-end overflow-x-clip py-1 pr-2"><span className="stamp bg-card text-bad" style={{ animationDelay: "900ms" }}>Hold · 1 flag</span></div>
        </div>
      </div>
      <ol aria-hidden className="space-y-0 self-stretch border-t-2 border-foreground/80 lg:mt-4">
        {([["ok", "Totals add up", "640.00 + 128.00 = 768.00"], ["bad", "No tax ID on the invoice", "Needed to reclaim tax. A written reason is required."], ["ok", "Not a duplicate", "No booked bill shares this vendor and number."], ["ok", "Routed to a clerk", "Under the sample $2,000 approval limit."]] as const).map(([tone, t, d], i) => (
          <li key={t} className="lift flex gap-3 border-b border-border py-4" style={{ animationDelay: `${500 + i * 130}ms` }}>
            <span className={`flex size-7 shrink-0 items-center justify-center border-2 ${tone === "ok" ? "border-ok text-ok" : "border-bad bg-bad-bg text-bad"}`}><Icon name={tone === "ok" ? "check" : "close"} size={15} /></span>
            <span><span className="block font-semibold">{t}</span><span className="block text-sm text-muted-foreground">{d}</span></span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
