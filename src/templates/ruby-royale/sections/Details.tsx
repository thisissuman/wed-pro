import Image from "next/image";
import { motion } from "framer-motion";
import { useState } from "react";
import { MapPin } from "lucide-react";
import { googleMapsUrl } from "@/lib/maps";
import { isValidDisplayUrl } from "@/lib/media-url";
import { isRealText, isSafeInvitationUrl } from "@/lib/publish-readiness";
import { PREVIEW_SECTION_IDS } from "@/templates/shared/sections/preview-ids";
import type {
  CoupleSectionContract,
  StorySectionContract,
  VenueSectionContract,
} from "@/templates/shared/sections/types";
import { orderedCouple } from "./Entrance";

function Photo({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState<string>();
  if (
    !src ||
    src === failed ||
    (!isValidDisplayUrl(src) && !/^\/media\/ruby-royale\/(bride|groom)\.webp$/.test(src))
  )
    return null;
  return (
    <div className="ruby-photo">
      <Image
        src={src}
        alt={alt}
        onError={() => setFailed(src)}
        fill
        sizes="(max-width: 480px) 80vw, 420px"
        unoptimized
      />
    </div>
  );
}

const rise = {
  initial: { y: 36, opacity: 0 },
  whileInView: { y: 0, opacity: 1 },
  viewport: { once: true, margin: "-24px" },
  transition: { duration: 0.7 },
};

export function CoupleSection({ couple }: CoupleSectionContract) {
  return (
    <section id={PREVIEW_SECTION_IDS.couple} className="ruby-section ruby-couple">
      <h2>The couple</h2>
      <div className="ruby-pair">
        {orderedCouple(couple).map((side) => {
          const person = couple[side];
          const family = couple.family?.[side];
          const parents = [family?.fatherName, family?.motherName].filter(Boolean).join(" & ");
          return (
            <motion.article {...rise} key={side}>
              <Photo src={person.photo} alt={person.name} />
              <p className="ruby-label">{person.heroText}</p>
              <h3>{person.name}</h3>
              <p>
                {parents ? `${side === "bride" ? "Daughter" : "Son"} of ${parents}` : person.parentNames}
              </p>
              {couple.family?.includeGrandparents && family?.grandparentsNames && (
                <p>
                  {side === "bride" ? "Granddaughter" : "Grandson"} of {family.grandparentsNames}
                </p>
              )}
              {person.bio && <p className="italic">{person.bio}</p>}
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}

export function StorySection({ story }: StorySectionContract) {
  if (!story.timeline.length && !story.quote) return null;
  return (
    <section id={PREVIEW_SECTION_IDS.story} className="ruby-section ruby-story">
      <h2>{story.heading || "Our story"}</h2>
      {story.quote && <p className="italic">{story.quote}</p>}
      {story.timeline.map((item) => (
        <motion.article {...rise} key={item.id}>
          <Photo src={item.photo} alt="" />
          <p className="ruby-label">{item.date}</p>
          <h3>{item.title}</h3>
          <p>{item.description}</p>
        </motion.article>
      ))}
    </section>
  );
}

export function VenueSection({ venue, embedded }: VenueSectionContract & { embedded?: boolean }) {
  const { coordinates, googleMapLink, name, address } = venue;
  const point =
    coordinates &&
    Number.isFinite(coordinates.lat) &&
    Number.isFinite(coordinates.lng) &&
    Math.abs(coordinates.lat) <= 90 &&
    Math.abs(coordinates.lng) <= 180
      ? coordinates
      : undefined;
  const query = point ? `${point.lat},${point.lng}` : [name, address].filter(isRealText).join(", ");
  const url =
    googleMapsUrl({ label: name, coordinates: point, googleMapLink: googleMapLink || undefined }) ||
    (query && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`);
  const [requested, setRequested] = useState("");
  return (
    <section id={PREVIEW_SECTION_IDS.venue} className="ruby-section ruby-venue">
      <h2>The venue</h2>
      <h3>{name}</h3>
      <p>{address}</p>
      {query &&
        (embedded && requested !== query ? (
          <button type="button" className="ruby-action" onClick={() => setRequested(query)}>
            Preview Google Map
          </button>
        ) : (
          <iframe
            loading="lazy"
            referrerPolicy="no-referrer"
            title={`Google Map of ${name}`}
            src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed&z=15`}
          />
        ))}
      {url && isSafeInvitationUrl(url) && (
        <a className="ruby-action inline-flex" href={url} target="_blank" rel="noopener noreferrer">
          <MapPin size={16} />
          Get directions
        </a>
      )}
    </section>
  );
}
