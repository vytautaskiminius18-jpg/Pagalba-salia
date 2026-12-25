"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BellRing, EyeOff, Flag, HandHeart, HeartHandshake, Lock, MapPin, MessageCircle, ShieldCheck, UsersRound } from "lucide-react";
import { TopBar } from "@/components/AppShell";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProvider";
import { AreaMap } from "@/components/AreaMap";
import { DEFAULT_CENTER } from "@/lib/constants";
import { CategoryTag, UrgencyTag } from "@/components/ui";
import { tr } from "@/lib/i18n";

const HERO_AREAS = [
  { id: "a", at: { lat: DEFAULT_CENTER.lat - 0.004, lng: DEFAULT_CENTER.lng + 0.006 }, urgent: true },
  { id: "b", at: { lat: DEFAULT_CENTER.lat + 0.006, lng: DEFAULT_CENTER.lng - 0.008 }, urgent: false },
  { id: "c", at: { lat: DEFAULT_CENTER.lat - 0.009, lng: DEFAULT_CENTER.lng - 0.004 }, urgent: false },
];

export default function Landing() {
  const { ready, userId, me } = useApp();
  const router = useRouter();
  const inApp = Boolean(userId && me);

  // A signed-in visitor (e.g. arriving from the email sign-in link) goes straight into the app:
  // to onboarding if the profile is not finished yet, otherwise to the home screen.
  useEffect(() => {
    if (ready && userId) router.replace(me ? "/namai" : "/pradzia");
  }, [ready, userId, me, router]);
  const go = (to: string) => (inApp ? to : `/prisijungti?next=${encodeURIComponent(to)}`);

  return (
    <div className="min-h-dvh">
      <TopBar>
        <Link href={inApp ? "/namai" : "/prisijungti"} className="btn-secondary min-h-11 px-4 py-2 text-[16px]">
          {inApp ? tr("Atidaryti") : tr("Prisijungti")}
        </Link>
      </TopBar>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-5xl items-center gap-10 px-4 pt-10 pb-6 md:grid-cols-[1.1fr_1fr] md:px-6 md:pt-16">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1.5 text-[14px] font-semibold text-brand">
              <HeartHandshake size={16} aria-hidden />{" "}{tr("Kaimynai padeda kaimynams")}
            </p>
            <h1 className="text-[38px] leading-[1.08] font-extrabold tracking-tight md:text-[54px]">
              {tr("Kai reikia pagalbos,")}{" "}<span className="text-brand">{tr("kaimynas visai šalia.")}</span>
            </h1>
            <p className="mt-5 max-w-xl text-[19px] leading-relaxed text-muted">
              {tr("Pagalba draugams, kaimynams ir visiems, kuriems jos reikia: nuo prekių pristatymo iš parduotuvės ar vaistinės iki langų valymo, akumuliatoriaus pakrovimo žiemą ar pavežimo į miestą. Parašykite, ko reikia, o žmonės netoliese pamatys ir galės padėti.")}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={go("/reikia")} className="btn-primary px-7 text-[18px]">
                {tr("Man reikia pagalbos")}{" "}<ArrowRight size={20} aria-hidden />
              </Link>
              <Link href={go("/padeti")} className="btn-secondary px-7 text-[18px]">
                {tr("Noriu padėti")}
              </Link>
            </div>
            <ul className="mt-8 grid gap-2.5 text-[16px] text-muted">
              <li className="flex items-center gap-2.5">
                <EyeOff size={19} className="text-brand" aria-hidden />{" "}{tr("Jūsų adresas niekam nerodomas, kol pats nesutinkate")}
              </li>
              <li className="flex items-center gap-2.5">
                <Lock size={19} className="text-brand" aria-hidden />{" "}{tr("Nemokama, be reklamų, duomenys neparduodami")}
              </li>
            </ul>
          </div>

          {/* Product glimpse */}
          <div className="relative mx-auto w-full max-w-md" aria-hidden>
            <div className="absolute -inset-6 -z-10 rounded-[48px] bg-gradient-to-br from-brand-soft via-transparent to-urgent-soft opacity-80 blur-2xl" />
            <div className="card p-3">
              <AreaMap center={DEFAULT_CENTER} areas={HERO_AREAS} selected="a" label={tr("Pavyzdinis žemėlapis")} />
            </div>
            <div className="card absolute -bottom-8 -left-2 w-[88%] p-4 shadow-xl sm:-left-8">
              <div className="flex flex-wrap gap-2">
                <UrgencyTag u="now" />
                <CategoryTag c="shop" />
              </div>
              <p className="mt-2 text-[16px] leading-snug">{tr("Susilaužiau koją, prireikė duonos ir pieno iš parduotuvės.")}</p>
              <div className="mt-3 flex items-center justify-between text-[14px] text-muted">
                <span>{tr("Ona · ~1,7 km")}</span>
                <span className="rounded-full bg-brand px-3.5 py-1.5 font-semibold text-on-brand">{tr("Galiu padėti")}</span>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-5xl px-4 pt-20 md:px-6" aria-labelledby="how">
          <h2 id="how" className="text-[28px] font-bold tracking-tight md:text-[34px]">
            {tr("Kaip tai veikia")}
          </h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              { icon: MessageCircle, t: tr("Parašykite, ko reikia"), d: tr("Trumpai, savais žodžiais. Pasirinkite, kaip skubiai ir kaip toli ieškoti. Kaime galima ieškoti ir toliau.") },
              { icon: BellRing, t: tr("Kaimynai pamato"), d: tr("Prašymą mato tik žmonės toje srityje. Žemėlapyje rodoma tik apytikslė vieta, ne jūsų namai.") },
              { icon: HandHeart, t: tr("Kas nors ateina padėti"), d: tr("Pasikalbate programėlėje. Kai patvirtinate kaimyną, tik jis pamato adresą. Po to padėkojate.") },
            ].map((s, i) => (
              <li key={s.t} className="card">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft text-brand">
                    <s.icon size={22} aria-hidden />
                  </span>
                  <span className="text-[14px] font-bold text-muted">{tr("{n} žingsnis", { n: i + 1 })}</span>
                </div>
                <h3 className="mt-4 text-[20px] font-bold">{s.t}</h3>
                <p className="mt-1.5 text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Safety */}
        <section className="mx-auto max-w-5xl px-4 pt-20 md:px-6" aria-labelledby="safety">
          <div className="overflow-hidden rounded-[32px] bg-ink p-7 text-bg md:p-12">
            <div className="flex items-center gap-3">
              <ShieldCheck size={30} className="text-brand" aria-hidden />
              <h2 id="safety" className="text-[28px] font-bold tracking-tight md:text-[34px]">
                {tr("Saugumas pirmiausia")}
              </h2>
            </div>
            <div className="mt-8 grid gap-7 md:grid-cols-2">
              {[
                { icon: MapPin, t: tr("Adresas paslėptas"), d: tr("Kiti mato tik apytikslę ~300 m sritį. Tikslią vietą sužino tik tas, kurį jūs patvirtinote, ir tik kol padeda.") },
                { icon: UsersRound, t: tr("Tik jūsų kaimynystė"), d: tr("Prašymas rodomas tik tiems, kurie yra jūsų pasirinktu atstumu. Po 3 dienų jis savaime išnyksta.") },
                { icon: Flag, t: tr("Užblokuoti ir pranešti"), d: tr("Kiekviename prašyme ir pokalbyje galite užblokuoti žmogų ar pranešti apie netinkamą elgesį. Pranešimus peržiūrime.") },
                { icon: HeartHandshake, t: tr("Jauniems padėjėjams papildoma apsauga"), d: tr("Nuo 14 m. su tėvų sutikimu. Tik paprasti darbai, tik iš anksto parašytos žinutės, pagalba paliekama prie durų.") },
              ].map((s) => (
                <div key={s.t} className="flex gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-brand">
                    <s.icon size={22} aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-[19px] font-bold">{s.t}</h3>
                    <p className="mt-1 text-bg/75">{s.d}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/saugumas" className="mt-9 inline-flex items-center gap-2 font-semibold text-brand hover:underline">
              {tr("Skaityti saugumo patarimus")}{" "}<ArrowRight size={18} aria-hidden />
            </Link>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl px-4 pt-20 md:px-6" aria-labelledby="faq">
          <h2 id="faq" className="text-[28px] font-bold tracking-tight md:text-[34px]">
            {tr("Dažni klausimai")}
          </h2>
          <div className="mt-6 divide-y divide-line rounded-3xl border border-line bg-surface">
            {[
              [tr("Ar tai kainuoja?"), tr("Ne. Programėlė nemokama ir be reklamų, tokia ir liks. Jei kaimynas nuperka produktų, už juos atsiskaitote pagal čekį.")],
              [tr("Kas matys mano adresą?"), tr("Niekas, kol pats nepatvirtinate padėjėjo. Tada adresą mato tik tas vienas žmogus. Kai pagalba baigta, tiksli vieta ištrinama.")],
              [tr("Ar reikia ką nors įsidiegti?"), tr("Ne. Atsidarykite svetainę telefone ir, jei norite, pasirinkite „Pridėti į pagrindinį ekraną“. Veiks kaip programėlė.")],
              [tr("Ar gali naudotis vaikai?"), tr("Nuo 14 metų, tik su tėvų ar globėjo sutikimu el. paštu. Jie gali tik padėti paprastais darbais, o ne prašyti pagalbos.")],
              [tr("Ką daryti nelaimės atveju?"), tr("Skambinkite 112. Ši programėlė skirta kasdienei kaimynų pagalbai, ne skubiai medicininei ar policijos pagalbai.")],
            ].map(([q, a]) => (
              <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[18px] font-semibold">
                  {q}
                  <span className="text-[24px] leading-none text-muted transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-muted">{a}</p>
              </details>
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link href={go("/namai")} className="btn-primary px-8 text-[18px]">
              {tr("Pradėti")}{" "}<ArrowRight size={20} aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
