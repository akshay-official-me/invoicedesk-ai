import { Suspense } from "react";
import { ExportsPage } from "@/components/app/pages/exports";
export const metadata = { title: "Exports · InvoiceDesk AI demo" };
export default function Page() { return <Suspense fallback={null}><ExportsPage /></Suspense>; }
