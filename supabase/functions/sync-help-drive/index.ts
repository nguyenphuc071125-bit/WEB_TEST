import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const DRIVE_API = "https://www.googleapis.com/drive/v3";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const DOC_MIME = "application/vnd.google-apps.document";
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function base64Url(value: string | Uint8Array): string {
  const bytes = typeof value === "string"
    ? new TextEncoder().encode(value)
    : value;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function pemToBytes(pem: string): Uint8Array {
  const base64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

async function getGoogleAccessToken(serviceAccount: {
  client_email: string;
  private_key: string;
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/drive.readonly",
    aud: TOKEN_URL,
    iat: now,
    exp: now + 3600,
  }));
  const unsignedToken = `${header}.${claims}`;

  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToBytes(serviceAccount.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signature = new Uint8Array(
    await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      key,
      new TextEncoder().encode(unsignedToken),
    ),
  );

  const assertion = `${unsignedToken}.${base64Url(signature)}`;
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  const result = await response.json();
  if (!response.ok || !result.access_token) {
    throw new Error(`Google token request failed: ${JSON.stringify(result)}`);
  }
  return result.access_token;
}

async function listDriveFolder(folderId: string, accessToken: string) {
  const files: Array<{
    id: string;
    name: string;
    mimeType: string;
    webViewLink?: string;
  }> = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed = false`,
      fields: "nextPageToken,files(id,name,mimeType,webViewLink)",
      pageSize: "1000",
      supportsAllDrives: "true",
      includeItemsFromAllDrives: "true",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const response = await fetch(`${DRIVE_API}/files?${params}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(`Drive list failed: ${JSON.stringify(result)}`);
    }

    files.push(...(result.files ?? []));
    pageToken = result.nextPageToken;
  } while (pageToken);

  return files;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return json({ error: "Use POST." }, 405);
  }

  const syncToken = Deno.env.get("HELP_SYNC_TOKEN");
  if (!syncToken || request.headers.get("x-sync-token") !== syncToken) {
    return json({ error: "Unauthorized." }, 401);
  }

  try {
    const body = await request.json().catch(() => ({}));
    const audienceRole = body.audience_role ?? "leader";
    if (audienceRole !== "leader" && audienceRole !== "member") {
      return json({ error: "audience_role must be leader or member." }, 400);
    }

    const serviceAccount = JSON.parse(
      Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON") ?? "",
    );
    const rootFolderId = audienceRole === "leader"
      ? Deno.env.get("DRIVE_ROOT_FOLDER_ID_LEADER") ??
        Deno.env.get("DRIVE_ROOT_FOLDER_ID")
      : Deno.env.get("DRIVE_ROOT_FOLDER_ID_MEMBER");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!serviceAccount.client_email || !serviceAccount.private_key) {
      throw new Error("Google service account secret is missing or invalid.");
    }
    if (!rootFolderId || !supabaseUrl || !serviceRoleKey) {
      throw new Error("A required Supabase or Drive secret is missing.");
    }

    const accessToken = await getGoogleAccessToken(serviceAccount);
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const visited = new Set<string>();
    let categoryCount = 0;
    let articleCount = 0;

    async function syncFolder(folderId: string, folderName: string) {
      if (visited.has(folderId)) return;
      visited.add(folderId);

      const { data: category, error: categoryError } = await supabase
        .from("help_categories")
        .upsert(
          {
            drive_folder_id: folderId,
            name: folderName,
            sort_order: categoryCount++,
            audience_role: audienceRole,
          },
          { onConflict: "drive_folder_id" },
        )
        .select("id")
        .single();

      if (categoryError) throw categoryError;

      const files = await listDriveFolder(folderId, accessToken);
      files.sort((a, b) => a.name.localeCompare(b.name));

      const folders = files.filter((file) =>
        file.mimeType === "application/vnd.google-apps.folder"
      );
      const documents = files.filter((file) =>
        file.mimeType === DOC_MIME || file.mimeType === DOCX_MIME
      );

      for (let index = 0; index < documents.length; index++) {
        const file = documents[index];
        const { error } = await supabase
          .from("help_articles")
          .upsert(
            {
              drive_file_id: file.id,
              category_id: category.id,
              title: file.name.replace(/\.(docx)$/i, ""),
              drive_url: file.webViewLink ??
                `https://drive.google.com/open?id=${file.id}`,
              sort_order: index,
              audience_role: audienceRole,
            },
            { onConflict: "drive_file_id" },
          );

        if (error) throw error;
        articleCount++;
      }

      for (const folder of folders) {
        await syncFolder(folder.id, folder.name);
      }
    }

    await syncFolder(rootFolderId, "Hướng dẫn chung");

    return json({
      ok: true,
      audienceRole,
      categoriesSynced: categoryCount,
      articlesSynced: articleCount,
    });
  } catch (error) {
    console.error("Help center sync failed:", error);
    return json({
      error: error instanceof Error ? error.message : "Sync failed.",
    }, 500);
  }
});