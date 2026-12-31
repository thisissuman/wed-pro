import { getDemoDates } from "@/lib/demo-dates";
import { getSiteUrl } from "@/lib/site-url";
import { sampleWeddingData } from "@/data/sample-wedding";
import type {
  CoupleFamilyData,
  GalleryImage,
  InvitationStatus,
  RSVPData,
  StoryMilestone,
  EventType,
  WeddingData,
  WeddingEvent,
} from "@/types/wedding.types";
import {
  applyTemplateDefaults,
  resolveRegisteredTemplateId,
} from "@/templates/template-defaults";

/** Legacy drafts may still store `form` in JSONB; map to WhatsApp-first flow. */
export function normalizeRsvpData(rsvp: RSVPData): RSVPData {
  if ((rsvp.type as string) !== "form") {
    return rsvp;
  }
  if (rsvp.formUrl?.trim()) {
    return { ...rsvp, type: "link" };
  }
  return { ...rsvp, type: "whatsapp" };
}

export interface InvitationRow {
  id: string;
  user_id: string;
  slug: string;
  template_id: string;
  status: InvitationStatus;
  content: unknown;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  draft_revision?: number;
  first_published_at?: string | null;
}

interface StarterWeddingDataInput {
  id: string;
  slug: string;
  templateId: string;
  userId: string;
  now?: string;
}

const FALLBACK_TEMPLATE_ID = "royal";

function cloneSampleWeddingData(): WeddingData {
  return JSON.parse(JSON.stringify(sampleWeddingData)) as WeddingData;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Gallery and venue are shared. Ruby Royale omits events and RSVP. */
export function withEssentialSections(
  sections: WeddingData["sections"],
  templateId?: string,
): WeddingData["sections"] {
  return {
    ...sections,
    showEvents: templateId !== "ruby-royale",
    ...(templateId === "ruby-royale" && { showRSVP: false }),
    showGallery: true,
    showVenue: true,
  };
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/** Public URL slug from couple names, e.g. `rahul-weds-ananya`. */
export function buildInvitationSlug(groomName: string, brideName: string): string {
  const groomFirst = slugify(groomName.trim().split(/\s+/)[0] || groomName);
  const brideFirst = slugify(brideName.trim().split(/\s+/)[0] || brideName);

  if (groomFirst && brideFirst) {
    return `${groomFirst}-weds-${brideFirst}`.slice(0, 64).replace(/-+$/, "");
  }
  if (groomFirst) return `${groomFirst}-wedding`.slice(0, 64);
  if (brideFirst) return `${brideFirst}-wedding`.slice(0, 64);
  return "";
}


export function makeDraftSlug(templateId = FALLBACK_TEMPLATE_ID): string {
  const randomPart =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "")
      : Math.random().toString(36).slice(2, 10);

  return `${slugify(templateId || FALLBACK_TEMPLATE_ID).slice(0, 31)}-${randomPart}`;
}

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createStoryMilestone(): StoryMilestone {
  return {
    id: generateId("story"),
    title: "New Milestone",
    date: "",
    description: "",
  };
}

export const DEFAULT_GALLERY_STARTER_IMAGES: GalleryImage[] = [
  {
    id: "gal-starter-1",
    url: "https://images.unsplash.com/photo-1583089892943-e02e5b017b6a?w=800&q=80",
    caption: "Pre-wedding shoot",
    alt: "Couple during pre-wedding photoshoot",
    order: 1,
  },
  {
    id: "gal-starter-2",
    url: "https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80",
    caption: "Together forever",
    alt: "Couple holding hands",
    order: 2,
  },
  {
    id: "gal-starter-3",
    url: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&q=80",
    caption: "Our journey",
    alt: "Wedding ceremony moment",
    order: 3,
  },
];

export function createGalleryImage(order: number): GalleryImage {
  return {
    id: generateId("gallery"),
    url: "",
    caption: "",
    alt: "",
    order,
  };
}

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  mehendi: "Mehendi",
  haldi: "Haldi",
  sangeet: "Sangeet",
  wedding: "Wedding Ceremony",
  reception: "Reception",
  other: "Celebration",
};

export const DEFAULT_EVENT_TITLES = new Set(Object.values(EVENT_TYPE_LABELS));

export function getDefaultEventTitle(type: EventType): string {
  return EVENT_TYPE_LABELS[type];
}

export function createDefaultWeddingEvent(
  date: string,
  type: EventType = "wedding"
): WeddingEvent {
  return {
    id: generateId("event"),
    title: getDefaultEventTitle(type),
    type,
    description: "Join us for the sacred wedding ceremony and blessings.",
    date,
    time: "7:00 PM",
    venue: "Venue Name",
    address: "Venue address",
    dressCode: "Traditional / Ethnic Wear",
  };
}

