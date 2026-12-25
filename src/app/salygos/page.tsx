import type { Metadata } from "next";
import { TermsContent } from "./TermsContent";

export const metadata: Metadata = { title: "Naudojimo sąlygos" };

export default function TermsPage() {
  return <TermsContent />;
}
