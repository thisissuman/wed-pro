"use client";

import { useRef } from "react";
import { scrollPreviewToSection } from "@/features/dashboard/shared/preview-section-map";
import { ToggleRow } from "@/features/dashboard/shared/ToggleRow";
import { validReceptionDate } from "@/lib/reception-date";
import { EditorPanel } from "@/features/dashboard/shared/EditorPanel";
import { TextArea, TextInput } from "@/features/dashboard/shared/Inputs";
import { googlePin, shortMapUrl, validPin } from "@/lib/map-pin";
import type { useVenuePin } from "./useVenuePin";
import type { PanelProps } from "@/features/dashboard/shared/types";
import type { VenueData, WeddingEvent } from "@/types/wedding.types";

function copyEventToVenue(event: WeddingEvent) {
  return {
    name: event.venue?.trim() || event.title,
    address: event.address?.trim() ?? "",
  };
}

type Pin = ReturnType<typeof useVenuePin>;

export function VenuePanel({ draft, update, bare, pin, receptionPin }: PanelProps & {
  pin: Pin;
  receptionPin: Pin;
}) {
  const reception = draft.templateId === "ruby-royale" &&
    Boolean(draft.receptionVenue || validReceptionDate(draft.couple.weddingDate, draft.couple.receptionDate));
  const previous = useRef<{ id: string; venue: VenueData } | null>(null);
  const separate = draft.receptionVenue;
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
      {reception && <h3 className="font-heading text-xl text-champagne-gold">Marriage venue</h3>}
      <VenueFields draft={draft} update={update} field="venue" pin={pin} />
      {reception && (
        <div className="space-y-4 border-t border-champagne-gold/20 pt-5">
          <h3 className="font-heading text-xl text-champagne-gold">Reception venue</h3>
          <ToggleRow
            label="Same venue as marriage"
            description="Turn off to add a separate reception address and map."
            checked={!separate}
            onChange={(same) => {
              if (separate) previous.current = { id: draft.id, venue: separate };
              const saved = previous.current?.id === draft.id ? previous.current.venue : undefined;
              update(current => ({
                ...current,
                receptionVenue: same ? undefined : saved ?? { name: "", address: "" },
              }));
            }}
          />
          {separate && <VenueFields draft={draft} update={update} field="receptionVenue" pin={receptionPin} />}
        </div>
      )}
    </>
  );

  if (bare) return <div className="space-y-4">{content}</div>;

  return <EditorPanel title="Venue">{content}</EditorPanel>;
}

function VenueFields({ draft, update, field, pin }: PanelProps & {
  field: "venue" | "receptionVenue";
  pin: Pin;
}) {
  const venue = draft[field];
  if (!venue) return null;
  const { coordinates, googleMapLink = "" } = venue;
  const prefix = field === "venue" ? "" : "Reception ";
  function edit(key: "name" | "address", value: string) {
    update(current => current[field]
      ? { ...current, [field]: { ...current[field], [key]: value } }
      : current);
  }
  return (
    <div className="space-y-4" onFocusCapture={() => scrollPreviewToSection(field)}>
      <TextInput
        label={prefix + "Venue Name"} validationPath={field + ".name"}
        value={venue.name}
        onChange={(value) => edit("name", value)}
      />
      <TextArea
        label={prefix + "Venue Address"} validationPath={field + ".address"}
        value={venue.address}
        onChange={(value) => edit("address", value)}
      />
      <TextInput
        label={prefix + "Google Map Link"} validationPath={field + ".googleMapLink"}
        value={venue.googleMapLink ?? ""}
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
    </div>
  );
}
