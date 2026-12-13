import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";

const BUCKET = "bookhub-uploads";
const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp",
  "application/pdf", "application/epub+zip",
  "audio/mpeg", "audio/mp4", "audio/aac", "audio/wav",
  "video/mp4", "video/webm",
]);

export default {
  fetch: withSupabase({ auth: "publishable" }, async (req, { supabase }) => {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405, headers: { Allow: "POST" } });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return Response.json({ error: "Expected multipart form data" }, { status: 400 });
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "A file field is required" }, { status: 400 });
    }
    if (file.size < 1 || file.size > MAX_BYTES) {
      return Response.json({ error: "File must be between 1 byte and 50 MiB" }, { status: 413 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return Response.json({ error: "Unsupported file type" }, { status: 415 });
    }

    const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(-120) || "upload";
    const objectPath = `${user.id}/${crypto.randomUUID()}-${safeName}`;
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .upload(objectPath, file, { contentType: file.type, upsert: false });

    if (error) {
      return Response.json({ error: "Upload failed", detail: error.message }, { status: 400 });
    }

    return Response.json({
      bucket: BUCKET,
      path: data.path,
      contentType: file.type,
      size: file.size,
    }, { status: 201 });
  }),
};
