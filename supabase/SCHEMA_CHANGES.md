# schema.sql: 2 versija (saugumas ir BDAR)

Visos CLAUDE.md „Security invariants“ taisyklės išliko arba sugriežtintos.
Patikrinta testais: `supabase/tests/security_test.sql` (72 patikros, visos sėkmingos su
Postgres 16 + PostGIS 3).

## Saugumo spragos, kurios pataisytos

| # | Problema 1 versijoje | Kas pakeista |
|---|---|---|
| 1 | Pagalbininkas, matęs vieną tikslų ir apytikslį tašką, galėjo apskaičiuoti asmens poslinkį ir atspėti **visų kitų** jo prašymų tikslų adresą. | Tikslus taškas pirma „pritraukiamas“ prie ~250 m tinklelio, tik tada pastumiamas. Net žinant poslinkį matosi tik 250 m kvadratas. |
| 2 | Pakeitus globėjo el. paštą, `guardian_confirmed` likdavo `true`. Vaikas galėjo įrašyti savo antrą el. paštą. | Pakeitus el. paštą, patvirtinimas panaikinamas. Globėjo el. paštas negali sutapti su vaiko el. paštu. |
| 3 | Užblokuotas asmuo, žinodamas ID, galėjo priimti prašymą. Galima buvo priimti ir senesnius nei 3 d. prašymus. | `accept_request` tikrina blokavimą ir 3 d. senumą. Užblokavus dabartinį pagalbininką, prašymas grįžta į paiešką. |
| 4 | Naujas pagalbininkas matydavo **ankstesnio** pagalbininko pokalbį, taip pat ir laisvu tekstu parašytą adresą. | Kiekviena žinutė priskiriama tuo metu padedančiam žmogui. Pagalbininkas mato tik savo pokalbį. |
| 5 | Užklausų ribojimas Next.js serveryje nieko neapsaugo: Supabase RPC galima kviesti tiesiogiai. | Ribojimas įdėtas į pačią DB (`rate_limits`): paieška 10/min ir 120/val., prašymai 10/d., priėmimai 20/d., pranešimai 20/d. |
| 6 | Supabase PostGIS diegia į `extensions` schemą. Funkcijos su `search_path = public` nerastų `ST_*` ir lūžtų. | `search_path = public, extensions` visur. |
| 7 | `revoke ... from public, anon` neatima Supabase numatytųjų teisių iš `authenticated`. | Teisės atimamos aiškiai iš visų, tada suteikiamos tik vardinėms funkcijoms. Vidinės `_` funkcijos ir tarnybinės funkcijos klientams nepasiekiamos. |
| 8 | Bet kas galėjo sužinoti, ar prašyme dalyvauja nepilnametis (`free_text_allowed`). | Funkcija atsako tik prašymo dalyviams. |
| 9 | Visi prisijungę galėjo matyti visų žmonių vardus ir įgūdžius (taip pat ir kas yra nepilnametis). | Profilį mato tik pats žmogus ir tie, su kuriais jis turi bendrą prašymą. |
| 10 | `blocks` ir `reports` buvo rašomi tiesiogiai. Tai pažeidė 5 taisyklę („visi rašymai per RPC“). | Rašymas vyksta per naujas funkcijas `block_user`, `unblock_user`, `report`. |

## BDAR / teisiniai papildymai

- **Sutikimų įrodymai** (BDAR 7 str. 1 d.): lentelė `consents`. Registracijoje privaloma nurodyti
  sąlygų ir privatumo politikos versijas. Atnaujintoms versijoms skirta `accept_document`.
- **Globėjo sutikimas** (BDAR 8 str., Lietuvoje 14 m.): vienkartinė nuoroda galioja 72 val. DB saugomas
  tik žetono SHA-256. Įrašomas sutikimo įrodymas (kada ir kokiu el. paštu). Globėjas gali sutikimą
  **atšaukti**: tada vaiko priimtos užduotys atlaisvinamos. Jei per 30 d. sutikimo negaunama, vaiko
  paskyra ištrinama.
- **Teisė susipažinti ir perkelti** (15 ir 20 str.): `export_my_data()` grąžina visus asmens duomenis
  JSON formatu.
- **Teisė būti pamirštam** (17 str.): `delete_my_account()`. 1 versijoje paskyros ištrinti nebuvo galima
  dėl FK ryšių.
- **Saugojimo terminai** (5 str. 1 d. e p.), `purge_old_data()` kasdien:
  tikslus adresas ištrinamas iškart užbaigus ar atšaukus prašymą; pokalbiai saugomi 90 d.;
  prašymai 12 mėn.; išspręsti pranešimai 24 mėn.; neišspręsti pranešimai saugomi, kol jie
  išsprendžiami. **Terminus turi patvirtinti teisininkas ir jie turi būti įrašyti privatumo politikoje.**
- **Pranešimai apie turinį** (Skaitmeninių paslaugų aktas, DSA 16–17 str.): `reports` turi būseną ir
  sprendimo motyvus. Laukas `suspended_until` leidžia laikinai užblokuoti pažeidėją.
- **Push prenumeratos**: lentelė `push_subscriptions`. Pranešimų sritis saugoma suapvalinta iki 250 m tinklelio, ne tiksli.
- `request_location(id)`: tikslią vietą grąžina tik autoriui ir dabartiniam pagalbininkui (sprendžia RLS).
- `push_targets_for_request(id)` (tik service role): kam siųsti pranešimą apie naują prašymą (tos pačios taisyklės kaip `nearby_requests`).

## Pasikeitė funkcijų parašai (svarbu programai)

- `complete_onboarding(p_name, p_birth, p_skills, p_terms_version, p_privacy_version, p_guardian_email)`
- Nauja: `can_send_message(request, kind, body)`: UI pagal ją nusprendžia, ar rodyti laisvo teksto lauką.
- Tik Edge Function (service role): `issue_guardian_token(user)`, `confirm_guardian(token, consent, version)`,
  `purge_old_data()`.

## Ko schema neišsprendžia: būtina prieš viešą paleidimą

1. **Teisininkas** turi patvirtinti: 14 m. ribą, globėjo patvirtinimo būdą (el. laiškas yra silpnas
   tapatybės įrodymas; gal reikia stipresnio), saugojimo terminus, naudojimo sąlygas (atsakomybė už
   žalą padedant, atsiskaitymas už pirkinius, ypač su nepilnamečiais).
2. **Poveikio duomenų apsaugai vertinimas (DPIA, BDAR 35 str.)**: vietos duomenys kartu su
   nepilnamečiais beveik neabejotinai jį privalomą padaro. Galima konsultuotis su VDAI.
3. **Duomenų tvarkymo veiklos įrašai** (30 str.) ir **duomenų tvarkymo sutartys (DPA)** su Supabase,
   Vercel, žemėlapių ir el. pašto tiekėjais.
4. **Supabase projektą kurkite ES regione** (pvz., Frankfurtas), kad duomenys neišeitų iš ES.
5. **Kontaktinis asmuo** naudotojams ir institucijoms (DSA 11–12 str.), moderavimo tvarka.
6. Pilotas vienoje vietovėje ir rankinis pranešimų peržiūrėjimas Supabase skydelyje.

## Kaip paleisti testus

Tik **bandomojoje** duomenų bazėje (ne produkcijoje), kurioje jau įvykdytas `schema.sql`:
`psql "$TEST_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/security_test.sql`. Testai patys susikuria
naudotojus. Pabaigoje turi būti parašyta „ALL TESTS PASSED“.
