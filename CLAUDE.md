# Pagalba šalia — neighbor help PWA

A help-request app (NOT a classifieds board): a person posts a concrete need ("my car battery is dead",
"my dress ripped", "I broke my leg, need bread"), chooses how far to search (500 m / 1 km / 2 km, based on
the problem size), and neighbors within that radius can accept it. Everyone can use it regardless of age;
minors only do simple errands, under strict rules. UI languages: Lithuanian (source) + en, pl, lv, et,
uk, ru, de, fr, es. Code and comments: English.

## Languages
Write UI text as `tr("Lithuanian text", { vars })` from `@/lib/i18n`, only while rendering (never at module level),
and add the same key to every file in `src/lib/i18n/`; `src/test/i18n.test.tsx` fails when one is missing. Requests
and chat text are never translated automatically; preset messages are stored in Lithuanian and translated when shown.
Request text gets a "translate" button (`Translate.tsx`): DeepL via `/api/translate` when DEEPL_API_KEY is set, otherwise a
Google Translate link. Push notifications: the server sends Lithuanian and the service worker translates (`public/push-i18n.js`; a new text in
`supabase/functions/notify` must be added there). Terms and Privacy exist in Lithuanian and English (shown for every other language);
keep them true to the code and bump the version. Still Lithuanian only: emails, promo video.

## Stack
- Next.js (App Router, TypeScript), Tailwind CSS
- Supabase: Auth (email OTP now, phone OTP later), Postgres + PostGIS, Realtime, Edge Functions
- MapLibre GL JS with a vector/raster tile provider from NEXT_PUBLIC_MAP_STYLE_URL
- PWA: web manifest, service worker, installable on phone and desktop, web push notifications
- Deploy: Vercel. Later: Capacitor wrapper for App Store / Google Play.

## Source of truth
- `supabase/schema.sql` is the data model and the security model. Apply it as-is (as a migration).
  Do not loosen RLS. If you must change it, keep every invariant below.
- `prototype/pagalba-salia.html` is the visual and UX reference (colors, copy, flows, map). Reproduce it
  faithfully in React, then extend it.

## Security invariants (never break)
1. Clients never query open requests from the `requests` table; only via RPC `nearby_requests`.
2. Exact location lives only in `request_private` (author + accepted helper). Everyone else sees only the
   fuzzed `public_location`, drawn on the map as an approximate area, never as an exact pin.
3. Fuzzing is server-side with a stable per-user offset (already in the SQL). Never compute or send exact
   coordinates of other people to the client.
4. Minors: under 14 cannot register; 14-17 need guardian email confirmation, can only accept `shop`/`carry`
   requests, cannot post requests, and chat is preset-messages only (no free text) when any participant is
   a minor. The app must tell minors to inform parents and to leave help at the door.
5. All writes go through the RPC functions. Add rate limiting on `nearby_requests` and `create_request`
   (e.g. in a Next.js route handler or an Edge Function).
6. Never log or display other users' emails, birth dates, or exact positions.

## Schema revision 2 (read supabase/SCHEMA_CHANGES.md)
- `complete_onboarding` now also takes `p_terms_version` and `p_privacy_version` (required checkboxes
  in onboarding linking to the Terms and Privacy pages; store the page version string).
- Block/report/push go through RPCs: `block_user`, `unblock_user`, `report`, `save_push_subscription`,
  `delete_push_subscription`. Use `can_send_message` / `free_text_allowed` to show or hide free text.
- Rate limiting already lives in the database (error `rate_limited`): show a friendly message.
- Profile screen must offer "Atsisiųsti mano duomenis" (`export_my_data`) and "Ištrinti paskyrą"
  (`delete_my_account`), and let users re-accept updated documents (`accept_document`).
- Guardian flow: Edge Function (service role) calls `issue_guardian_token(user)` and emails the link;
  the link page lets the guardian agree or refuse via `confirm_guardian(token, consent, version)`.