export function createStarterWeddingData({
  id,
  slug,
  templateId,
  userId,
  now = new Date().toISOString(),
}: StarterWeddingDataInput): WeddingData {
  const weddingDate = getDemoDates(now).weddingDate;
  const data = cloneSampleWeddingData();

  data.id = id;
  data.slug = slug;
  data.templateId = templateId;
  data.status = "draft";
  data.couple = {
    bride: {
      name: "Bride Name",
      parentNames: "Daughter of the family",
      bio: "A celebration of grace, joy, and new beginnings.",
      heroText: "The Bride",
    },
    groom: {
      name: "Groom Name",
      parentNames: "Son of the family",
      bio: "A celebration of love, laughter, and togetherness.",
      heroText: "The Groom",
    },
    weddingDate,
    family: {
      bride: {
        fatherName: "",
        motherName: "",
        grandparentsNames: "",
      },
      groom: {
        fatherName: "",
        motherName: "",
        grandparentsNames: "",
      },
      displayOrder: "groom-first",
      includeGrandparents: false,
    },
  };
  data.hero = {
    subtitle: "Together with their families, request the honour of your presence",
    overlayText: "Save the Date",
    overlayOpacity: 0.6,
  };
  data.events = [createDefaultWeddingEvent(weddingDate)];
  data.venue = {
    name: "Venue Name",
    address: "Venue address",
    description: "Add a short note about the celebration venue.",
    googleMapLink: "",
  };
  data.countdown = {
    targetDate: `${weddingDate}T19:00:00+05:30`,
    timezone: "Asia/Kolkata",
    label: "Counting Down to Forever",
  };
  data.blessing = {
    message:
      "With the blessings of our families, we invite you to celebrate this sacred union.",
    from: "With love, our families",
  };
  data.story = {
    heading: "Our Love Story",
    quote: "Every love story is beautiful, but ours is our favourite.",
    timeline: sampleWeddingData.story.timeline.map((milestone, index) => ({
      ...milestone,
      id: `story-starter-${index + 1}`,
    })),
  };
  data.gallery = {
    heading: "Our Gallery",
    images: DEFAULT_GALLERY_STARTER_IMAGES.map((img) => ({ ...img })),
  };
  data.rsvp = {
    type: "whatsapp",
    whatsappNumber: "",
    message: "We are delighted to confirm our attendance at your wedding celebration!",
    buttonText: "Confirm via WhatsApp",
  };
  data.seo = {
    pageTitle: "Wedding Invitation",
    metaDescription: "You are invited to celebrate this beautiful wedding.",
  };
  data.weddingHashtag = "";
  data.meta = {
    createdAt: now,
    updatedAt: now,
    userId,
  };

  return applyTemplateDefaults(data, templateId);
}

export function normalizeInvitationRow(row: InvitationRow): WeddingData {
  const templateId = resolveRegisteredTemplateId(row.template_id);
  const base = createStarterWeddingData({
    id: row.id,
    slug: row.slug,
    templateId,
    userId: row.user_id,
    now: row.created_at,
  });
  const content = isRecord(row.content) ? (row.content as Partial<WeddingData>) : {};
  const contentMeta = isRecord(content.meta) ? content.meta : {};
  const baseFamily: CoupleFamilyData = base.couple.family ?? {
    bride: {},
    groom: {},
    displayOrder: "groom-first",
    includeGrandparents: false,
  };
  const contentFamily = content.couple?.family;

  return {
    ...base,
    ...content,
    id: row.id,
    slug: row.slug,
    templateId,
    status: row.status,
    story: { ...base.story, ...content.story, timeline: content.story?.timeline ?? [] },
    gallery: { ...base.gallery, ...content.gallery, images: content.gallery?.images ?? [] },
    couple: {
      ...base.couple,
      ...(content.couple ?? {}),
      weddingDate: content.couple?.weddingDate || content.events?.[0]?.date || content.countdown?.targetDate?.slice(0, 10) || "",
      bride: {
        ...base.couple.bride,
        ...(content.couple?.bride ?? {}),
      },
      groom: {
        ...base.couple.groom,
        ...(content.couple?.groom ?? {}),
      },
      family: {
        ...baseFamily,
        ...(contentFamily ?? {}),
        bride: {
          ...baseFamily.bride,
          ...(contentFamily?.bride ?? {}),
        },
        groom: {
          ...baseFamily.groom,
          ...(contentFamily?.groom ?? {}),
        },
        displayOrder: contentFamily?.displayOrder ?? baseFamily.displayOrder,
      },
    },
    sections: withEssentialSections({
      ...base.sections,
      ...(content.sections ?? {}),
    }, templateId),
    rsvp: normalizeRsvpData({
      ...base.rsvp,
      ...(content.rsvp ?? {}),
    }),
    meta: {
      ...base.meta,
      ...contentMeta,
      userId: row.user_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      publishedAt: row.published_at ?? undefined,
      firstPublishedAt: row.first_published_at ?? undefined,
      draftRevision: row.draft_revision ?? 0,
    },
  };
}

export function getInvitationTitle(data: WeddingData): string {
  const groom = data.couple.groom.name.trim();
  const bride = data.couple.bride.name.trim();

  if (groom && bride) {
    return `${groom} & ${bride}`;
  }

  return data.seo.pageTitle || "Untitled Invitation";
}

export function getInvitationDateLabel(data: WeddingData): string {
  const rawDate = data.couple.weddingDate || data.events[0]?.date;
  if (!rawDate) {
    return "Date not set";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(new Date(rawDate));
}

export function getPublicInvitationPath(slug: string): string {
  return `/w/${slug}`;
}

export function getPublicInvitationUrl(slug: string, origin = getSiteUrl()): string {
  const path = getPublicInvitationPath(slug);
  return origin ? `${origin}${path}` : path;
}
