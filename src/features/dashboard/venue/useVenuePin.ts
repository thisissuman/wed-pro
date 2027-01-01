import { useEffect, useState } from "react";
import { googlePin, parsePin, shortMapUrl, validPin } from "@/lib/map-pin";
import type { WeddingData } from "@/types/wedding.types";
import type { DraftUpdater } from "../shared/types";

// Keep the lookup alive when the owner changes editor panels or opens mobile preview.
export function useVenuePin(draft: WeddingData | null, update: DraftUpdater, field: "venue" | "receptionVenue" = "venue") {
  const [lookup, setLookup] = useState<{ id: string; link: string }>();
  const [failure, setFailure] = useState("");
  const id = draft?.id;
  const link = draft?.[field]?.googleMapLink ?? "";
  const pending = !!lookup && lookup.id === id && lookup.link === link;

  function changeLink(input: string, retry = false) {
    if (!id || (!retry && input === link)) return;
    const raw = parsePin(input);
    const value = raw ? `https://www.google.com/maps/search/?api=1&query=${raw.lat},${raw.lng}` : input;
    const coordinates = raw ?? googlePin(value);
    setFailure("");
    setLookup(shortMapUrl(value) ? { id, link: value } : undefined);
    update(current => {
      const venue = current[field];
      return current.id === id && venue
        ? { ...current, [field]: { ...venue, googleMapLink: value, coordinates } }
        : current;
    });
  }

  useEffect(() => {
    if (!pending) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/maps/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ link }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(9000)]),
        });
        const coordinates: unknown = response.ok ? await response.json() : null;
        if (!validPin(coordinates)) throw new Error();
        if (controller.signal.aborted) return;
        update(current => {
          const venue = current[field];
          return current.id === id && venue && venue.googleMapLink === link
            ? { ...current, [field]: { ...venue, coordinates } }
            : current;
        });
      } catch {
        if (!controller.signal.aborted) setFailure(link);
      } finally {
        if (!controller.signal.aborted) setLookup(undefined);
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [field, id, link, pending, update]);

  return { changeLink, pending, failed: !!link && failure === link };
}
