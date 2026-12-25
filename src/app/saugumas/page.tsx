import type { Metadata } from "next";
import { SafetyContent } from "./SafetyContent";

export const metadata: Metadata = { title: "Saugumo patarimai" };

export default function SafetyPage() {
  return <SafetyContent />;
}
