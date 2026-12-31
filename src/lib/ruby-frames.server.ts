import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// One fixed invitation per personal build. Shared builds omit this file.
function readBinding(): { id: string; key: string } | undefined {
  try {
    const { id, key } = JSON.parse(readFileSync(join(process.cwd(), ".private-media/ruby.json"), "utf8"));
    if (typeof id === "string" && id && typeof key === "string" && /^[a-f0-9]{64}$/.test(key)) {
      return { id, key };
    }
  } catch {
    return undefined;
  }
}

const binding = readBinding();

function sign(expires: string) {
  if (!binding) return "";
  return createHmac("sha256", binding.key).update(`assembly-v4/${binding.id}/${expires}`).digest("hex");
}

// Only call with a verified owner row or the published snapshot.
export function rubyFramePath(invitation: { id: string; templateId: string }) {
  if (!binding || invitation.templateId !== "ruby-royale" || invitation.id !== binding.id) return;
  const expires = String(Date.now() + 60 * 60 * 1000);
  return `/api/ruby-frames/${expires}-${sign(expires)}`;
}

export function validRubyTicket(ticket: string) {
  const match = /^(\d{13})-([a-f0-9]{64})$/.exec(ticket);
  if (!binding || !match || Number(match[1]) <= Date.now()) return false;
  return timingSafeEqual(Buffer.from(match[2]), Buffer.from(sign(match[1])));
}
