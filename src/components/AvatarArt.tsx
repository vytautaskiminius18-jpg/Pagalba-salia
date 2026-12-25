import { useId } from "react";
import { BACKGROUND, CLOTHES, EYES, FACES, HAIRS, HAIRSTYLES, SKINS } from "@/lib/avatar";
import { TOON } from "@/lib/avatarToon";

const BEARDS = ["", TOON.beard.moustacheTwirl, TOON.beard.fullBeard, TOON.beard.chin, TOON.beard.chinMoustache, TOON.beard.longBeard];
const OUTFITS = Object.values(TOON.clothes);

const both = (s: string) => s + `<g transform="matrix(-1 0 0 1 767 0)">${s}</g>`;
/** Large open eyes in the chosen colour, with or without lashes. The highlights are not mirrored. */
const openEyes = (lashes: boolean) =>
  both(
    '<path d="M321.5 373.47c29 10 22.500 53 22.500 53s-8 21-52.500 11c-27.150-6.100-26.500-41-26.500-41s27.500-33 56.500-23" fill="#fbf8f1"/>' +
      '<circle cx="312" cy="410" r="27" fill="@eye@"/><circle cx="312" cy="410" r="25.500" stroke="#000" stroke-opacity=".28" stroke-width="3"/><circle cx="312" cy="410" r="14" fill="#1d1010"/>' +
      (lashes
        ? '<path d="M266.5 380.97h7s22.060-25.120 53-8c23.500 13 18 43 18 43s1.250-43-37-43-37.500 46-37.500 46-3.180-5.550-4.250-9.750L263 398.470l-10-7.500h18.500z" fill="#33201c"/>'
        : '<path d="M265 401c6-20 23-32 43-32 23 0 38 16 37 45" stroke="#33201c" stroke-width="7" stroke-linecap="round"/>'),
  ) + '<circle cx="303" cy="400" r="7.500" fill="#fff"/><circle cx="446" cy="400" r="7.500" fill="#fff"/>';
const EYE_ART = { lashes: openEyes(true), plain: openEyes(false), bow: TOON.eyes.bow, humble: TOON.eyes.humble };
const SMILE =
  '<path d="M333 500q51 40 102 0" stroke="#6b2f2a" stroke-width="8" stroke-linecap="round"/><path d="M326 497q6 0 9 6M442 497q-6 0-9 6" stroke="#6b2f2a" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/><path d="M364 538q20 7 40 0" stroke="#000" stroke-opacity=".18" stroke-width="6" stroke-linecap="round"/>';
const BLUSH = '<ellipse cx="268" cy="474" rx="30" ry="17" fill="#e2574c" fill-opacity=".16"/><ellipse cx="499" cy="474" rx="30" ry="17" fill="#e2574c" fill-opacity=".16"/>';

const lens = (d: string, dark = false) =>
  both(`<path d="${d}" fill="${dark ? "#1b1d22" : "#fff"}" fill-opacity="${dark ? 0.9 : 0.14}" stroke="#2b2422" stroke-width="9"/>`) +
  '<path d="M365 404q18-12 37 0M240 400l-26-8M527 400l26-8" stroke="#2b2422" stroke-width="9" stroke-linecap="round"/>';
const ROUND = "M243 412a61 61 0 1 0 122 0a61 61 0 1 0-122 0z";
const SQUARE = "M252 364h100q14 0 14 14c0 52-14 84-60 84s-66-30-68-84q0-14 14-14z";
const GLASSES = ["", lens(ROUND), lens(SQUARE), lens(SQUARE, true)];

/** The avatar picture. Every part is a constant drawing; the code only chooses between them. */
export function AvatarArt({ parts, size }: { parts: number[]; size: number }) {
  const id = useId().replace(/[^\w-]/g, "");
  const [face, skin, hair, hairColor, eyes, beard, glasses, outfit, outfitColor, background] = parts;
  const { eyes: look, mouth, brows } = FACES[face];
  const { front, back } = HAIRSTYLES[hair];
  const colors: Record<string, string> = { hair: HAIRS[hairColor], skin: SKINS[skin], clothes: CLOTHES[outfitColor], eye: EYES[eyes], id };
  const art = [
    back ? `<g transform="translate(0 10)">${TOON.rearHair[back]}</g>` : "",
    TOON.body.body,
    TOON.head.head,
    OUTFITS[outfit],
    BLUSH,
    mouth === "laugh" ? TOON.mouth.laugh : SMILE,
    BEARDS[beard],
    EYE_ART[look],
    TOON.eyebrows[brows],
    TOON.hair[front],
    GLASSES[glasses],
  ]
    .join("")
    .replace(/@(\w+)@/g, (_, k: string) => colors[k]);
  return (
    <svg
      viewBox={front === "bun" ? "-1 -45 770 770" : "34 20 700 700"}
      width={size}
      height={size}
      fill="none"
      className="block shrink-0 rounded-full"
      style={{ background: BACKGROUND[background] }}
      aria-hidden
      dangerouslySetInnerHTML={{ __html: art }}
    />
  );
}
