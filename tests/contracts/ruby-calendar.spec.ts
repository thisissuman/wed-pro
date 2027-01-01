import { expect, test } from "@playwright/test";
import { calendarLabel, calendarPages, calendarRange } from "../../src/templates/ruby-royale/calendar";
import { venueDestination } from "../../src/templates/ruby-royale/venue";

test("Ruby maps, routes and calendar locations use the same destination", () => {
  const hall = { name: "Lake & Garden", address: "10 Main Road" };
  const pinned = venueDestination({ ...hall, googleMapLink: "https://www.google.com/maps?q=-30,0" });
  expect(pinned.details).toContain(hall.address);
  const street = venueDestination(hall);
  for (const location of [pinned, street]) {
    expect(new URL(location.directions).searchParams.get("destination")).toBe(location.query);
    expect(location.location).toBe(location.query);
    expect(location.details).toContain(location.directions);
  }
  expect(pinned.query).toBe("-30,0");
  expect(street.query).toBe("Lake & Garden, 10 Main Road");
  const legacy = venueDestination({ ...hall, googleMapLink: "https://maps.app.goo.gl/Test" });
  expect(legacy.directions).toBe("https://maps.app.goo.gl/Test");
  expect(venueDestination({ ...hall, googleMapLink: "javascript:alert(1)" })).toEqual(street);
});

test("Ruby groups marriage and reception on one page with independent all-day dates", () => {
  const pages = calendarPages("2027-01-26T19:00:00+05:30", "2027-01-27");
  expect(pages).toEqual([[
    { label: "Marriage", date: "2027-01-26" },
    { label: "Reception", date: "2027-01-27" },
  ]]);
  expect(pages[0].map(calendarLabel)).toEqual(["26th January 2027", "27th January 2027"]);
  expect(pages[0].map(entry => calendarRange(entry.date))).toEqual(["20270126/20270127", "20270127/20270128"]);
});

test("Ruby ignores absent, malformed and earlier receptions", () => {
  for (const date of [undefined, "", "2027-01-25", "2027-02-29", "invalid", "2027-02-01T00:00:00Z"]) {
    expect(calendarPages("2027-01-26", date)).toEqual([[{ date: "2027-01-26" }]]);
  }
  expect(calendarPages("2027-02-30", "2027-03-02")).toEqual([]);
});

test("Ruby handles a shared day, leap years and dates in different months", () => {
  const shared = calendarPages("2028-02-29", "2028-02-29");
  expect(shared[0].map(entry => entry.label)).toEqual(["Marriage", "Reception"]);
  expect(calendarRange("2028-02-29")).toBe("20280229/20280301");
  const split = calendarPages("2027-12-31", "2028-01-01");
  expect(split.map(page => page.map(calendarLabel))).toEqual([["31st December 2027"], ["1st January 2028"]]);
  expect(calendarRange("2027-12-31")).toBe("20271231/20280101");
  for (const day of [11, 12, 13]) {
    expect(calendarLabel({ label: "Marriage", date: `2027-01-${day}` })).toBe(`${day}th January 2027`);
  }
});
