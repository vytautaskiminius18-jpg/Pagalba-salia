import type { Metadata } from "next";
import { DocPage } from "@/components/DocPage";
import { PRIVACY_VERSION } from "@/lib/constants";

export const metadata: Metadata = { title: "Privatumo politika" };

// DRAFT: needs legal review. It describes what the code and supabase/schema.sql actually do.
export default function PrivacyPage() {
  return (
    <DocPage title="Privatumo politika" updated={PRIVACY_VERSION} draft>
      <h2>1. Kas tvarko jūsų duomenis</h2>
      <p>
        Duomenų valdytojas: [ĮMONĖS / ASMENS PAVADINIMAS], kodas [KODAS], adresas [ADRESAS], el. paštas [EL. PAŠTAS]. Dėl duomenų apsaugos klausimų rašykite
        [DUOMENŲ APSAUGOS KONTAKTAS].
      </p>

      <h2>2. Kokius duomenis renkame ir kodėl</h2>
      <div className="-mx-4 overflow-x-auto px-4">
      <table className="min-w-[560px] text-[15px]">
        <thead>
          <tr>
            <th>Duomenys</th>
            <th>Kam naudojame</th>
            <th>Teisinis pagrindas</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>El. pašto adresas</td>
            <td>Prisijungimui (vienkartinis kodas). Kitiems nerodomas.</td>
            <td>Sutarties vykdymas (BDAR 6 str. 1 d. b p.)</td>
          </tr>
          <tr>
            <td>Vardas, pasirinkti įgūdžiai</td>
            <td>Rodomi žmonėms, su kuriais jus sieja prašymas.</td>
            <td>Sutarties vykdymas</td>
          </tr>
          <tr>
            <td>Avataras (jei susikuriate)</td>
            <td>Pieštas, be nuotraukos. Kitiems rodomas tik jei leidžiate; išjungti ar ištrinti galite „Mano“ skiltyje.</td>
            <td>Sutarties vykdymas</td>
          </tr>
          <tr>
            <td>Gimimo data</td>
            <td>Amžiaus taisyklėms taikyti (nuo 14 m., nepilnamečių apsauga). Kitiems nerodoma.</td>
            <td>Teisinė prievolė ir teisėtas interesas apsaugoti nepilnamečius</td>
          </tr>
          <tr>
            <td>Tėvų / globėjo el. paštas (14–17 m.)</td>
            <td>Tėvų sutikimui gauti ir pranešti, kai vaikas sutinka padėti.</td>
            <td>BDAR 8 str. (vaiko sutikimas)</td>
          </tr>
          <tr>
            <td>Prašymo vieta</td>
            <td>Tiksli vieta matoma tik sutikusiam padėti. Kitiems rodoma apytikslė (~300 m) sritis.</td>
            <td>Sutarties vykdymas</td>
          </tr>
          <tr>
            <td>Jūsų vieta naršant „Galiu padėti“</td>
            <td>Tik paieškai šią akimirką. Neišsaugoma.</td>
            <td>Sutarties vykdymas</td>
          </tr>
          <tr>
            <td>Pranešimų sritis (jei įjungiate pranešimus)</td>
            <td>Saugoma suapvalinta iki ~250 m, kad galėtume pranešti apie prašymus netoliese.</td>
            <td>Sutikimas (galite bet kada išjungti)</td>
          </tr>
          <tr>
            <td>Prašymai, žinutės, padėkos</td>
            <td>Pagalbai suderinti.</td>
            <td>Sutarties vykdymas</td>
          </tr>
          <tr>
            <td>Pranešimai apie pažeidimus, blokavimai</td>
            <td>Naudotojų saugumui ir piktnaudžiavimo prevencijai.</td>
            <td>Teisėtas interesas, ES skaitmeninių paslaugų aktas</td>
          </tr>
          <tr>
            <td>Techniniai duomenys (užklausų skaičius)</td>
            <td>Apsaugai nuo piktnaudžiavimo. Ištrinami po 1 dienos.</td>
            <td>Teisėtas interesas</td>
          </tr>
        </tbody>
      </table>
      </div>
      <p>Duomenų neparduodame, nenaudojame reklamai ir neprofiliuojame.</p>

      <h2>3. Kiek laiko saugome</h2>
      <ul>
        <li>Tiksli prašymo vieta: ištrinama iškart, kai prašymas užbaigiamas ar atšaukiamas.</li>
        <li>Neatsakyti prašymai: automatiškai uždaromi po 3 dienų.</li>
        <li>Žinutės: 90 dienų po prašymo uždarymo (ilgiau, jei dėl jų gautas neišnagrinėtas pranešimas).</li>
        <li>Prašymai: 12 mėnesių po uždarymo.</li>
        <li>Išnagrinėti pranešimai apie pažeidimus: 24 mėnesius.</li>
        <li>Paskyra: kol jos neištrinate. Nepilnamečio paskyra be tėvų sutikimo ištrinama po 30 dienų.</li>
      </ul>

      <h2>4. Kas dar gali matyti duomenis</h2>
      <p>Naudojame patikimus paslaugų teikėjus, su kuriais pasirašytos duomenų tvarkymo sutartys:</p>
      <ul>
        <li>Supabase (duomenų bazė ir prisijungimas), duomenys saugomi ES ([REGIONAS]).</li>
        <li>Vercel (svetainės talpinimas).</li>
        <li>[EL. LAIŠKŲ SIUNTIMO TEIKĖJAS] (tėvų sutikimo laiškai).</li>
        <li>[ŽEMĖLAPIŲ TEIKĖJAS] (žemėlapio vaizdai; jam perduodamas tik rodomos srities vaizdas).</li>
      </ul>

      <p>
        Vertimas: tik kam nors paspaudus „Išversti“, prašymo tekstas perduodamas vertimo paslaugai („Google“ vertėjui arba „DeepL“). Vardas, vieta ir
        adresas neperduodami.
      </p>

      <h2>5. Jūsų teisės</h2>
      <ul>
        <li>
          <b>Susipažinti ir gauti kopiją:</b> skiltyje „Mano“ spauskite „Atsisiųsti mano duomenis“.
        </li>
        <li>
          <b>Ištaisyti:</b> vardą ir įgūdžius pakeisite „Mano“ skiltyje. Dėl kitų duomenų rašykite mums.
        </li>
        <li>
          <b>Ištrinti:</b> „Mano“ skiltyje spauskite „Ištrinti paskyrą“.
        </li>
        <li>Apriboti tvarkymą, nesutikti su tvarkymu, atšaukti sutikimą (pvz., išjungti pranešimus).</li>
        <li>
          Pateikti skundą Valstybinei duomenų apsaugos inspekcijai (<a href="https://vdai.lrv.lt">vdai.lrv.lt</a>).
        </li>
      </ul>

      <h2>6. Vaikai</h2>
      <p>
        Programėle galima naudotis nuo 14 metų. 14–17 metų asmenys gali padėti tik gavę tėvų ar globėjo sutikimą el. paštu. Tėvai sutikimą gali bet kada
        atšaukti per nuorodą laiške arba parašę mums.
      </p>

      <h2>7. Slapukai ir vietinė saugykla</h2>
      <p>Naudojame tik būtinus prisijungimo duomenis naršyklės saugykloje. Reklaminių ar analitinių slapukų nenaudojame.</p>

      <h2>8. Pakeitimai</h2>
      <p>Apie esminius pakeitimus pranešime programėlėje ir paprašysime patvirtinti naują versiją.</p>
    </DocPage>
  );
}
