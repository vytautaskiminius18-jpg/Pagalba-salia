# Pagalba šalia

Kaimynų pagalbos programėlė (PWA): žmogus parašo, ko jam reikia, o kaimynai netoliese gali padėti.
Veikia telefone ir kompiuteryje, ją galima įsidiegti į pagrindinį ekraną.

## Išbandyti iškart (be jokių paskyrų)

Reikia tik [Node.js LTS](https://nodejs.org).

```bash
npm install
npm run dev
```

Atsidarykite http://localhost:3000. Jei `.env.local` failo nėra, programa veikia **demonstracine
versija**: duomenys saugomi tik jūsų naršyklėje, prisijungimo kodas visada **123456**, o aplink jus
atsiranda keli pavyzdiniai kaimynų prašymai.

## Paleisti tikrą versiją

### 1. Supabase (duomenų bazė ir prisijungimas)

1. Sukurkite projektą svetainėje [supabase.com](https://supabase.com). **Regionas: ES (pvz. Frankfurt).**
2. **Database → Extensions**: įjunkite `postgis` ir `pg_cron`.
3. **SQL Editor**: įklijuokite visą `supabase/schema.sql` turinį ir spauskite **Run**.
4. **Authentication → Sign In / Providers → Email**: įjungta. **Authentication → Email Templates → Magic Link**:
   pakeiskite tekstą, kad laiške būtų kodas, pvz.:
   `<h2>Jūsų prisijungimo kodas: {{ .Token }}</h2><p>Kodas galioja 1 valandą.</p>`
   (Programa prašo įvesti 6 skaitmenų kodą, o ne spausti nuorodą.)
5. **Authentication → URL Configuration → Site URL**: jūsų svetainės adresas (vėliau iš Vercel).
6. **Project Settings → API**: nukopijuokite `Project URL` ir `anon public` raktą.

7. **Database → Extensions**: `pg_cron` būtinas: kas 5 min. veikia `tick_requests()` (nepatvirtinti pasiūlymai
   atšaukiami po 1–3 val., suplanuoti prašymai paskelbiami, „Ar padėjėjas atėjo?“, automatinis uždarymas po 24 val.).
8. (Nebūtina, bet rekomenduojama kaimui) užpildykite lentelę `settlements` gyvenviečių centrais (pvz., iš OpenStreetMap
   `place=village|town|city|hamlet`): kai paieška platesnė nei 2 km, kiti mato tik kaimo pavadinimą ir centrą.

### 2. Raktai

Nukopijuokite `.env.example` į `.env.local` ir užpildykite:

| Kintamasis | Iš kur |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 1 žingsnio 6 punktas |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Nemokama paskyra [MapTiler](https://cloud.maptiler.com) → Maps → pvz. „Streets“ → nukopijuokite *style.json* nuorodą. Jei paliksite tuščią, rodomas supaprastintas žemėlapis. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Terminale: `npx web-push generate-vapid-keys` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Jūsų kontaktinis el. paštas (rodomas puslapio apačioje) |

### 3. Edge Functions (tėvų sutikimo laiškai ir pranešimai telefone)

Laiškams reikia nemokamos [Resend](https://resend.com) paskyros ir patvirtinto domeno.

```bash
npx supabase login
npx supabase link --project-ref <jūsų projekto ID>
cp supabase/functions/.env.example supabase/functions/.env   # užpildykite
npx supabase secrets set --env-file supabase/functions/.env
npx supabase functions deploy guardian
npx supabase functions deploy notify --no-verify-jwt
```

Tada **Database → Webhooks → Create a new hook** (tris kartus arba vieną su abiem lentelėmis):
- lentelė `requests`, įvykiai **Insert** ir **Update**; lentelė `messages`, įvykis **Insert**;
- tipas **Supabase Edge Functions**, funkcija `notify`;
- HTTP Headers: `x-webhook-secret` = ta pati reikšmė kaip `WEBHOOK_SECRET`.

### 4. Įkelti į internetą (Vercel)

1. Įkelkite projektą į GitHub.
2. [vercel.com](https://vercel.com) → **Add New → Project** → pasirinkite repozitoriją.
3. **Environment Variables**: įrašykite visas `.env.local` reikšmes. → **Deploy**.
4. Gautą adresą įrašykite į Supabase **Site URL** (1.5) ir `SITE_URL` (Edge Functions).
5. Telefone atsidarykite svetainę ir pasirinkite „Pridėti į pagrindinį ekraną“.

## Testai

```bash
npm test             # 20 sąsajos ir taisyklių testų (be interneto, demo režimu)
npm run lint         # TypeScript patikra
TEST_DB_URL=postgres://... npm run test:sql   # 107 duomenų bazės saugumo testų
```

`test:sql` leiskite **tik bandomojoje** duomenų bazėje (pvz. atskirame Supabase projekte), kurioje jau
įvykdytas `schema.sql`. Testai kuria bandomuosius naudotojus.

## Kaip sutvarkyta

- `src/app/*`: puslapiai (`/` pristatymas, `/prisijungti`, `/pradzia` registracija, `/namai` pradžios ekranas su meniu,
  `/reikia` prašymo kūrimas, `/padeti`, `/prasymas/[id]`, `/pokalbiai`, `/mano`, `/mano/pranesimai`, `/apie`,
  `/globejas`, `/saugumas`, `/privatumas`, `/salygos`).
- Pagalbos eiga: padėjėjas pasisiūlo → autorius pasikalba ir patvirtina → tik tada padėjėjas mato adresą →
  „Pagalba suteikta“ → autorius patvirtina „Pagalbą gavau“. Plačiau: `supabase/SCHEMA_CHANGES.md` (3 versija).
- `src/lib/api/supabase.ts`: tikras serveris; `src/lib/api/demo.ts`: demonstracinė versija naršyklėje.
- `supabase/schema.sql`: duomenų bazė ir **visos saugumo taisyklės** (adreso slėpimas, nepilnamečiai,
  blokavimas, užklausų ribojimas, BDAR). Pakeitimai aprašyti `supabase/SCHEMA_CHANGES.md`.
- `supabase/functions/`: `guardian` (tėvų sutikimas), `notify` (pranešimai telefone, laiškas tėvams).
- `public/sw.js`: veikimas be ryšio ir pranešimai.

## Prieš viešą paleidimą (privaloma)

Pilnas sąrašas: `supabase/SCHEMA_CHANGES.md`. Trumpai:
- **Teisininko peržiūra**: `/privatumas` ir `/salygos` yra juodraščiai, užpildykite [laukus laužtiniuose skliaustuose].
  Patvirtinkite 14 m. ribą, tėvų sutikimo būdą, saugojimo terminus.
- **Poveikio duomenų apsaugai vertinimas (DPIA)** ir duomenų tvarkymo sutartys su Supabase, Vercel, Resend, MapTiler.
- Pilotas vienoje vietovėje; pranešimus apie pažeidimus peržiūrėkite Supabase lentelėje `reports`
  (paskyrą sustabdyti galima įrašius `profile_private.suspended_until`).
