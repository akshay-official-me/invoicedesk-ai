import { Suspense } from "react";
import { QueuePage } from "@/components/app/queue";
export const metadata = { title: "Invoices · InvoiceDesk AI demo" };
export default function Page() { return <Suspense fallback={null}><QueuePage /></Suspense>; }
