"use client";

import { EditorPanel } from "@/features/dashboard/shared/EditorPanel";
import { TextArea, TextInput } from "@/features/dashboard/shared/Inputs";
import { googlePin, shortMapUrl, validPin } from "@/lib/map-pin";
import type { useVenuePin } from "./useVenuePin";
import type { PanelProps } from "@/features/dashboard/shared/types";
import type { WeddingEvent } from "@/types/wedding.types";

function copyEventToVenue(event: WeddingEvent) {
  return {
    name: event.venue?.trim() || event.title,
    address: event.address?.trim() ?? "",
  };
}

export function VenuePanel({ draft, update, bare, pin }: PanelProps & { pin: ReturnType<typeof useVenuePin> }) {
  const { coordinates } = draft.venue;
  const googleMapLink = draft.venue.googleMapLink ?? "";
  const copyableEvents = draft.events.filter(
    (e) =>
      e.type !== "sangeet" &&
      (e.venue?.trim() || e.address?.trim() || e.googleMapLink?.trim())
  );

  const content = (
    <>
      {copyableEvents.length > 0 && (
        <div className="rounded-xl border border-champagne-gold/10 bg-champagne-gold/5 p-4 space-y-3">
          <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-on-surface-variant/60">
            Copy from event
          </span>
          <div className="flex flex-wrap gap-2">
            {copyableEvents.map((event) => (
              <button
                key={event.id}
                type="button"
                onClick={() => {
                  const copied = copyEventToVenue(event);
                  pin.changeLink(event.googleMapLink?.trim() ?? "", true);
                  update((current) => ({
                    ...current,
                    venue: { ...current.venue, ...copied },
                  }));
                }}
                className="inline-flex min-h-11 items-center rounded-full border border-champagne-gold/25 px-4 py-2 text-xs font-semibold text-champagne-gold transition hover:bg-champagne-gold/10"
              >
                {event.title}
              </button>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-on-surface-variant/55">
            Pulls venue name, address, and map link from that event.
          </p>
        </div>
      )}
      <TextInput
        label="Venue Name" validationPath="venue.name"
        value={draft.venue.name}
        onChange={(value) =>
          update((current) => ({
            ...current,
            venue: { ...current.venue, name: value },
          }))
        }
      />
      <TextArea
        label="Venue Address" validationPath="venue.address"
        value={draft.venue.address}
        onChange={(value) =>
          update((current) => ({
            ...current,
            venue: { ...current.venue, address: value },
          }))
        }
      />
      <TextInput
        label="Google Map Link" validationPath="venue.googleMapLink"
        value={draft.venue.googleMapLink ?? ""}
        onChange={pin.changeLink}
        inputMode="url"
        helperText="Paste a Google Maps share link or a latitude, longitude pair."
      />
      <div role="status" className="text-sm leading-relaxed">
        {pin.pending ? "Finding the venue pin…" : validPin(coordinates) ? (
          <p>Pin found at {coordinates.lat}, {coordinates.lng}. Check the location in Preview.</p>
        ) : googleMapLink.trim() ? (
          <>
            <p>{pin.failed ? "Could not resolve this link." : "No exact pin selected."} The address preview may differ from the link. Drop a pin in Google Maps and paste its coordinates here.</p>
            {(shortMapUrl(googleMapLink) || googlePin(googleMapLink)) && (
              <button type="button" className="min-h-11 underline" onClick={() => pin.changeLink(googleMapLink, true)}>
                Find pin from link
              </button>
            )}
          </>
        ) : null}
      </div>
    </>
  );

  if (bare) return <div className="space-y-4">{content}</div>;

  return <EditorPanel title="Venue">{content}</EditorPanel>;
}
