import { expandMapPin, shortMapUrl } from "@/lib/map-pin";
import { readUploadRequest } from "@/lib/upload-request";
import { createClient } from "@/utils/supabase/server";

export async function POST(request: Request) {
  const body = await readUploadRequest(request).catch(() => null);
  const link = typeof body?.link === "string" && shortMapUrl(body.link);
  if (!link) return new Response(null, { status: 400 });
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return new Response(null, { status: 401 });
  try {
    const point = await expandMapPin(link, AbortSignal.any([request.signal, AbortSignal.timeout(6000)]));
    if (!point) return new Response(null, { status: 422 });
    return Response.json(point, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
