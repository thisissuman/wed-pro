import { useEffect, useState } from "react";
import { googlePin, parsePin, shortMapUrl, validPin } from "@/lib/map-pin";
import type { WeddingData } from "@/types/wedding.types";
import type { DraftUpdater } from "../shared/types";

// Keep the lookup alive when the owner changes editor panels or opens mobile preview.
export function useVenuePin(draft: WeddingData | null, update: DraftUpdater) {
  const [lookup, setLookup] = useState<{ id: string; link: string }>();
  const [failure, setFailure] = useState("");
  const id = draft?.id;
  const link = draft?.venue.googleMapLink ?? "";
  const pending = !!lookup && lookup.id === id && lookup.link === link;

  function changeLink(input: string, retry = false) {
    if (!id || (!retry && input === link)) return;
    const raw = parsePin(input);
    const value = raw ? `https://www.google.com/maps/search/?api=1&query=${raw.lat},${raw.lng}` : input;
    const coordinates = raw ?? googlePin(value);
    setFailure("");
    setLookup(shortMapUrl(value) ? { id, link: value } : undefined);
    update(current => ({
      ...current,
      venue: { ...current.venue, googleMapLink: value, coordinates },
    }));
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
        update(current => current.id === id && current.venue.googleMapLink === link
          ? { ...current, venue: { ...current.venue, coordinates } }
          : current);
      } catch {
        if (!controller.signal.aborted) setFailure(link);
      } finally {
        if (!controller.signal.aborted) setLookup(undefined);
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [id, link, pending, update]);

  return { changeLink, pending, failed: !!link && failure === link };
}
