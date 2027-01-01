import { googlePin, validPin } from "@/lib/map-pin";
import { isRealText, isSafeInvitationUrl } from "@/lib/publish-readiness";
import type { VenueData } from "@/types/wedding.types";

/** Resolve one destination for the map, directions and all-day calendar entry. */
export function venueDestination(venue: VenueData) {
  const link = isSafeInvitationUrl(venue.googleMapLink) ? venue.googleMapLink?.trim() : undefined;
  const pin = validPin(venue.coordinates) ? venue.coordinates : googlePin(link ?? "");
  const address = [venue.name, venue.address].filter(isRealText).join(", ");
  const query = pin ? `${pin.lat},${pin.lng}` : address;
  const directions = !pin && link ? link : query &&
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
  return {
    pin, query, directions,
    location: query || link || "",
    details: [pin && address, directions].filter(Boolean).join("\n"),
  };
}
