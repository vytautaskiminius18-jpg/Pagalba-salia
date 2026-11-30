export function distanceLabel(m: number): string {
  if (m < 1000) return `~${Math.max(50, Math.round(m / 50) * 50)} m`;
  return `~${(m / 1000).toFixed(1).replace(".", ",")} km`;
}

export function agoLabel(iso: string, now = Date.now()): string {
  const min = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (min < 1) return "ką tik";
  if (min < 60) return `prieš ${min} min.`;
  const h = Math.round(min / 60);
  if (h < 24) return `prieš ${h} val.`;
  const d = Math.round(h / 24);
  return d === 1 ? "vakar" : `prieš ${d} d.`;
}

export function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString("lt-LT", { hour: "2-digit", minute: "2-digit" });
}

export function ageYears(birth: string, today = new Date()): number {
  const b = new Date(birth + "T00:00:00");
  let a = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) a--;
  return a;
}

/** Meters between two points (haversine). Used only for drawing, never sent anywhere. */
export function metersBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000, toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}
