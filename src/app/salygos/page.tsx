import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/DocPage";
import { TERMS_VERSION } from "@/lib/constants";

export const metadata: Metadata = { title: "Naudojimo sąlygos" };

// DRAFT: needs legal review.
export default function TermsPage() {
  return (
    <DocPage title="Naudojimo sąlygos" updated={TERMS_VERSION} draft>
      <h2>1. Kas tai</h2>
      <p>
        „Pagalba šalia“ (toliau: programėlė) yra nemokama platforma, padedanti kaimynams susirasti vieniems kitus kasdienei pagalbai. Programėlę teikia
        [PAVADINIMAS, KODAS, ADRESAS]. Mes patys pagalbos neteikiame ir neįdarbiname padėjėjų: pagalba yra savanoriškas susitarimas tarp naudotojų.
      </p>

      <h2>2. Kas gali naudotis</h2>
      <ul>
        <li>Asmenys nuo 14 metų. 14–17 metų asmenims reikia tėvų ar globėjo sutikimo.</li>
        <li>Nepilnamečiai gali tik padėti paprastais darbais (nupirkti, atnešti) ir negali skelbti prašymų.</li>
        <li>Vienas žmogus turi vieną paskyrą ir nurodo teisingą gimimo datą.</li>
      </ul>

      <h2>3. Ką galima ir ko negalima</h2>
      <ul>
        <li>Skelbkite tik tikrus, konkrečius pagalbos prašymus. Tai ne skelbimų lenta: negalima pardavinėti, reklamuoti ar ieškoti darbuotojų.</li>
        <li>Negalima prašyti pinigų, asmens dokumentų, banko duomenų ar slaptažodžių.</li>
        <li>Negalima įžeidinėti, grasinti, diskriminuoti, persekioti ar kitaip kenkti.</li>
        <li>Negalima prašyti nepilnamečių ateiti į vidų, susitikti kitur ar bendrauti už programėlės ribų.</li>
        <li>Matytą adresą galima naudoti tik konkrečiai pagalbai suteikti.</li>
        <li>Skubios pagalbos atvejais skambinkite 112. Programėlė nėra skubios pagalbos tarnyba.</li>
      </ul>

      <h2>4. Pinigai ir atsiskaitymas</h2>
      <p>
        Programėlė nemokama. Jei padėjėjas perka prekes, prašytojas už jas atsiskaito pagal čekį. Atlygis už pagalbą nėra numatytas. Bet koks atsiskaitymas
        yra naudotojų tarpusavio reikalas.
      </p>

      <h2>5. Atsakomybė</h2>
      <p>
        [TEISININKUI: atsakomybės ribojimas, žala padedant, draudimas, vartotojų teisės.] Mes nekontroliuojame ir negarantuojame naudotojų elgesio, tačiau
        imamės priemonių saugumui: slepiame tikslią vietą, taikome amžiaus taisykles, nagrinėjame pranešimus ir galime sustabdyti paskyras.
      </p>

      <h2>6. Pranešimai ir moderavimas</h2>
      <p>
        Apie netinkamą turinį ar elgesį praneškite per „…“ meniu prie prašymo ar pokalbio. Pranešimus peržiūrime ir, jei reikia, pašaliname turinį arba
        laikinai ar visam laikui sustabdome paskyrą. Apie priimtą sprendimą informuojame ir nurodome priežastis. Sprendimą galima apskųsti parašius
        [EL. PAŠTAS].
      </p>

      <h2>7. Paskyros ištrynimas</h2>
      <p>Paskyrą galite bet kada ištrinti skiltyje „Mano“. Duomenų tvarkymas aprašytas <Link href="/privatumas">privatumo politikoje</Link>.</p>

      <h2>8. Pakeitimai ir taikoma teisė</h2>
      <p>
        Apie esminius sąlygų pakeitimus pranešime programėlėje. Taikoma Lietuvos Respublikos teisė. [TEISININKUI: ginčų sprendimas, vartotojų ginčų
        institucija.]
      </p>
    </DocPage>
  );
}
