import { Suspense } from "react";
import { SignIn } from "@/components/app/signin";
export const metadata = { title: "Sign in · InvoiceDesk AI demo" };
export default function Page() { return <Suspense fallback={null}><SignIn /></Suspense>; }
