import { TemplateRenderer } from "@/templates/TemplateRenderer";
import { createDemoWeddingData } from "@/data/sample-wedding";
import { getTemplate } from "@/templates/registry";
import { applyTemplateDefaults } from "@/templates/template-defaults";
import type { Metadata } from "next";

// Keep the rolling demo calendar fresh; the server serializes one snapshot.
export const dynamic = "force-dynamic";

interface PreviewPageProps {
  params: Promise<{ templateId: string }>;
}

export async function generateMetadata({
  params,
}: PreviewPageProps): Promise<Metadata> {
  const { templateId } = await params;
  const template = getTemplate(templateId);

  return {
    title: template
      ? `${template.name} — Preview | Vivaha Studio`
      : "Template Preview | Vivaha Studio",
    description: template?.description ?? "Preview a wedding invitation template.",
  };
}

/**
 * Template Preview Route
 *
 * Renders a full-screen template preview with sample data.
 * No navigation chrome — the template takes the entire viewport.
 *
 * Usage: /preview/royal
 */
export default async function PreviewPage({ params }: PreviewPageProps) {
  const { templateId } = await params;

  // Override the sample data's templateId with the requested one
  const sample = createDemoWeddingData(new Date().toISOString());
  const previewData = applyTemplateDefaults(
    {
      ...sample,
      templateId,
    },
    templateId,
  );

  if (templateId === "ruby-royale") {
    const { bride, groom } = previewData.couple;
    // Look up the sample venue by name and address instead of the approximate demo pin.
    previewData.venue = { ...previewData.venue, coordinates: undefined };
    previewData.couple = {
      ...previewData.couple,
      receptionDate: sample.events.find((event) => event.type === "reception")?.date,
      bride: { ...bride, photo: "/media/ruby-royale/bride.webp" },
      groom: { ...groom, photo: "/media/ruby-royale/groom.webp" },
    };
  }

  return <TemplateRenderer templateId={templateId} data={previewData} isPreview />;
}
