import { supabase } from "@/integrations/supabase/client";

/**
 * Same request as storage `uploadToSignedUrl`, sent with XMLHttpRequest
 * because fetch cannot report upload progress.
 */
export async function uploadToSignedUrlWithProgress(
  bucket: string,
  path: string,
  token: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  const baseUrl = String(import.meta.env["VITE_SUPABASE_URL"]).replace(/\/+$/, "");
  const key = String(import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]);
  const { data } = await supabase.auth.getSession();
  const bearer = data.session?.access_token ?? (key.startsWith("sb_") ? null : key);
  const url = new URL(`${baseUrl}/storage/v1/object/upload/sign/${bucket}/${path}`);
  url.searchParams.set("token", token);

  const body = new FormData();
  body.append("cacheControl", "3600");
  body.append("", file);

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url.toString());
    request.setRequestHeader("apikey", key);
    request.setRequestHeader("x-upsert", "false");
    if (bearer) request.setRequestHeader("Authorization", `Bearer ${bearer}`);
    // Hold at 99% until the server confirms the file is saved.
    request.upload.onprogress = (event) => {
      if (event.lengthComputable)
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress(100);
        resolve();
        return;
      }
      let message = "The upload failed. Please try again.";
      try {
        message = JSON.parse(request.responseText).message ?? message;
      } catch {
        /* keep default */
      }
      reject(new Error(message));
    };
    request.onerror = request.onabort = () =>
      reject(new Error("The upload was interrupted. Check your connection and try again."));
    request.send(body);
  });
}
