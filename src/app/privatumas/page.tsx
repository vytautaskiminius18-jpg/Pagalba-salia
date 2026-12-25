import type { Metadata } from "next";
import { PrivacyContent } from "./PrivacyContent";

export const metadata: Metadata = { title: "Privatumo politika" };

export default function PrivacyPage() {
  return <PrivacyContent />;
}
