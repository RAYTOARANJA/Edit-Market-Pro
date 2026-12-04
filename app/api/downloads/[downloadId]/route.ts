import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ downloadId: string }> }
) {
  const { downloadId } = await params;
  if (!UUID_RE.test(downloadId)) {
    return NextResponse.json({ error: "Invalid download identifier." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return NextResponse.json({ error: "Download service is not configured." }, { status: 503 });
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return NextResponse.json({ error: "Please sign in to access this download." }, { status: 401 });
  }

  const { data, error } = await supabase.rpc("get_owned_product_download", {
    p_download_id: downloadId,
  });

  if (error) {
    return NextResponse.json({ error: "Unable to verify purchase access." }, { status: 500 });
  }

  const download = Array.isArray(data) ? data[0] : data;
  if (!download) {
    return NextResponse.json({ error: "This download is not available for your account." }, { status: 404 });
  }

  if (download.external_url) {
    let target: URL;
    try {
      target = new URL(download.external_url);
    } catch {
      return NextResponse.json({ error: "The administrator has configured an invalid download URL." }, { status: 500 });
    }
    if (target.protocol !== "https:" && target.protocol !== "http:") {
      return NextResponse.json({ error: "Unsupported download URL." }, { status: 500 });
    }
    const { error: recordError } = await supabase.rpc("record_product_download", { p_download_id: downloadId });
    if (recordError) return NextResponse.json({ error: "Unable to record the download." }, { status: 500 });
    return NextResponse.redirect(target);
  }

  if (download.storage_path) {
    const { data: signed, error: signedError } = await supabase.storage
      .from("product-files")
      .createSignedUrl(download.storage_path, 60, { download: true });

    if (signedError || !signed?.signedUrl) {
      return NextResponse.json({ error: "Unable to create a secure download link." }, { status: 500 });
    }
    const { error: recordError } = await supabase.rpc("record_product_download", { p_download_id: downloadId });
    if (recordError) return NextResponse.json({ error: "Unable to record the download." }, { status: 500 });
    return NextResponse.redirect(signed.signedUrl);
  }

  return NextResponse.json({ error: "No download target is configured." }, { status: 404 });
}
