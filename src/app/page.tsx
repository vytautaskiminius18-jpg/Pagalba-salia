"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BigCard, Hero } from "@/components/Hero";
import { Swipe } from "@/components/Swipe";
import { Footer } from "@/components/Footer";
import { useApp } from "@/components/AppProvider";
import { tr } from "@/lib/i18n";
import { countVisit, readAdSource } from "@/lib/visits";

export default function Landing() {
  const { api, ready, userId, me } = useApp();
  const router = useRouter();
  const inApp = Boolean(userId && me);

  // A signed-in visitor (e.g. arriving from the email sign-in link) goes straight into the app:
  // to onboarding if the profile is not finished yet, otherwise to the home screen.
  useEffect(() => {
    if (ready && userId) router.replace(me ? "/namai" : "/pradzia");
  }, [ready, userId, me, router]);
  // Members are not counted, only people who are still deciding.
  useEffect(() => {
    if (!ready || userId) return;
    readAdSource();
    countVisit(api, "open");
  }, [api, ready, userId]);
  const go = (to: string) => (inApp ? to : `/prisijungti?next=${encodeURIComponent(to)}`);

  return (
    <div className="min-h-dvh">
      <main className="mx-auto max-w-2xl md:pt-6">
        <Hero
          img="/home/hero.jpg"
          alt={tr("Dvi rankos tiesiasi viena į kitą saulėtame kaime")}
          pos="50% 45%"
          tall
          lang
          kicker={tr("Pagalba šalia")}
          title={
            <>
              {tr("Kai reikia pagalbos,")} <span className="block text-poster-red">{tr("kaimynas visai šalia.")}</span>
            </>
          }
          sub={tr("Nemokama, be reklamų, duomenys neparduodami")}
        />

        <Swipe label={tr("Pagalba šalia")}>
          <BigCard href={go("/reikia")} tone="teal" img="/home/reikia.jpg" pos="12% 50%" title={tr("Man reikia pagalbos")} sub={tr("Parašykite, ko reikia")} />
          <BigCard href={go("/padeti")} tone="yellow" img="/home/padeti.jpg" pos="96% 50%" title={tr("Noriu padėti")} sub={tr("Pažiūrėkite, kam šalia reikia pagalbos")} />
          <BigCard href={go("/reikia?kam=kitam")} tone="red" img="/home/mama.jpg" pos="88% 50%" title={tr("Pagalba mamai ar močiutei")} sub={tr("Paprašykite už tą, kas pats negali.")} />
        </Swipe>

        <div className="mt-2 flex flex-col gap-5 px-4">
          <p className="rounded-[30px] bg-surface p-5 text-center text-[18px]">
            {tr("Jau esate narys?")}{" "}
            <Link href={inApp ? "/namai" : "/prisijungti"} className="inline-flex min-h-11 items-center font-extrabold text-brand underline">
              {inApp ? tr("Atidaryti") : tr("Prisijungti")}
            </Link>
          </p>

          <section className="rounded-[30px] bg-surface p-6" aria-labelledby="how">
            <h2 id="how" className="text-[27px] leading-tight font-black tracking-tight text-poster-navy">
              {tr("Kaip tai veikia")}
            </h2>
            <ol className="mt-4 grid gap-5">
              {[
                { t: tr("Parašykite, ko reikia"), d: tr("Trumpai, savais žodžiais."), c: "text-brand" },
                { t: tr("Kaimynai pamato"), d: tr("Žemėlapyje rodoma tik apytikslė vieta, ne jūsų namai."), c: "text-poster-red" },
                { t: tr("Kas nors ateina padėti"), d: tr("Adresą pamato tik tas, kurį patvirtinate."), c: "text-poster-navy" },
              ].map((x, i) => (
                <li key={x.t} className="grid grid-cols-[44px_1fr] items-start">
                  <span className={`text-[44px] leading-none font-black ${x.c}`} aria-hidden>
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-[21px] leading-tight font-extrabold">{x.t}</h3>
                    <p className="mt-1 text-[17px] text-muted">{x.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-[30px] bg-brand-soft p-6" aria-labelledby="safety">
            <h2 id="safety" className="text-[27px] leading-tight font-black tracking-tight text-poster-navy">
              {tr("Saugumas pirmiausia")}
            </h2>
            <p className="mt-2 text-[18px]">{tr("Jūsų adresas niekam nerodomas, kol pats nesutinkate")}. {tr("Kiekviename prašyme ir pokalbyje galite užblokuoti žmogų ar pranešti apie netinkamą elgesį. Pranešimus peržiūrime.")}</p>
            <Link href="/saugumas" className="mt-2 inline-flex min-h-11 items-center text-[18px] font-extrabold text-brand underline">
              {tr("Skaityti saugumo patarimus")}
            </Link>
          </section>

          <section className="rounded-[30px] bg-surface p-6" aria-labelledby="faq">
            <h2 id="faq" className="text-[27px] leading-tight font-black tracking-tight text-poster-navy">
              {tr("Dažni klausimai")}
            </h2>
            <div className="mt-2 divide-y divide-line">
            {[
              [tr("Ar tai kainuoja?"), tr("Ne. Programėlė nemokama ir be reklamų, tokia ir liks. Jei kaimynas nuperka produktų, už juos atsiskaitote pagal čekį.")],
              [tr("Kas matys mano adresą?"), tr("Niekas, kol pats nepatvirtinate padėjėjo. Tada adresą mato tik tas vienas žmogus. Kai pagalba baigta, tiksli vieta ištrinama.")],
              [tr("Ar reikia ką nors įsidiegti?"), tr("Ne. Atsidarykite svetainę telefone ir, jei norite, pasirinkite „Pridėti į pagrindinį ekraną“. Veiks kaip programėlė.")],
              [tr("Ar gali naudotis vaikai?"), tr("Nuo 14 metų, tik su tėvų ar globėjo sutikimu el. paštu. Jie gali tik padėti paprastais darbais, o ne prašyti pagalbos.")],
              [tr("Ką daryti nelaimės atveju?"), tr("Skambinkite 112. Ši programėlė skirta kasdienei kaimynų pagalbai, ne skubiai medicininei ar policijos pagalbai.")],
            ].map(([q, a]) => (
                <details key={q} className="group py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-[19px] leading-snug font-bold">
                    {q}
                    <span className="text-[26px] leading-none text-muted transition group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-2 text-[17px] text-muted">{a}</p>
                </details>
              ))}
            </div>
          </section>

          <Link href={go("/namai")} className="btn-primary btn-big">
            {tr("Pradėti")}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
