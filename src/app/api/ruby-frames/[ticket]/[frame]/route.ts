import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { validRubyTicket } from "@/lib/ruby-frames.server";

export async function GET(_request: Request, context: { params: Promise<{ ticket: string; frame: string }> }) {
  const { ticket, frame } = await context.params;
  if (!/^f_(?:00[1-9]|0[1-9]\d|100)\.webp$/.test(frame) || !validRubyTicket(ticket)) {
    return new Response(null, { status: 404 });
  }
  try {
    const bytes = await readFile(join(process.cwd(), ".private-media/assembly-v4", frame));
    return new Response(bytes, { headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, max-age=300",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Robots-Tag": "noindex",
    } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