- Schedule `purge_old_data()` daily (pg_cron, scheduled automatically if the extension is enabled).
- SQL tests: `supabase/tests/security_test.sql`; extend it, never weaken it.
- Demo mode: with no Supabase env vars the app uses `src/lib/api/demo.ts` (browser-only, code 123456).
  Keep `Api` in `src/lib/types.ts` as the single interface; both backends must implement it.

## Screens (mobile first, desktop responsive)
1. Onboarding: email OTP login, name, birth date, guardian email if 14-17, skills the person can help with.
2. "Man reikia": category, urgency, text, radius picker (500 m / 1 km / 2 km) with map preview of the area,
   optional address note (shared only after someone accepts).
3. "Galiu padėti": map with approximate areas + list, sorted by urgency then distance, "Galiu padėti" with a
   safety confirmation sheet. Uses browser geolocation (ask politely, explain why).
4. Request detail after accept: exact location and note for the helper, chat (presets, free text only when
   allowed), "Atsisakau" (release) button.
5. "Mano": own requests with status, "Pagalba gauta, padėkoti" (complete + thanks), cancel, profile, skills.
6. Report and block on every request and chat.
Accessibility: base font 16px+, large touch targets, strong contrast, simple Lithuanian, dark mode.

## Look (owner's decision, 27 Dec 2026)
The background of every signed-in screen is a picture of the member's own town with its church (`TownBackground`,
`src/lib/town-photos.json`, files in `public/miestai/`); two hands in the sun (`/home/hero.jpg`) until a town is chosen or has a
picture. Text must not cover the town: the title is white in the sky, the rest sits in see-through dark panels at the bottom
(`PhotoScreen`; class `on-photo` in `globals.css` recolours everything inside it, `.card` becomes the panel, `.map-plain` keeps maps in
daylight colours). No "swipe" instruction, no icon menus, no bars; the two questions on the home screen are tappable. The app is swiped
sideways from screen to screen (`Pager`, `src/screens/`), each keeps its own address. The landing page keeps the picture cards
(`Hero`, `BigCard`, `Swipe`). Long reading pages stay plain. Sheets (dialogs) stay white.
A new town picture: portrait, sunny, free sky in the top quarter, calm bottom; only a free licence or the owner's own picture. AI pictures
have `"ai": true` (said under the picture), photos need `by`, `licence`, `source`. Modern churches: the architect also has rights
(non-commercial use only).

## Notifications
Wired by `supabase/pranesimai.sql`: triggers on `requests`, `messages`, `push_subscriptions` call the `notify` Edge Function (pg_net). Address,
shared secret and VAPID keys live in `push_config` (service role only; the function makes the keys itself, the app asks `push_public_key()`).
`PushInvite` on the home screen asks members to turn them on; a phone gets a first notification at once.
Web push to helpers in range when a request is created (`push_targets_for_request`, same rules as `nearby_requests`), to the author on accept and on new chat messages, and to the guardian by email
when a minor accepts a request (guardian_confirmed flow: email link sets `profile_private.guardian_confirmed`
via an Edge Function with the service role).

## Work plan (do in this order, commit after each)
1. Scaffold Next.js + Tailwind + PWA manifest + Supabase client, `.env.local` from `.env.example`.
2. Auth + onboarding wired to `complete_onboarding`.
3. "Man reikia" with radius picker, map preview, `create_request`.
4. "Galiu padėti" with `nearby_requests`, map, accept flow.
5. Chat with Realtime, release/complete/cancel, thanks.
6. Block/report, minors rules in UI, guardian email flow.
7. Web push, offline shell, Lighthouse PWA pass.
8. Tests: SQL tests (pgTAP or scripted) for nearby_requests radius logic, minor restrictions and RLS leaks
   (a second user must never read another user's `request_private`); component tests for main flows.
9. README with setup and deploy steps; Privacy Policy and Terms pages as drafts marked "needs legal review".
