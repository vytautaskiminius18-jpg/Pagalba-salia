import type { Metadata } from "next";
import { Presentation } from "./Presentation";

export const metadata: Metadata = {
  title: "Pristatymas",
  description: "Pažiūrėkite trumpą filmuką apie „Pagalba šalia“ ir atsidarykite programėlę vienu paspaudimu.",
  openGraph: {
    title: "Pagalba šalia – pažiūrėkite, kaip tai veikia",
    description: "Trumpas filmukas apie nemokamą pagalbos programėlę. Pabaigoje vienu paspaudimu ją atsidarysite.",
    images: [{ url: "/brand/og.jpg", width: 1200, height: 630, alt: "Pagalba šalia: dvi rankos tiesiasi viena į kitą" }],
  },
};

export default function PresentationPage() {
  return <Presentation />;
}
