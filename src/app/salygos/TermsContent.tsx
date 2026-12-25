"use client";

import Link from "next/link";
import { DocPage, Mail } from "@/components/DocPage";
import { TERMS_VERSION } from "@/lib/constants";
import { currentLang } from "@/lib/i18n";
import { OWNER_NAME } from "@/lib/owner";

/* When the rules change, update both languages and TERMS_VERSION. Not reviewed by a lawyer. */
function Lt() {
  return (
    <>
      <p>
        <b>Trumpai:</b> tai nemokama vieta kaimynams vieniems kitiems padėti. Padėkite nuoširdžiai, saugokite svetimą adresą, neprašykite pinigų, o nelaimės atveju
        skambinkite 112.
      </p>

      <h2>1. Kas tai</h2>
      <p>
        „Pagalba šalia“ (toliau – programėlė) padeda kaimynams susirasti vieniems kitus kasdienei pagalbai. Ją teikia {OWNER_NAME} (Lietuva), kontaktas: <Mail />.
        Mes patys pagalbos neteikiame ir padėjėjų neįdarbiname. Dėl pagalbos žmonės susitaria savanoriškai tarpusavyje.
      </p>

      <h2>2. Kas gali naudotis</h2>
      <ul>
        <li>Žmonės nuo 14 metų. 14–17 metų jaunuoliams reikia tėvų ar globėjo leidimo.</li>
        <li>Jaunesni nei 18 metų gali tik padėti paprastais darbais (nupirkti, atnešti, panešti) ir negali skelbti prašymų.</li>
        <li>Vienas žmogus turi vieną paskyrą ir nurodo tikrą gimimo datą.</li>
      </ul>

      <h2>3. Ko prašome laikytis</h2>
      <ul>
        <li>Skelbkite tik tikrus pagalbos prašymus. Tai ne skelbimų lenta: čia neparduodama, nereklamuojama ir neieškoma darbuotojų.</li>
        <li>Neprašykite paskolinti ar padovanoti pinigų, dokumentų, banko duomenų ar slaptažodžių.</li>
        <li>Neįžeidinėkite, negrasinkite, nediskriminuokite ir nepersekiokite.</li>
        <li>Neprašykite nieko neteisėto ar pavojingo, taip pat darbų, kuriems reikia specialaus leidimo.</li>
        <li>Pamatytą adresą naudokite tik šiai pagalbai ir niekam jo neperduokite.</li>
        <li>Nekvieskite nepilnamečių į vidų, nesiūlykite susitikti kitur ar bendrauti už programėlės ribų.</li>
      </ul>

      <h2>4. Nelaimės atveju</h2>
      <p>
        Gresiant pavojui gyvybei, sveikatai ar turtui <b>skambinkite 112</b>. Programėlė nėra skubios pagalbos tarnyba, ir negalime pažadėti, kad kas nors atsilieps.
      </p>

      <h2>5. Pinigai</h2>
      <ul>
        <li>Programėlė nemokama. Už pagalbą mokėti nereikia.</li>
        <li>Jei padėjėjas ką nors nuperka, prašęs žmogus grąžina pinigus pagal čekį. Dėl to susitariate tarpusavyje, programėlė pinigų neperveda.</li>
        <li>Parama programėlės kūrėjui yra savanoriška ir vienkartinė. Ji nesuteikia jokių papildomų galimybių.</li>
      </ul>

      <h2>6. Atsakomybė</h2>
      <ul>
        <li>Žmonių tapatybės, kvalifikacijos ir praeities netikriname, todėl būkite atsargūs ir perskaitykite <Link href="/saugumas">saugumo patarimus</Link>.</li>
        <li>Už savo veiksmus, pažadus ir padarytą žalą atsako patys prašantys ir padedantys žmonės.</li>
        <li>Stengiamės, kad programėlė veiktų, bet ji nemokama ir gali sutrikti ar būti laikinai išjungta.</li>
        <li>Kiek leidžia įstatymai, neatsakome už naudotojų tarpusavio susitarimus ir jų pasekmes. Atsakomybės, kurios pagal įstatymą riboti negalima, neribojame, o jūsų, kaip vartotojo, teisės lieka galioti.</li>
      </ul>

      <h2>7. Skundai ir taisyklių pažeidimai</h2>
      <p>
        Apie netinkamą prašymą ar elgesį praneškite paspaudę „…“ prie prašymo ar pokalbio arba parašykite: <Mail />. Skundus peržiūri žmogus, ne programa. Už pažeidimus
        galime pašalinti prašymą, laikinai sustabdyti ar ištrinti paskyrą. Tada nurodysime priežastį. Jei nesutinkate, parašykite, ir sprendimą peržiūrėsime.
      </p>
      <p>
        Skaitmeninių paslaugų akto laikymąsi Lietuvoje prižiūri Ryšių reguliavimo tarnyba (<a href="https://www.rrt.lt">rrt.lt</a>).
      </p>

      <h2>8. Jūsų turinys ir paskyra</h2>
      <p>
        Tai, ką parašote, lieka jūsų. Leidžiate mums tai rodyti kitiems naudotojams tiek, kiek reikia pagalbai suderinti. Paskyrą galite bet kada ištrinti skiltyje
        „Mano“. Kaip tvarkome duomenis, aprašyta <Link href="/privatumas">privatumo politikoje</Link>.
      </p>

      <h2>9. Pakeitimai, teisė ir ginčai</h2>
      <p>
        Iš esmės pakeitę sąlygas, programėlėje paprašysime su jomis sutikti. Jei nesutinkate, galite paskyrą ištrinti. Taikoma Lietuvos Respublikos teisė. Iškilus
        ginčui, pirmiausia parašykite mums. Vartotojai gali kreiptis ir į Valstybinę vartotojų teisių apsaugos tarnybą (<a href="https://vvtat.lrv.lt">vvtat.lrv.lt</a>) arba į teismą.
      </p>
    </>
  );
}

