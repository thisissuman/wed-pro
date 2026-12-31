import { notFound, redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { InvitationEditor } from "@/features/invitations/InvitationEditor";
import { normalizeInvitationRow, type InvitationRow } from "@/lib/invitations";
import { rubyFramePath } from "@/lib/ruby-frames.server";
import { createClient } from "@/utils/supabase/server";

interface EditInvitationPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditInvitationPage({ params }: EditInvitationPageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("invitations")
    .select("id,user_id,slug,template_id,status,content,created_at,updated_at,published_at,draft_revision,first_published_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !data) {
    notFound();
  }

  const invitation = normalizeInvitationRow(data as InvitationRow);
  return (
    <DashboardShell>
      <InvitationEditor key={id} initialData={invitation} rubyFrames={rubyFramePath(invitation)} />
    </DashboardShell>
  );
}
