import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { createRouteClient } from "@/lib/supabase/route";

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function destination(request: NextRequest, spaceId: string, kind: "sucesso" | "erro", message: string) {
  const url = new URL(`/espacos/${spaceId}/movimentacoes`, request.url);
  url.searchParams.set(kind, message);
  return url;
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ spaceId: string; transactionId: string }> }) {
  const { spaceId, transactionId } = await params;
  const { supabase, withAuthCookies } = createRouteClient(request);
  const wantsJson = request.headers.get("accept")?.includes("application/json") ?? false;
  const respond = (kind: "sucesso" | "erro", message: string, status: number) => withAuthCookies(
    wantsJson
      ? NextResponse.json({ kind, message }, { status })
      : NextResponse.redirect(destination(request, spaceId, kind, message), 303),
  );
  const formData = await request.formData();
  const file = formData.get("receipt");

  if (!(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024 || !allowedTypes[file.type]) {
    return respond("erro", "Envie JPEG, PNG, WebP ou PDF de até 10 MB.", 400);
  }

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) {
    if (wantsJson) return withAuthCookies(NextResponse.json({ kind: "erro", message: "Sessão expirada." }, { status: 401 }));
    return withAuthCookies(NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(`/espacos/${spaceId}/movimentacoes`)}`, request.url), 303));
  }

  const storagePath = `${spaceId}/${transactionId}/${randomUUID()}.${allowedTypes[file.type]}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { error: uploadError } = await supabase.storage.from("receipts").upload(storagePath, bytes, { contentType: file.type, upsert: false });
  if (uploadError) return respond("erro", "Não foi possível enviar o comprovante. Verifique sua permissão.", 403);

  const { error: metadataError } = await supabase.from("attachments").insert({
    space_id: spaceId,
    transaction_id: transactionId,
    storage_path: storagePath,
    file_name: file.name.slice(0, 255),
    content_type: file.type,
    size_bytes: file.size,
    uploaded_by: userId,
  });

  if (metadataError) {
    await supabase.storage.from("receipts").remove([storagePath]);
    return respond("erro", "O arquivo foi limpo porque os metadados não puderam ser salvos.", 500);
  }

  return respond("sucesso", "Comprovante privado anexado.", 200);
}