function En() {
  return (
    <>
      <p>
        <b>In short:</b> this is a free place for neighbours to help each other. Help sincerely, protect other people’s addresses, do not ask for money, and in an emergency
        call 112.
      </p>

      <h2>1. What this is</h2>
      <p>
        “Pagalba šalia” (the app) helps neighbours find each other for everyday help. It is provided by {OWNER_NAME} (Lithuania), contact: <Mail />. We do not provide the
        help ourselves and do not employ the helpers. People agree on help voluntarily between themselves.
      </p>

      <h2>2. Who can use it</h2>
      <ul>
        <li>People aged 14 and over. Those aged 14–17 need permission from a parent or guardian.</li>
        <li>People under 18 can only help with simple jobs (buying, bringing, carrying) and cannot post requests.</li>
        <li>One person has one account and gives their real date of birth.</li>
      </ul>

      <h2>3. What we ask of you</h2>
      <ul>
        <li>Post only genuine requests for help. This is not a classifieds board: no selling, advertising or recruiting.</li>
        <li>Do not ask for loans or gifts of money, documents, bank details or passwords.</li>
        <li>Do not insult, threaten, discriminate against or stalk anyone.</li>
        <li>Do not ask for anything illegal or dangerous, or for work that requires a special licence.</li>
        <li>Use an address you were shown only for this help, and do not pass it on.</li>
        <li>Do not invite minors inside, or suggest meeting elsewhere or talking outside the app.</li>
      </ul>

      <h2>4. In an emergency</h2>
      <p>
        If life, health or property is in danger, <b>call 112</b>. The app is not an emergency service, and we cannot promise that anyone will respond.
      </p>

      <h2>5. Money</h2>
      <ul>
        <li>The app is free. You do not have to pay for help.</li>
        <li>If a helper buys something, the person who asked pays them back according to the receipt. You arrange this between yourselves; the app does not transfer money.</li>
        <li>Supporting the app’s creator is voluntary and one-off. It gives no extra features.</li>
      </ul>

      <h2>6. Responsibility</h2>
      <ul>
        <li>We do not check people’s identity, qualifications or past, so be careful and read the <Link href="/saugumas">safety tips</Link>.</li>
        <li>The people asking and helping are responsible for their own actions, promises and any damage they cause.</li>
        <li>We try to keep the app working, but it is free and may fail or be switched off for a time.</li>
        <li>As far as the law allows, we are not liable for agreements between users or their consequences. We do not limit any liability that the law does not allow to be limited, and your rights as a consumer still apply.</li>
      </ul>

      <h2>7. Reports and breaches of the rules</h2>
      <p>
        Report an inappropriate request or behaviour with “…” on the request or chat, or write to: <Mail />. Reports are reviewed by a person, not a program. For breaches we
        may remove a request, or suspend or delete an account. We will then give the reason. If you disagree, write to us and we will review the decision.
      </p>
      <p>
        In Lithuania the Digital Services Act is supervised by the Communications Regulatory Authority (<a href="https://www.rrt.lt">rrt.lt</a>).
      </p>

      <h2>8. Your content and account</h2>
      <p>
        What you write remains yours. You allow us to show it to other users as far as needed to arrange help. You can delete your account at any time on the Profile page. How
        we handle data is described in the <Link href="/privatumas">privacy policy</Link>.
      </p>

      <h2>9. Changes, law and disputes</h2>
      <p>
        If we change these terms substantially, the app will ask you to accept them. If you do not agree, you can delete your account. The law of the Republic of Lithuania
        applies. If there is a dispute, please write to us first. Consumers can also contact the State Consumer Rights Protection Authority (
        <a href="https://vvtat.lrv.lt">vvtat.lrv.lt</a>) or go to court.
      </p>
    </>
  );
}

export function TermsContent() {
  return (
    <DocPage title="Naudojimo sąlygos" updated={TERMS_VERSION} legal>
      {currentLang() === "lt" ? <Lt /> : <En />}
    </DocPage>
  );
}
