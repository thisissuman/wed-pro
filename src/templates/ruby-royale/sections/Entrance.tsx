import Image from "next/image";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import type { CoupleData } from "@/types/wedding.types";
import { isValidDisplayUrl } from "@/lib/media-url";
import { PREVIEW_SECTION_IDS } from "@/templates/shared/sections/preview-ids";
import type { BlessingSectionContract, HeroSectionContract } from "@/templates/shared/sections/types";

export function orderedCouple(couple: CoupleData) {
  return couple.family?.displayOrder === "bride-first"
    ? (["bride", "groom"] as const)
    : (["groom", "bride"] as const);
}

const glitter = "/media/ruby-royale/film-ruby-first.webp";
const finalFrame = "/media/ruby-royale/film-ruby-last.webp";

export function Cover({ initials }: { initials: string }) {
  return (
    <div className="ruby-cover" aria-hidden="true">
      <div className="ruby-seal">
        <span className="ruby-label">The wedding of</span>
        <strong>{initials || "♡"}</strong>
      </div>
      <p>Tap the glitter</p>
    </div>
  );
}

interface FilmControls {
  playing: boolean;
  setPlaying: (value: boolean) => void;
}

function FirstDance({
  setPlaying,
  onReveal,
}: Pick<FilmControls, "setPlaying"> & {
  onReveal: (visible: boolean) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useLayoutEffect(() => {
    const video = ref.current;
    if (!video) return;
    let active = true;
    const finish = () => {
      if (active) setPlaying(false);
    };
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    preference.addEventListener("change", finish);
    // A stalled connection or blocked inline playback must never strand guests.
    const timeout = window.setTimeout(finish, 15000);
    void video.play().catch(finish);
    return () => {
      active = false;
      window.clearTimeout(timeout);
      preference.removeEventListener("change", finish);
      video.pause();
    };
  }, [setPlaying]);

  return (
    <video
      ref={ref}
      src="/media/ruby-royale/film-ruby2.mp4"
      poster={glitter}
      muted
      playsInline
      disablePictureInPicture
      aria-label="The curtains open on a first dance"
      onTimeUpdate={(event) => onReveal(event.currentTarget.currentTime >= 2.2)}
      onEnded={(event) => {
        const hero = event.currentTarget.closest("section");
        const next = hero?.nextElementSibling;
        setPlaying(false);
        // Never take over scrolling if the guest moved on during the dance.
        if (!hero || !next?.matches("[data-assembly-stage]") ||
            Math.abs(hero.getBoundingClientRect().top) > 16 ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        // The studio header scroll padding also applies on full-screen guest routes.
        window.scrollBy({ top: next.getBoundingClientRect().top, behavior: "smooth" });
      }}
      onError={() => setPlaying(false)}
    />
  );
}

export function HeroSection({
  couple,
  hero,
  playing,
  setPlaying,
}: Pick<HeroSectionContract, "hero" | "couple"> & FilmControls) {
  const [failed, setFailed] = useState<string>();
  const [revealed, setRevealed] = useState(false);
  const source = hero.backgroundMedia?.trim();
  const photo = source && isValidDisplayUrl(source) && source !== failed ? source : undefined;
  const [first, second] = orderedCouple(couple);
  return (
    <section id={PREVIEW_SECTION_IDS.hero} className="ruby-hero" data-opening={playing && !revealed}>
      <div className="ruby-portrait">
        <Image
          src={photo || finalFrame}
          fill
          priority
          alt=""
          unoptimized={Boolean(photo)}
          onError={() => setFailed(source)}
          sizes="(min-width: 900px) 50vw, 100vw"
        />
        {photo && (
          <div className="absolute inset-0 bg-black" style={{ opacity: hero.overlayOpacity ?? 0.35 }} />
        )}
        {playing && <FirstDance setPlaying={setPlaying} onReveal={setRevealed} />}
      </div>
      <div className="ruby-heading">
        <h1
          className={
            Math.max(couple[first].name.length, couple[second].name.length) > 16
              ? "ruby-long"
              : undefined
          }
        >
          <span>{couple[first].name}</span>
          <em>&amp;</em>
          <span>{couple[second].name}</span>
        </h1>
      </div>
      {!playing && (
        <button
          type="button"
          className="ruby-film-control"
          onClick={(event) => {
            // Replay can be tapped while only the bottom of the film is visible.
            event.currentTarget.closest("section")?.scrollIntoView({ block: "start", behavior: "instant" });
            setRevealed(false);
            setPlaying(true);
          }}
        >
          <RotateCcw size={16} />
          Replay film
        </button>
      )}
    </section>
  );
}

export function Letter({ blessing, greeting, embedded }: BlessingSectionContract & {
  greeting?: string;
  embedded?: boolean;
}) {
  const envelope = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: envelope,
    offset: ["start 0.92", "start 0.22"],
  });
  // Ease both directions so a quick swipe cannot snap the letter open.
  const reveal = useSpring(scrollYProgress, {
    stiffness: 32,
    damping: 12,
    restDelta: 0.0005,
    restSpeed: 0.003,
  });
  const y = useTransform(reveal, [0, 1], ["55cqw", "0cqw"]);
  return (
    <section className="ruby-letter" id={PREVIEW_SECTION_IDS.blessing}>
      <div ref={envelope} className="ruby-envelope">
        <div className="ruby-pocket">
          <motion.blockquote
            className="ruby-note"
            style={{ y: embedded ? 0 : y }}
          >
            <Image src="/media/ruby-royale/pearl-pin.webp" alt="" width={58} height={41} />
            <strong>{greeting?.trim() || "Dear family & friends"}</strong>
            <p>{blessing.message}</p>
            {blessing.from && <cite>{blessing.from}</cite>}
          </motion.blockquote>
        </div>
      </div>
    </section>
  );
}
