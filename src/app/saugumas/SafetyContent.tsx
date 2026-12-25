"use client";

import { DocPage } from "@/components/DocPage";
import { tr } from "@/lib/i18n";

export function SafetyContent() {
  return (
    <DocPage title={tr("Saugumo patarimai")}>
      <p>{tr("Dauguma kaimynų nori tiesiog padėti. Šie paprasti įpročiai padeda, kad viskas visada baigtųsi gerai.")}</p>

      <h2>{tr("Kai prašote pagalbos")}</h2>
      <ul>
        <li>{tr("Prašymo tekste nerašykite adreso, telefono numerio ar kito asmeninio dalyko: jį mato visi netoliese.")}</li>
        <li>{tr("Adresą parašykite laukelyje „Adreso patikslinimas“. Jį pamatys tik tas, kuris sutiks padėti.")}</li>
        <li>{tr("Susitikite prie durų, laiptinėje ar kitoje viešoje vietoje. Į namus nekvieskite, jei nesijaučiate saugiai.")}</li>
        <li>{tr("Už pirkinius atsiskaitykite pagal čekį. Niekada nesiųskite pinigų iš anksto ir nesakykite banko kortelės duomenų.")}</li>
      </ul>

      <h2>{tr("Kai padedate")}</h2>
      <ul>
        <li>{tr("Pasakykite artimiesiems, kur einate.")}</li>
        <li>{tr("Pasilikite pirkinių čekį ir perduokite jį kartu su pirkiniais.")}</li>
        <li>{tr("Adresu, kurį pamatėte, nesidalykite ir nesinaudokite kitaip, tik šiai pagalbai.")}</li>
        <li>{tr("Jei kas nors atrodo įtartinai, galite bet kada atsisakyti. Tai visiškai normalu.")}</li>
      </ul>

      <h2>{tr("Jauniems padėjėjams (14–17 m.)")}</h2>
      <ul>
        <li>{tr("Prieš eidami")}{" "}<b>{tr("visada pasakykite tėvams")}</b>{tr(", kur ir kam padedate.")}</li>
        <li>
          <b>{tr("Į butą neikite.")}</b>{" "}{tr("Pagalbą palikite prie durų arba perduokite laiptinėje.")}
        </li>
        <li>{tr("Galite padėti tik paprastais darbais: nupirkti ir atnešti. Pokalbyje galima siųsti tik paruoštas žinutes.")}</li>
        <li>{tr("Savų pinigų neskolinkite. Jei kas nors prašo ko nors keisto, atsisakykite ir papasakokite tėvams.")}</li>
      </ul>

      <h2>{tr("Jei kas nors negerai")}</h2>
      <ul>
        <li>{tr("Kiekviename prašyme ir pokalbyje paspauskite „…“: galite pranešti apie problemą arba užblokuoti žmogų.")}</li>
        <li>{tr("Užblokuotas žmogus nebematys jūsų prašymų, o jūs jo.")}</li>
        <li>
          {tr("Jei gresia pavojus ar įvyko nusikaltimas,")}{" "}<b>{tr("skambinkite 112")}</b>.
        </li>
      </ul>

      <h2>{tr("Kaip saugome jūsų privatumą")}</h2>
      <ul>
        <li>{tr("Žemėlapyje kiti mato tik apytikslę sritį (~300 m), niekada ne jūsų namus.")}</li>
        <li>{tr("Tikslią vietą sužino tik sutikęs padėti žmogus ir tik kol padeda. Kai pagalba baigta, ji ištrinama.")}</li>
        <li>{tr("Jūsų el. paštas ir gimimo data niekam nerodomi.")}</li>
        <li>{tr("Prašymai savaime išnyksta po 3 dienų.")}</li>
      </ul>
    </DocPage>
  );
}
