import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin" || !profile.is_active) {
    return NextResponse.json(
      { error: "Administrator privileges required" },
      { status: 403 }
    );
  }

  const { data: doc, error: docErr } = await supabase
    .from("business_documents")
    .select("id, file_name, storage_path, mime_type, document_type")
    .eq("id", id)
    .single();

  if (docErr || !doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const storageClient = isServiceRoleConfigured()
    ? createAdminSupabaseClient()
    : supabase;

  const { data: signed, error: signErr } = await storageClient.storage
    .from("verification-docs")
    .createSignedUrl(doc.storage_path, 60);

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json(
      { error: signErr?.message || "Could not generate signed URL" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    url: signed.signedUrl,
    fileName: doc.file_name,
    mimeType: doc.mime_type,
    documentType: doc.document_type,
    expiresInSeconds: 60,
  });
}
