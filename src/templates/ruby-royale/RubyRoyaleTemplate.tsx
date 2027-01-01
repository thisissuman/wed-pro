"use client";

import { useRef, useState } from "react";
import { Great_Vibes } from "next/font/google";
import { MotionConfig } from "framer-motion";
import { InvitationOpener } from "@/components/invitation-opener";
import { resolveMusicPlayback } from "@/lib/default-music";
import { withEssentialSections } from "@/lib/invitations";
import { validReceptionDate } from "@/lib/reception-date";
import { safeInvitationForRendering } from "@/lib/publish-readiness";
import { TemplateThemeProvider } from "../shared/theme/ThemeProvider";
import { GallerySection } from "../royal/sections/GallerySection";
import { MusicPlayer } from "../royal/sections/MusicPlayer";
import type { TemplateProps } from "../types";
import { rubyTheme } from "./theme";
import { Cover, HeroSection, Letter, orderedCouple } from "./sections/Entrance";
import { PaperAssemblySection } from "./sections/PaperAssemblySection";
import { CalendarSection, Countdown } from "./sections/CalendarSection";
import { CoupleSection, StorySection, VenueSection } from "./sections/Details";
import { ScrollReveals } from "./ScrollReveals";
import { GlitterShower } from "./GlitterShower";
import { useCalendarChime } from "./useCalendarChime";
import "./ruby.css";

const script = Great_Vibes({
  weight: "400",
  subsets: ["latin"],
  variable: "--ruby-script",
  display: "swap",
});

export function RubyRoyaleTemplate({
  data,
  isPreview,
  bypassOpener,
  suppressMusicPlayer,
}: TemplateProps) {
  const { couple, hero, countdown, story, gallery, venue, receptionVenue, blessing, thankYou, music } =
    safeInvitationForRendering(data);
  const playMusic = useRef<() => void>(null);
  const chime = useCalendarChime();
  const [playing, setPlaying] = useState(false);
  const sections = withEssentialSections(data.sections, data.templateId);
  const names = orderedCouple(couple).map((side) => couple[side].name.trim());
  const initials = names
    .map((name) => Array.from(name)[0])
    .filter(Boolean)
    .join(" & ");
  const date = couple.weddingDate || countdown.targetDate?.slice(0, 10);

  const separate = validReceptionDate(date, couple.receptionDate) ? receptionVenue : undefined;

  return (
    <TemplateThemeProvider
      defaultTheme={rubyTheme}
      theme={data.theme}
      typographyScale={data.typography?.scale}
      className={`ruby ${script.variable}`}
    >
      <MotionConfig reducedMotion="user">
        <InvitationOpener
          slug={data.slug}
          isPreviewMode={isPreview}
          bypassOpener={bypassOpener}
          cover={<Cover initials={initials} />}
          onCoverActivate={(reducedMotion) => {
            playMusic.current?.();
            setPlaying(!reducedMotion && sections.showHero !== false);
          }}
        >
          {!bypassOpener && <GlitterShower />}
          {sections.showHero !== false && (
            <HeroSection couple={couple} hero={hero} playing={playing} setPlaying={setPlaying} />
          )}
          {/* TODO: Replace the personal frames with a generic demo animation before wider release. */}
          <PaperAssemblySection
            basePath="/media/ruby-royale/assembly-v4"
            embedded={bypassOpener}
          />
          {sections.showBlessing !== false && blessing.message && (
            <Letter embedded={bypassOpener} blessing={blessing} greeting={hero.subtitle} />
          )}
          <CalendarSection
            onReveal={chime.play}
            date={date}
            receptionDate={couple.receptionDate}
            initials={initials}
            names={names.join(" & ")}
            venue={venue}
            receptionVenue={separate}
            embedded={bypassOpener}
          />
          <ScrollReveals embedded={bypassOpener}>
            {sections.showCouple !== false && <CoupleSection couple={couple} embedded={bypassOpener} />}
            {sections.showStory !== false && <StorySection story={story} />}
            {sections.showGallery && <GallerySection gallery={gallery} externalReveal />}
            {sections.showVenue && (
              <>
                <VenueSection venue={venue} embedded={bypassOpener} event={separate ? "Marriage" : undefined} />
                {separate && <VenueSection venue={separate} embedded={bypassOpener} event="Reception" />}
              </>
            )}
            {(sections.showCountdown !== false || sections.showThankYou !== false) && (
              <footer className="ruby-end">
                {sections.showCountdown !== false && <Countdown countdown={countdown} />}
                {sections.showThankYou !== false && (
                  <div className="ruby-closing">
                    <h2>With love</h2>
                    <p>{thankYou.message}</p>
                    <strong>{names.join(" & ")}</strong>
                    {data.weddingHashtag && <p>{data.weddingHashtag}</p>}
                  </div>
                )}
              </footer>
            )}
          </ScrollReveals>
        </InvitationOpener>
        <MusicPlayer
          playRef={playMusic}
          onPlayRequest={bypassOpener ? undefined : chime.prepare}
          tapOnly
          music={resolveMusicPlayback(music)}
          embedded={bypassOpener}
          suppressed={suppressMusicPlayer}
          invitationId={data.id}
        />
      </MotionConfig>
    </TemplateThemeProvider>
  );
}
