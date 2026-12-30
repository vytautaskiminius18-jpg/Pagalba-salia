# 5 versija: pranešimai į telefoną

Veikiančioje bazėje: `supabase/pranesimai.sql`, tada `notify` funkcija, `push_config.function_url` ir `select push_setup();`. Esami duomenys nekeičiami.

- Lentelė `push_config` (tik service role): funkcijos adresas, bendras slaptažodis, pranešimų raktai.
- Trigeriai ant `requests`, `messages`, `push_subscriptions` perduoda pakeitimą funkcijai `notify`; nepavykęs pranešimas niekada nesustabdo paties pakeitimo.
- `push_public_key()`: viešoji rakto dalis telefonui (ne paslaptis).

# 4 versija: avatarai

Veikiančioje bazėje vieną kartą paleiskite `supabase/avatarai.sql` (Supabase > SQL Editor). Esami duomenys nekeičiami.

- Lentelė `avatars`: tik piešinio kodas (skaitmenys), be teksto ir nuotraukų, ir `visible`. Tiesiogiai matoma tik sava eilutė.
- `set_avatar(code, visible)`: išsaugoti arba (`null`) ištrinti.
- `request_avatars(ids)`: kitų avatarai tik kai `visible = true`, tik matomiems prašymams, be naudotojų ID.

# schema.sql: 3 versija (pagalbos eiga, laikmačiai, kelionės, platesnė paieška)

Visos CLAUDE.md saugumo taisyklės išliko. Tikslus adresas dabar pasiekia padėjėją **tik autoriui jį
patvirtinus**. Patikrinta: `supabase/tests/security_test.sql` (visos patikros sėkmingos su Postgres 16 + PostGIS 3).

## Nauja pagalbos eiga

`open` → `offered` → `accepted` → `delivered` → `done`

| Būsena | Kas vyksta |
|---|---|
| `offered` | Padėjėjas paspaudė „Galiu padėti“ (`accept_request`). Prašymas dingsta kitiems, galima rašyti pokalbyje, **adreso padėjėjas nemato**. |
| `accepted` | Autorius patvirtino padėjėją (`confirm_helper`). Tik dabar padėjėjas mato adresą ir pastabą. |
| `delivered` | Padėjėjas pažymėjo „Pagalba suteikta“ (`mark_delivered`). Autoriaus klausiama „Ar gavote pagalbą?“. |
| `done` | Autorius patvirtino (`complete_request`) arba praėjo 24 val. (be padėkos ir be `helped_count`). |

- `decline_helper`: autorius atsisako padėjėjo (ar padėjėjas neatėjo). Prašymas vėl ieško kito, o tas pats padėjėjas jo nebemato (`declined_helpers`).
- `release_request`: padėjėjas atšaukia pasiūlymą arba nebegali padėti.
- `tick_requests()` (kas 5 min., tik service role): nepatvirtintas pasiūlymas atšaukiamas po 1 val. (skubu) arba 3 val. (kiti);
  2 val. po patvirtinimo užpildomas `check_asked_at` (pranešimas „Ar padėjėjas atėjo?“); `delivered` uždaromas po 24 val.;
  suplanuoti prašymai paskelbiami (`published_at`).

## Kelionės ir suplanuoti prašymai

- Naujos kategorijos `pharmacy` (vaistinė) ir `ride` (nuvežti). Nauja skuba `planned` su data `needed_on`.
- Suplanuotas prašymas paskelbiamas `p_publish_lead_days` (0–7) dienomis anksčiau, 8:00 Vilniaus laiku.
- Kelionei: miestas, miesto dalis, laikas, „parvežti atgal“. Tikslus kelionės tikslo adresas (`dest_address`) saugomas `request_private` ir matomas tik patvirtintam vairuotojui.
- Kelionės iš karto gali pasiekti 5 arba 10 km.
- `on_behalf`: prašymas paskelbtas už kitą žmogų.

## Platesnė paieška kaime

- `expand_radius(id, 2000|5000|10000)`: tik autorius, tik didinti, tik kol prašymas atviras.
- Kai atstumas didesnis nei 2 km, viešas taškas yra **artimiausios gyvenvietės centras** (lentelė `settlements`, iki 5 km).
  Jei gyvenviečių duomenų nėra, naudojamas 2 km tinklelis su didesniu poslinkiu. Atstumas tokiems prašymams apvalinamas iki 500 m.
- `settlements` reikia užpildyti operatoriui (pvz., iš OpenStreetMap `place=village|town|city|hamlet`).

## Pranešimų nustatymai

- Lentelė `notification_prefs` ir `set_notification_prefs(...)`: garsas, vibracija, nakties tyla (Vilniaus laiku), „nauji prašymai šalia“, „žinutės“.
- `push_targets_for_request` praleidžia tuos, kurie išjungė „šalia“ pranešimus arba turi nakties tylą; grąžina `sound` ir `vibrate`.
- Nauja `push_targets_for_user(user, kind)` (tik service role): žinios apie savo prašymą (`own`) siunčiamos visada.

## Pasikeitė funkcijų parašai

- `create_request(..., p_address_note, p_on_behalf, p_needed_on, p_publish_lead_days, p_trip_city, p_trip_area, p_trip_time, p_return_trip, p_dest_address)`
- `nearby_requests` grąžina ir `approx_m`, `place_name`, `on_behalf`, `needed_on`, kelionės laukus.
- `request_location` grąžina ir `dest_address`.

---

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

## 2026-12-25: explicit table grants

New Supabase projects do not give `authenticated` / `service_role` table privileges on tables
created from the SQL editor. Without them `getMe()` could not read the user's own profile and
onboarding looped back to `/pradzia`. `schema.sql` now grants `select` to `authenticated` and
everything to `service_role` before the existing revokes. For a project that already ran the old
schema, run:

```sql
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
revoke all on all tables in schema public from anon;
revoke insert, update, delete, truncate on all tables in schema public from authenticated;
revoke all on table guardian_tokens, rate_limits from authenticated;
grant insert on table messages to authenticated;
```

## 2026-12-26: narių skaičius pagal miestą

Naujos lentelės `towns`, `member_towns` ir funkcijos `set_town(miestas)`, `community_towns()`. Kiti mato tik bendrą
skaičių pagal miestą, ne kas kur gyvena. Veikiančiame projekte vieną kartą įvykdykite `supabase/miestai.sql`.

## Apsilankymų skaičiavimas (2026-12-30)
Anoniminiai dienos skaičiai `visit_stats` (atidarė, nuėjo jungtis, paprašė kodo, prisijungė; iš kurios reklamos). `count_visit` yra vienintelė
funkcija, kurią gali kviesti neprisijungęs lankytojas: ji tik prideda vienetą. Veikiančiame projekte vieną kartą įvykdykite `supabase/lankomumas.sql`.
Skaičius mato tik savininkas (`app_owner`, skiltis „Mano“). Savininkas pridedamas ranka:
`insert into app_owner select id from auth.users where email = 'SAVININKO EL. PAŠTAS';`
