import { NextResponse, type NextRequest } from "next/server";

import { createRouteClient } from "@/lib/supabase/route";

export async function GET(request: NextRequest, { params }: { params: Promise<{ spaceId: string; attachmentId: string }> }) {
  const { spaceId, attachmentId } = await params;
  const { supabase, withAuthCookies } = createRouteClient(request);
  const { data: attachment, error } = await supabase.from("attachments").select("storage_path").eq("id", attachmentId).eq("space_id", spaceId).is("removed_at", null).single();
  if (error || !attachment) return withAuthCookies(NextResponse.json({ error: "Comprovante não encontrado." }, { status: 404 }));
  const { data, error: signedError } = await supabase.storage.from("receipts").createSignedUrl(attachment.storage_path, 60);
  if (signedError) return withAuthCookies(NextResponse.json({ error: "Acesso ao comprovante negado." }, { status: 403 }));
  return withAuthCookies(NextResponse.redirect(new URL(data.signedUrl, request.url)));
}
