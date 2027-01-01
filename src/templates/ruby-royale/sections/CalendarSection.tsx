import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/templates/royal/hooks/usePrefersReducedMotion";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion";
import { CalendarPlus } from "lucide-react";
import { formatWeddingDate } from "@/lib/format-wedding-date";
import { calendarLabel, calendarPages, calendarRange, type CalendarEntry } from "../calendar";
import { isCalendarDate } from "@/lib/publish-readiness";
import { PREVIEW_SECTION_IDS } from "@/templates/shared/sections/preview-ids";
import type { CountdownSectionContract } from "@/templates/shared/sections/types";
import { venueDestination } from "../venue";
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
function Month({ start, entries = [] }: { start: Date; entries?: CalendarEntry[] }) {
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return (
    <div className="ruby-paper">
      <h3>{formatWeddingDate(start.toISOString(), "UTC", { month: "long", year: "numeric" })}</h3>
      <div className="ruby-days" aria-hidden="true">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((label) => (
          <b key={label}>{label}</b>
        ))}
        {Array.from({ length: end.getUTCDate() }, (_, index) => {
          const entry = entries.find(({ date }) => Number(date.slice(-2)) === index + 1);
          const marker = entry?.label === "Reception" ? "ruby-day ruby-day-reception" : "ruby-day";
          return (
            <span
              key={index}
              style={index === 0 ? { gridColumnStart: start.getUTCDay() + 1 } : undefined}
              className={entry ? marker : undefined}
            >
              {index + 1}
              {entry && (
                <span className="ruby-glitter">
                  {Array.from({ length: 14 }, (_, i) => (
                    <i key={i} style={{ transform: `rotate(${(i * 360) / 14}deg)` }} />
                  ))}
                </span>
              )}
            </span>
          );
        })}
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
  // WebKit can continue painting the back of a turned sheet above the heading.
  const opacity = useTransform(rotateX, [85, 90], [1, 0]);
  return (
    <motion.div className="ruby-leaf" aria-hidden="true" style={{ rotateX, opacity }}>
      <Month start={start} />
    </motion.div>
  );
}

interface CalendarProps {
  embedded?: boolean;
  onReveal: () => void;
  initials: string;
  date?: string;
  receptionDate?: string;
  names: string;
  venue: VenueData;
  receptionVenue?: VenueData;
}

export function CalendarSection({ date, receptionDate, ...props }: CalendarProps) {
  return calendarPages(date, receptionDate).map((entries, index) => (
    <CalendarBook
      key={entries[0].date.slice(0, 7)}
      {...props}
      entries={entries}
      embedded={props.embedded || index > 0}
    />
  ));
}

function CalendarLink({ entry, names, venue }: Pick<CalendarProps, "names" | "venue"> & {
  entry: CalendarEntry;
}) {
  const { date, label } = entry;
  const { location, details } = venueDestination(venue);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${label === "Reception" ? "Reception" : "Wedding"} of ${names}`,
    dates: calendarRange(date),
    location, details,
  });

  const link = (
    <a
      className="ruby-action inline-flex"
      href={`https://calendar.google.com/calendar/render?${params}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label ? `Add ${label} to Google Calendar` : undefined}
    >
      <CalendarPlus size={18} aria-hidden="true" />
      {!label && "Add to Google Calendar"}
    </a>
  );

  const time = <time dateTime={date}>{calendarLabel(entry)}</time>;
  if (!label) return <>{time}{link}</>;

  return (
    <div className="ruby-date-row">
      {link}
      <span>{label}</span>
      {time}
    </div>
  );
}

function CalendarBook({
  entries, initials, names, venue, receptionVenue, embedded, onReveal,
}: Omit<CalendarProps, "date" | "receptionDate"> & { entries: CalendarEntry[] }) {
  const track = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const animate = !embedded && !reduced;
  const [arrived, setArrived] = useState(false);
  const armed = useRef(true);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (value) => {
    if (!animate) return;
    if (value >= 0.81) setArrived(true);
    else if (value < 0.77) setArrived(false);
    // Require a deliberate rewind before another chime. Ignore jumps past the calendar.
    if (value < 0.55) armed.current = true;
    if (value < 0.81 || !armed.current) return;
    armed.current = false;
    if (track.current && track.current.getBoundingClientRect().bottom > window.innerHeight * 0.5) {
      onReveal();
    }
  });

  const first = entries[0];
  const month = new Date(first.date.slice(0, 7) + "-01T00:00:00Z");
  const heading = entries.length > 1 ? "Save the dates" : first.label ?? "Save the date";

  return (
    <section
      ref={track}
      id={first.label === "Reception" ? undefined : PREVIEW_SECTION_IDS.calendar}
      className="ruby-calendar"
      data-turns={animate}
      data-arrived={!animate || arrived}
    >
      <div className="ruby-desk">
        <h2>{heading}</h2>
        <div className="ruby-book">
          <div className="ruby-binding" aria-hidden="true">
            {initials || "♡"}
          </div>
          <div className="ruby-stack">
            <Month start={month} entries={entries} />
            {animate &&
              [1, 2, 3, 4].map((before) => (
                <Leaf key={before} before={before} month={month} progress={scrollYProgress} />
              ))}
          </div>
        </div>
        <div className="ruby-save">
          {entries.map((entry) => (
            <CalendarLink
              key={entry.label ?? "wedding"}
              entry={entry}
              venue={entry.label === "Reception" && receptionVenue ? receptionVenue : venue}
              names={names}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
