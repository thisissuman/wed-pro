import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/templates/royal/hooks/usePrefersReducedMotion";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion";
import { CalendarPlus } from "lucide-react";
import { formatWeddingDate } from "@/lib/format-wedding-date";
import { isCalendarDate } from "@/lib/publish-readiness";
import { PREVIEW_SECTION_IDS } from "@/templates/shared/sections/preview-ids";
import type { CountdownSectionContract } from "@/templates/shared/sections/types";
import type { VenueData } from "@/types/wedding.types";

export function Countdown({ countdown }: CountdownSectionContract) {
  const [now, setNow] = useState<number>();
  const target = Date.parse(countdown.targetDate);
  useEffect(() => {
    if (!Number.isFinite(target)) return;
    let timer: number;
    function tick() {
      const current = Date.now();
      setNow(current);
      if (current < target) timer = window.setTimeout(tick, 1000);
    }
    timer = window.setTimeout(tick, 0);
    return () => window.clearTimeout(timer);
  }, [target]);

  if (!now || !isCalendarDate(countdown.targetDate) || target <= now) return null;
  const seconds = Math.floor((target - now) / 1000);
  const values = [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ];
  return (
    <div id={PREVIEW_SECTION_IDS.countdown} className="ruby-countdown">
      <h2>
        {countdown.label && countdown.label !== "Counting Down to Forever"
          ? countdown.label
          : "Until we meet"}
      </h2>
      <dl>
        {["Days", "Hours", "Mins", "Secs"].map((unit, index) => (
          <div key={unit}>
            <dt>{unit}</dt>
            <dd>{String(values[index]).padStart(2, "0")}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Treat a wedding day as a civil date, independent of the guest's timezone.
function Month({ start, selected }: { start: Date; selected?: number }) {
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return (
    <div className="ruby-paper">
      <h3>{formatWeddingDate(start.toISOString(), "UTC", { month: "long", year: "numeric" })}</h3>
      <div className="ruby-days" aria-hidden="true">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((label) => (
          <b key={label}>{label}</b>
        ))}
        {Array.from({ length: end.getUTCDate() }, (_, index) => (
          <span
            key={index}
            style={index === 0 ? { gridColumnStart: start.getUTCDay() + 1 } : undefined}
            className={selected === index + 1 ? "ruby-day" : undefined}
          >
            {index + 1}
            {selected === index + 1 && (
              <span className="ruby-glitter">
                {Array.from({ length: 14 }, (_, i) => (
                  <i key={i} style={{ transform: `rotate(${(i * 360) / 14}deg)` }} />
                ))}
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

function Leaf({
  month,
  before,
  progress,
}: {
  month: Date;
  before: number;
  progress: MotionValue<number>;
}) {
  const start = new Date(month);
  start.setUTCMonth(start.getUTCMonth() - before);
  // Reserve the end of the scroll for the highlighted date and calendar link.
  const begin = (4 - before) * 0.21;
  const rotateX = useTransform(progress, [begin, begin + 0.21], [0, 115]);
  return (
    <motion.div className="ruby-leaf" aria-hidden="true" style={{ rotateX }}>
      <Month start={start} />
    </motion.div>
  );
}

interface CalendarProps {
  embedded?: boolean;
  initials: string;
  date?: string;
  names: string;
  venue: VenueData;
}

export function CalendarSection(props: CalendarProps) {
  if (!props.date || !isCalendarDate(props.date)) return null;
  return <CalendarBook {...props} date={props.date.slice(0, 10)} />;
}

function CalendarBook({ date, initials, names, venue, embedded }: CalendarProps & { date: string }) {
  const track = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const animate = !embedded && !reduced;
  const [arrived, setArrived] = useState(false);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (value) => setArrived(value >= 0.81));

  const wedding = new Date(date.slice(0, 10) + "T00:00:00Z");
  const month = new Date(wedding);
  month.setUTCDate(1);
  const tomorrow = new Date(wedding);
  tomorrow.setUTCDate(wedding.getUTCDate() + 1);
  const compact = (day: Date) => day.toISOString().slice(0, 10).replaceAll("-", "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Wedding of ${names}`,
    dates: `${compact(wedding)}/${compact(tomorrow)}`,
    location: [venue.name, venue.address].filter(Boolean).join(", "),
  });

  return (
    <section
      ref={track}
      className="ruby-calendar"
      data-turns={animate}
      data-arrived={!animate || arrived}
    >
      <div className="ruby-desk">
        <h2>Save the date</h2>
        <div className="ruby-book">
          <div className="ruby-binding" aria-hidden="true">
            {initials || "♡"}
          </div>
          <div className="ruby-stack">
            <Month start={month} selected={wedding.getUTCDate()} />
            {animate &&
              [1, 2, 3, 4].map((before) => (
                <Leaf key={before} before={before} month={month} progress={scrollYProgress} />
              ))}
          </div>
        </div>
        <div className="ruby-save">
          <time dateTime={date}>{formatWeddingDate(date, "UTC", { dateStyle: "full" })}</time>
          <a
            className="ruby-action inline-flex"
            href={`https://calendar.google.com/calendar/render?${params}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <CalendarPlus size={17} />
            Add to Google Calendar
          </a>
        </div>
      </div>
    </section>
  );
}
