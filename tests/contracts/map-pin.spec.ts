import { expect, test } from "@playwright/test";
import { expandMapPin, googlePin, parsePin, shortMapUrl } from "../../src/lib/map-pin";

const point = { lat: -12.34567, lng: 77.12345 };
const short = "https://maps.app.goo.gl/Example123";
const base = "https://www.google.com/maps";

test("place marker wins over camera center and directions use the destination", () => {
  for (const url of [
    base + "/place/Hall/@1,2,17z/data=!4m2!3d-12.34567!4d77.12345!16sABC",
    base + "/search/?api=1&query=-12.34567%2C+77.12345",
    base + "/dir/?api=1&origin=1,2&destination=-12.34567,77.12345",
    base + "/dir/1,2/3,4/-12.34567,77.12345/@1,2,15z",
    base + "/place/-12.34567,+77.12345",
    "https://maps.google.co.in/?q=loc:-12.34567,77.12345",
  ]) expect(googlePin(url), url).toEqual(point);
  expect(parsePin("0, 0")).toEqual({ lat: 0, lng: 0 });
});

test("ambiguous or invalid links never invent pins", () => {
  for (const url of [
    base + "/@1,2,17z", base + "/place/Hall/@1,2,16z", base + "?ll=1,2",
    base + "/dir/1,2/", base + "/dir/1,2/Hall/@4,5,13z",
    base + "?q=91,0", base + "?q=0,-181", base + "?q=1,2&q=3,4",
    base + "/data=!3d1!4d2!3d3!4d4", base + "/%xx", "https://example.com/maps?q=1,2",
  ]) expect(googlePin(url), url).toBeUndefined();
});

test("only fixed Google short hosts and paths can be fetched", async () => {
  for (const url of ["https://maps.app.goo.gl.evil.test/abcd", short + "/more",
    "https://user@maps.app.goo.gl/test", "https://goo.gl/test", "https://maps.app.goo.gl:444/test"]) {
    expect(shortMapUrl(url)).toBeUndefined();
  }
  const calls: string[] = [];
  const redirect = (location: string) => async (url: RequestInfo | URL, options?: RequestInit) => {
    expect(options?.redirect).toBe("manual");
    calls.push(String(url));
    return Response.redirect(location);
  };
  const signal = new AbortController().signal;
  expect(await expandMapPin(short + "?g_st=abc", signal, redirect(base + "?q=-12.34567,77.12345"))).toEqual(point);
  expect(await expandMapPin(short, signal, redirect("https://example.com"))).toBeUndefined();
  expect(calls).toEqual([short, short]);
  expect(await expandMapPin(short, signal, redirect(short))).toBeUndefined();
  expect(calls).toHaveLength(5);
});
