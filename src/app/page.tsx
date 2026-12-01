import { SiteShell } from "@/components/kit/site-shell";
import { InvoiceDesk } from "@/components/invoicedesk";

export default function Home() {
  return (
    <SiteShell name="InvoiceDesk AI" tagline="Invoice checks with human approval · portfolio demo" repo="https://github.com/akshay-official-me/invoicedesk-ai">
      <InvoiceDesk />
    </SiteShell>
  );
}
