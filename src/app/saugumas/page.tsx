import type { Metadata } from "next";
import { DocPage } from "@/components/DocPage";

export const metadata: Metadata = { title: "Saugumo patarimai" };

export default function SafetyPage() {
  return (
    <DocPage title="Saugumo patarimai">
      <p>Dauguma kaimynų nori tiesiog padėti. Šie paprasti įpročiai padeda, kad viskas visada baigtųsi gerai.</p>

      <h2>Kai prašote pagalbos</h2>
      <ul>
        <li>Prašymo tekste nerašykite adreso, telefono numerio ar kito asmeninio dalyko: jį mato visi netoliese.</li>
        <li>Adresą parašykite laukelyje „Adreso patikslinimas“. Jį pamatys tik tas, kuris sutiks padėti.</li>
        <li>Susitikite prie durų, laiptinėje ar kitoje viešoje vietoje. Į namus nekvieskite, jei nesijaučiate saugiai.</li>
        <li>Už pirkinius atsiskaitykite pagal čekį. Niekada nesiųskite pinigų iš anksto ir nesakykite banko kortelės duomenų.</li>
      </ul>

      <h2>Kai padedate</h2>
      <ul>
        <li>Pasakykite artimiesiems, kur einate.</li>
        <li>Pasilikite pirkinių čekį ir perduokite jį kartu su pirkiniais.</li>
        <li>Adresu, kurį pamatėte, nesidalykite ir nesinaudokite kitaip, tik šiai pagalbai.</li>
        <li>Jei kas nors atrodo įtartinai, galite bet kada atsisakyti. Tai visiškai normalu.</li>
      </ul>

      <h2>Jauniems padėjėjams (14–17 m.)</h2>
      <ul>
        <li>Prieš eidami <b>visada pasakykite tėvams</b>, kur ir kam padedate.</li>
        <li>
          <b>Į butą neikite.</b> Pagalbą palikite prie durų arba perduokite laiptinėje.
        </li>
        <li>Galite padėti tik paprastais darbais: nupirkti ir atnešti. Pokalbyje galima siųsti tik paruoštas žinutes.</li>
        <li>Savų pinigų neskolinkite. Jei kas nors prašo ko nors keisto, atsisakykite ir papasakokite tėvams.</li>
      </ul>

      <h2>Jei kas nors negerai</h2>
      <ul>
        <li>Kiekviename prašyme ir pokalbyje paspauskite „…“: galite pranešti apie problemą arba užblokuoti žmogų.</li>
        <li>Užblokuotas žmogus nebematys jūsų prašymų, o jūs jo.</li>
        <li>
          Jei gresia pavojus ar įvyko nusikaltimas, <b>skambinkite 112</b>.
        </li>
      </ul>

      <h2>Kaip saugome jūsų privatumą</h2>
      <ul>
        <li>Žemėlapyje kiti mato tik apytikslę sritį (~300 m), niekada ne jūsų namus.</li>
        <li>Tikslią vietą sužino tik sutikęs padėti žmogus ir tik kol padeda. Kai pagalba baigta, ji ištrinama.</li>
        <li>Jūsų el. paštas ir gimimo data niekam nerodomi.</li>
        <li>Prašymai savaime išnyksta po 3 dienų.</li>
      </ul>
    </DocPage>
  );
}
