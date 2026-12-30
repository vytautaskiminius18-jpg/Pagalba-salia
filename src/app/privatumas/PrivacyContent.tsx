"use client";

import { DocPage, Mail } from "@/components/DocPage";
import { PRIVACY_VERSION } from "@/lib/constants";
import { currentLang } from "@/lib/i18n";
import { OWNER_NAME } from "@/lib/owner";

/*
 * Must describe what the code and supabase/schema.sql really do (retention: purge_old_data()). When a new kind of
 * data or a new service is added, update both languages and PRIVACY_VERSION. Not reviewed by a lawyer.
 */
function DataList({ basis, rows }: { basis: string; rows: string[][] }) {
  return (
    <dl className="overflow-hidden rounded-3xl border border-line bg-surface">
      {rows.map(([what, why, law]) => (
        <div key={what} className="border-t border-line px-5 py-4 first:border-t-0">
          <dt className="font-bold">{what}</dt>
          <dd>{why}</dd>
          <dd className="mt-1 text-[15px] text-muted">{basis}: {law}</dd>
        </div>
      ))}
    </dl>
  );
}

function Lt() {
  return (
    <>
      <p>
        <b>Trumpai:</b> renkame tik tai, ko reikia pagalbai suderinti. Kitiems naudotojams adresas nerodomas, jį mato tik jūsų patvirtintas padėjėjas. Duomenų neparduodame, reklamos nerodome, o
        paskyrą su visais duomenimis galite ištrinti patys.
      </p>

      <h2>1. Kas tvarko jūsų duomenis</h2>
      <p>
        Duomenų valdytojas yra {OWNER_NAME} (Lietuva), programėlės „Pagalba šalia“ kūrėjas. Visais duomenų klausimais rašykite: <Mail />.
      </p>

      <h2>2. Kokius duomenis naudojame ir kodėl</h2>
      <DataList
        basis="Teisinis pagrindas"
        rows={[
          ["El. paštas", "Prisijungti vienkartiniu kodu. Kitiems nerodomas.", "Sutarties vykdymas (BDAR 6 str. 1 d. b p.)"],
          ["Vardas, kuo galite padėti, kiek kartų padėjote", "Vardą mato žmonės, kuriems rodomas jūsų prašymas arba kuriems padedate.", "Sutarties vykdymas"],
          ["Avataras (jei susikuriate)", "Pieštas portretas. Kitiems rodomas tik jums leidus.", "Sutarties vykdymas"],
          ["Miestas (jei pasirenkate)", "Parodyti, kiek narių yra kiekviename mieste. Kiti mato tik bendrą skaičių, ne kas kur gyvena.", "Teisėtas interesas (6 str. 1 d. f p.)"],
          ["Gimimo data", "Amžiaus ir nepilnamečių apsaugos taisyklėms. Kitiems nerodoma.", "Teisėtas interesas saugoti nepilnamečius (6 str. 1 d. f p.)"],
          ["Tėvų ar globėjo el. paštas (14–17 m.)", "Gauti leidimą padėti ir pranešti, kai vaikas pasisiūlo padėti.", "Teisėtas interesas saugoti nepilnamečius"],
          ["Prašymas: tekstas, data, vieta, adreso pastaba, kelionės tikslas", "Rasti padėjėją. Tikslią vietą ir pastabą mato tik patvirtintas padėjėjas, kiti – tik apytikslę sritį.", "Sutarties vykdymas"],
          ["Jūsų vieta ieškant, kam padėti", "Parodyti prašymus šalia. Neišsaugoma.", "Sutarties vykdymas"],
          ["Žinutės ir padėkos", "Susitarti dėl pagalbos. Iš naudotojų jas mato tik du pokalbio dalyviai.", "Sutarties vykdymas"],
          ["Pranešimų nustatymai, įrenginio pranešimų adresas ir apytikslė sritis (~250 m)", "Siųsti pranešimus į telefoną.", "Sutikimas (6 str. 1 d. a p.), jį galite bet kada atšaukti išjungę pranešimus"],
          ["Skundai ir blokavimai", "Saugumui. Kitiems naudotojams skundas nerodomas.", "Teisėtas interesas ir teisinė prievolė (Skaitmeninių paslaugų aktas)"],
          ["Sutikimų su dokumentais istorija", "Įrodyti, su kuria versija sutikote.", "Teisinė prievolė"],
          ["Veiksmų skaičius per trumpą laiką", "Apsaugoti nuo piktnaudžiavimo.", "Teisėtas interesas"],
          ["Apsilankymų skaičius", "Sužinoti, kiek žmonių per dieną atidaro programėlę, iš kurios mūsų reklamos atėjo ir ar prisijungė. Saugome tik bendrus skaičius, ne kas lankėsi.", "Teisėtas interesas"],
        ]}
      />
      <p>
        Prašyme nerašykite apie savo ligas ar kitus jautrius dalykus, jei tai nebūtina: prašymo tekstą mato visi netoliese. El. paštas, vardas ir gimimo data
        būtini, be jų paskyros sukurti negalima. Visa kita – jūsų pasirinkimas. Automatinių sprendimų apie jus nepriimame ir jūsų neprofiliuojame.
      </p>

      <h2>3. Kas lieka tik jūsų telefone</h2>
      <ul>
        <li>Asmenukė avatarui: iš jos telefone parenkamos spalvos, nuotrauka neišsaugoma ir niekur nesiunčiama.</li>
        <li>Pasirinkta kalba ir prisijungimas. Reklaminių ar sekimo slapukų nenaudojame.</li>
      </ul>

      <h2>4. Kas gali matyti ar gauti duomenis</h2>
      <p>
        <b>Programėlės valdytojas.</b> Duomenys saugomi duomenų bazėje internete, o ne vien jūsų telefone, todėl valdytojas techniškai gali juos pasiekti. Tai darome
        tik kai būtina: nagrinėdami skundą, taisydami gedimą, vykdydami jūsų prašymą ar įstatymo reikalavimą.
      </p>
      <p>Programėlei veikti padeda šie paslaugų teikėjai. Jie gauna tik tai, ko reikia jų darbui:</p>
      <ul>
        <li>„Supabase“ – duomenų bazė ir prisijungimas;</li>
        <li>„Vercel“ – svetainės veikimas (mato jūsų IP adresą);</li>
        <li>„Resend“ – laiškai tėvams ar globėjams;</li>
        <li>„OpenFreeMap“ arba „MapTiler“ – žemėlapio vaizdas (mato IP adresą ir rodomą vietovę);</li>
        <li>„Google“, „Apple“, „Mozilla“ ar „Microsoft“ – pranešimų pristatymas į jūsų įrenginį, jei pranešimus įjungėte.</li>
      </ul>
      <p>Kai kurie duomenys perduodami tik jums patiems paspaudus mygtuką:</p>
      <ul>
        <li>„Išversti“ – prašymo tekstas perduodamas „Google“ vertėjui arba „DeepL“. Vardas, vieta ir adresas neperduodami.</li>
        <li>„Rodyti kelią“ – atidaromi „Google“ žemėlapiai su tikslia pagalbos vieta.</li>
        <li>„Pasakyti balsu“ – kalbą tekstu paverčia jūsų naršyklė, garsą gali apdoroti jos kūrėjas (pvz., „Google“ ar „Apple“).</li>
      </ul>
      <p>
        Dalis šių įmonių yra JAV. Tokiu atveju duomenys perduodami pagal Europos Komisijos sprendimą dėl tinkamos apsaugos arba jos patvirtintas standartines
        sutarčių sąlygas. Duomenis taip pat galime pateikti policijai ar kitai institucijai, kai to reikalauja įstatymas.
      </p>

      <h2>5. Kiek laiko saugome</h2>
      <ul>
        <li>Tikslią vietą ir adreso pastabą: iki prašymo užbaigimo ar atšaukimo, tada jos ištrinamos.</li>
        <li>Neatsakytą prašymą: jis uždaromas po 3 dienų, suplanuotas – praėjus jo datai, o pradėtas, bet neužbaigtas – po 14 dienų.</li>
        <li>Žinutes: 90 dienų po prašymo uždarymo.</li>
        <li>Uždarytus prašymus: 12 mėnesių.</li>
        <li>Išnagrinėtus skundus: 24 mėnesius. Kol skundas nagrinėjamas, su juo susiję duomenys netrinami.</li>
        <li>Paskyrą: kol ją ištrinsite. Nepilnamečio paskyra, kurios tėvai nepatvirtino, ištrinama po 30 dienų.</li>
        <li>Apsaugos nuo piktnaudžiavimo duomenis: apie 1 dieną.</li>
      </ul>

      <h2>6. Jūsų teisės</h2>
      <ul>
        <li><b>Gauti kopiją:</b> „Mano“ → „Atsisiųsti mano duomenis“.</li>
        <li><b>Ištaisyti:</b> vardą ir kitus profilio duomenis keiskite skiltyje „Mano“. Dėl gimimo datos rašykite mums.</li>
        <li><b>Ištrinti:</b> „Mano“ → „Ištrinti paskyrą“.</li>
        <li><b>Atšaukti sutikimą:</b> „Mano“ → „Pranešimai“. Tai negalioja atgaline data.</li>
        <li><b>Nesutikti</b> su tvarkymu dėl teisėto intereso, <b>apriboti</b> tvarkymą ar <b>perkelti</b> duomenis: parašykite mums.</li>
      </ul>
      <p>
        Atsakysime ne vėliau kaip per mėnesį. Jei manote, kad jūsų teisės pažeistos, galite skųstis Valstybinei duomenų apsaugos inspekcijai:{" "}
        <a href="https://vdai.lrv.lt">vdai.lrv.lt</a>.
      </p>

      <h2>7. Jaunesni nei 18 metų</h2>
      <p>
        Programėle galima naudotis nuo 14 metų. 14–17 metų jaunuoliai gali tik padėti ir tik tada, kai tėvai ar globėjas tai leido el. laišku. Leidimą galima bet
        kada atšaukti laiške esančia nuoroda arba parašius mums. Kiekvieną kartą, kai jaunuolis pasisiūlo padėti, tėvams siunčiamas laiškas.
      </p>

      <h2>8. Saugumas ir pakeitimai</h2>
      <p>
        Ryšys šifruojamas, o prieigą prie adreso ir žinučių riboja duomenų bazės taisyklės. Jei vis dėlto įvyktų jums pavojingas duomenų nutekėjimas, apie jį
        pranešime. Iš esmės pakeitę šią politiką, programėlėje paprašysime susipažinti su nauja versija.
      </p>
    </>
  );
}

