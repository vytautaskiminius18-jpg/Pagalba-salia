import type { Api, VisitStep } from "./types";

/*
 * Anonymous daily totals (supabase/lankomumas.sql): how many people open the app, go to sign in, ask for a code and join.
 * Nothing is stored on the device and nothing about the person is sent: only the step and which ad was tapped.
 * Both variables live only until the page is closed.
 */
let source = "tiesiai";
const counted = new Set<VisitStep>();

/** The ad's page opens the app as "/?r=<slug>"; remembers the ad and tidies the address. */
export function readAdSource() {
  const slug = new URLSearchParams(window.location.search).get("r");
  if (!slug || !/^[a-z0-9-]{1,60}$/.test(slug)) return;
  source = slug;
  window.history.replaceState(window.history.state, "", window.location.pathname);
}

/** Robots (link previews, Vercel's screenshot after each release) are not visitors. */
const isRobot = () => navigator.webdriver === true || /bot|crawl|spider|headless|vercel|lighthouse|facebookexternalhit/i.test(navigator.userAgent);

export function countVisit(api: Api, step: VisitStep) {
  if (counted.has(step) || isRobot()) return;
  counted.add(step);
  api.countVisit(step, source).catch(() => undefined); // counting must never disturb the app
}

/** For tests. */
export function resetVisits() {
  source = "tiesiai";
  counted.clear();
}
