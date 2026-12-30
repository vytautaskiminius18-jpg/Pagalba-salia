import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ads from "@/lib/ads.json";
import { OpenApp } from "./OpenApp";

// One page per ad: Facebook reads its preview card (picture and title) from here, and a tap on the card
// opens the app. The redirect runs in the browser, because a server redirect would hide the card's tags.
// New ad = public/reklama/<slug>.jpg (1200x630) + an entry in src/lib/ads.json.
type Props = { params: Promise<{ slug: string }> };

const find = (slug: string) => ads.find((a) => a.slug === slug);

export function generateStaticParams() {
  return ads.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ad = find((await params).slug);
  if (!ad) return {};
  const image = `/reklama/${ad.slug}.jpg`;
  return {
    title: ad.title,
    description: ad.description,
    robots: { index: false },
    openGraph: {
      type: "website",
      locale: "lt_LT",
      siteName: "Pagalba šalia",
      url: `/r/${ad.slug}`,
      title: ad.title,
      description: ad.description,
      images: [{ url: image, width: 1200, height: 630, alt: ad.alt }],
    },
    twitter: { card: "summary_large_image", title: ad.title, description: ad.description, images: [image] },
  };
}

export default async function AdPage({ params }: Props) {
  const ad = find((await params).slug);
  if (!ad) redirect("/");
  return <OpenApp slug={ad.slug} image={`/reklama/${ad.slug}.jpg`} alt={ad.alt} />;
}
