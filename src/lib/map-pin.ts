import type { Coordinates } from "./maps";

export function validPin(value: unknown): value is Coordinates {
  const point = value as Coordinates | undefined;
  return !!point && Number.isFinite(point.lat) && Math.abs(point.lat) <= 90 &&
    Number.isFinite(point.lng) && Math.abs(point.lng) <= 180;
}

export function parsePin(text: string): Coordinates | undefined {
  const match = /^([-+]?\d{1,3}(?:\.\d+)?)\s*,\s*([-+]?\d{1,3}(?:\.\d+)?)$/.exec(text.trim());
  if (!match) return;
  const point = { lat: Number(match[1]), lng: Number(match[2]) };
  return validPin(point) ? point : undefined;
}

function webUrl(text: string) {
  if (text.length > 8192 || /[\\\s]/.test(text.trim())) return;
  try {
    const url = new URL(text);
    if (!url.port && !url.username && !url.password && /^https?:$/.test(url.protocol)) return url;
  } catch {
    return;
  }
}

// Only these reconstructed short-link paths may make outbound requests.
export function shortMapUrl(text: string) {
  const url = webUrl(text);
  if (!url) return;
  const { hostname, pathname } = url;
  if ((hostname === "maps.app.goo.gl" && /^\/[\w-]{4,128}\/?$/.test(pathname)) ||
      (hostname === "goo.gl" && /^\/maps\/[\w-]{4,128}\/?$/.test(pathname))) {
    return `https://${hostname}${pathname}`;
  }
}

export function googlePin(text: string): Coordinates | undefined {
  const url = webUrl(text);
  if (!url || !/^(?:(?:www|maps)\.)?google\.(?:com|co\.in|co\.uk|com\.au|ca|de|fr|in)$/.test(url.hostname)) return;
  if (!/^\/maps(?:\/|$)/.test(url.pathname) && !url.hostname.startsWith("maps.")) return;
  let path: string;
  try { path = decodeURIComponent(url.pathname); } catch { return; }
  const params = url.searchParams;
  // A route may also contain an origin and multiple intermediate stops.
  for (const key of ["destination", "daddr"]) {
    if (params.has(key)) return params.getAll(key).length === 1 ? parsePin(params.get(key)!) : undefined;
  }
  if (path.startsWith("/maps/dir/")) {
    const stops = path.slice(10).split("/").filter(part => !/^(?:@|data=)/.test(part));
    return stops.length >= 2 ? parsePin(stops.at(-1) ?? "") : undefined;
  }
  // @lat,lng and ll describe the camera, which can be far from the selected place.
  const data = path + "!" + (params.get("data") ?? "");
  const pins = [...data.matchAll(/!3d(-?[\d.]+)!4d(-?[\d.]+)(?=!|\/|$)/g)];
  if (pins.length) return pins.length === 1 ? parsePin(pins[0][1] + "," + pins[0][2]) : undefined;
  for (const key of ["query", "q"]) {
    if (params.has(key)) return params.getAll(key).length === 1 ? parsePin(params.get(key)!.replace(/^loc:/, "")) : undefined;
  }
  const place = /^\/maps\/(?:place|search)\/([^/]+)/.exec(path);
  return place ? parsePin(place[1].replaceAll("+", " ")) : undefined;
}

export async function expandMapPin(link: string, signal: AbortSignal, request = fetch) {
  let target = shortMapUrl(link);
  for (let hop = 0; target && hop < 3; hop++) {
    const response = await request(target, { redirect: "manual", cache: "no-store", signal });
    await response.body?.cancel();
    const location = response.headers.get("location");
    if (!location || response.status < 300 || response.status >= 400) return;
    const next = new URL(location, target).href;
    const pin = googlePin(next);
    if (pin) return pin;
    target = shortMapUrl(next);
  }
}