function En() {
  return (
    <>
      <p>
        <b>In short:</b> we collect only what is needed to arrange help. Your address is not shown to other users, except the helper you approve. We do not sell data or show ads, and you can
        delete your account with all its data yourself.
      </p>

      <h2>1. Who is responsible for your data</h2>
      <p>
        The data controller is {OWNER_NAME} (Lithuania), the creator of the “Pagalba šalia” app. For any question about your data, write to: <Mail />.
      </p>

      <h2>2. What data we use and why</h2>
      <DataList
        basis="Legal basis"
        rows={[
          ["Email", "Signing in with a one-time code. Not shown to others.", "Performance of a contract (GDPR Art. 6(1)(b))"],
          ["First name, what you can help with, how often you have helped", "Your name is seen by people who are shown your request or whom you help.", "Performance of a contract"],
          ["Avatar (if you create one)", "A drawn portrait. Shown to others only if you allow it.", "Performance of a contract"],
          ["Town (if you choose one)", "Showing how many members each town has. Others see only the total, not who lives where.", "Legitimate interest (Art. 6(1)(f))"],
          ["Date of birth", "Age rules and protection of minors. Not shown to others.", "Legitimate interest in protecting minors (Art. 6(1)(f))"],
          ["Parent’s or guardian’s email (ages 14–17)", "Getting permission to help, and telling them when the child offers help.", "Legitimate interest in protecting minors"],
          ["Request: text, date, location, address note, destination", "Finding a helper. Only the approved helper sees the exact location and note; others see an approximate area.", "Performance of a contract"],
          ["Your location when looking for people to help", "Showing requests nearby. Not stored.", "Performance of a contract"],
          ["Messages and thanks", "Arranging the help. Among users, only the two people in the chat see them.", "Performance of a contract"],
          ["Notification settings, your device’s notification address and approximate area (~250 m)", "Sending notifications to your phone.", "Consent (Art. 6(1)(a)); withdraw it any time by turning notifications off"],
          ["Reports and blocks", "Safety. A report is not shown to other users.", "Legitimate interest and legal obligation (Digital Services Act)"],
          ["Record of documents you accepted", "Showing which version you agreed to.", "Legal obligation"],
          ["Number of actions in a short time", "Preventing abuse.", "Legitimate interest"],
          ["Number of visits", "To know how many people open the app each day, which of our ads they came from and whether they signed up. We store only totals, not who visited.", "Legitimate interest"],
        ]}
      />
      <p>
        Do not mention illnesses or other sensitive matters in a request unless necessary: everyone nearby can see the text. Email, name and date of birth are
        required; without them an account cannot be created. Everything else is your choice. We make no automated decisions about you and do not profile you.
      </p>

      <h2>3. What stays on your phone</h2>
      <ul>
        <li>The selfie for your avatar: colours are picked on the phone; the photo is not stored or sent anywhere.</li>
        <li>Your language and sign-in. We use no advertising or tracking cookies.</li>
      </ul>

      <h2>4. Who can see or receive data</h2>
      <p>
        <b>The app’s operator.</b> Data is kept in an online database, not only on your phone, so the operator can technically access it. We do so only when necessary: to
        review a report, fix a fault, carry out your request or meet a legal requirement.
      </p>
      <p>These service providers help run the app. They receive only what their work requires:</p>
      <ul>
        <li>Supabase – database and sign-in;</li>
        <li>Vercel – running the website (sees your IP address);</li>
        <li>Resend – emails to parents or guardians;</li>
        <li>OpenFreeMap or MapTiler – map images (see your IP address and the area shown);</li>
        <li>Google, Apple, Mozilla or Microsoft – delivering notifications to your device, if you turned them on.</li>
      </ul>
      <p>Some data is passed on only when you press a button yourself:</p>
      <ul>
        <li>“Translate” – the request text goes to Google Translate or DeepL. The name, location and address are not sent.</li>
        <li>“Show the route” – opens Google Maps with the exact place where help is needed.</li>
        <li>“Say it aloud” – your browser turns speech into text; its maker (such as Google or Apple) may process the sound.</li>
      </ul>
      <p>
        Some of these companies are in the USA. In that case data is transferred under a European Commission adequacy decision or its standard contractual clauses.
        We may also give data to the police or another authority when the law requires it.
      </p>

      <h2>5. How long we keep it</h2>
      <ul>
        <li>Exact location and address note: until the request is completed or cancelled, then they are deleted.</li>
        <li>An unanswered request closes after 3 days, a planned one once its date has passed, and one started but not finished after 14 days.</li>
        <li>Messages: 90 days after the request closes.</li>
        <li>Closed requests: 12 months.</li>
        <li>Resolved reports: 24 months. While a report is being reviewed, the data related to it is not deleted.</li>
        <li>Your account: until you delete it. A minor’s account that the parents did not approve is deleted after 30 days.</li>
        <li>Abuse-prevention data: about 1 day.</li>
      </ul>

      <h2>6. Your rights</h2>
      <ul>
        <li><b>Get a copy:</b> Profile → “Download my data”.</li>
        <li><b>Correct:</b> change your name and other profile data on the Profile page. For the date of birth, write to us.</li>
        <li><b>Delete:</b> Profile → “Delete account”.</li>
        <li><b>Withdraw consent:</b> Profile → “Notifications”. This does not affect the past.</li>
        <li><b>Object</b> to processing based on legitimate interest, <b>restrict</b> processing or <b>transfer</b> your data: write to us.</li>
      </ul>
      <p>
        We will reply within one month. If you believe your rights have been violated, you can complain to the State Data Protection Inspectorate of Lithuania:{" "}
        <a href="https://vdai.lrv.lt">vdai.lrv.lt</a>.
      </p>

      <h2>7. People under 18</h2>
      <p>
        The app can be used from age 14. People aged 14–17 can only help, and only once a parent or guardian has allowed it by email. The permission can be withdrawn at
        any time with the link in that email or by writing to us. Parents get an email every time the young person offers help.
      </p>

      <h2>8. Security and changes</h2>
      <p>
        The connection is encrypted, and database rules limit who can reach addresses and messages. If a data breach that puts you at high risk did happen, we would tell
        you. If we change this policy substantially, the app will ask you to read the new version.
      </p>
    </>
  );
}

export function PrivacyContent() {
  return (
    <DocPage title="Privatumo politika" updated={PRIVACY_VERSION} legal>
      {currentLang() === "lt" ? <Lt /> : <En />}
    </DocPage>
  );
}
