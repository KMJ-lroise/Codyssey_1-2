import { createClient } from "npm:@supabase/supabase-js@2";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, x-client-info, content-type",
  "Cache-Control": "no-store",
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  const denied = () =>
    Response.json({ error: "invalid" }, { status: 401, headers });
  try {
    const { handle, password } = await req.json();
    if (
      typeof handle !== "string" ||
      !/^[-a-zA-Z0-9가-힣_.]{3,32}$/.test(handle) ||
      typeof password !== "string" ||
      !password ||
      password.length > 4096
    )
      return denied();
    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(
      url,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );
    const { data: email } = await admin.rpc("artist_login_email", {
      handle_input: handle,
    });
    const client = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      auth: { persistSession: false },
    });
    const { data } = await client.auth.signInWithPassword({
      email: email || "unknown@example.invalid",
      password,
    });
    if (!email || !data.session) return denied();
    const { access_token, refresh_token } = data.session;
    return Response.json({ access_token, refresh_token }, { headers });
  } catch {
    return denied();
  }
});
