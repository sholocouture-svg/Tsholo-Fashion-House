import { supabase } from "@/integrations/supabase/client";
import { photoExtension, videoExtension } from "@/lib/photo-host";
import { createPhotoUploadUrl, createVideoUploadUrl } from "@/lib/photo-upload.functions";

async function uploadToR2(file: File, kind: "photo" | "video"): Promise<string> {
  const valid = kind === "photo" ? photoExtension(file.type) : videoExtension(file.type);
  if (!valid) {
    throw new Error(kind === "photo" ? "Please use a JPG, PNG or WebP photo." : "Please use an MP4 or MOV video.");
  }
  const { data } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;
  if (!accessToken) throw new Error("Please sign in again.");

  const request = { data: { accessToken, contentType: file.type } };
  const { uploadUrl, ref } = kind === "photo"
    ? await createPhotoUploadUrl(request)
    : await createVideoUploadUrl(request);

  let res: Response;
  try {
    res = await fetch(uploadUrl, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
    });
  } catch {
    throw new Error("Couldn't reach Cloudflare. Check that the media bucket allows uploads from this website.");
  }
  if (!res.ok) throw new Error(`Cloudflare refused the ${kind} (error ${res.status}). Please check the storage settings.`);
  return ref;
}

/** Uploads one product photo to Cloudflare R2 and returns its `r2:` reference. */
export const uploadPhotoToR2 = (file: File) => uploadToR2(file, "photo");

/** Uploads the shop's one video to Cloudflare R2 and returns its `r2:` reference. */
export const uploadVideoToR2 = (file: File) => uploadToR2(file, "video");
