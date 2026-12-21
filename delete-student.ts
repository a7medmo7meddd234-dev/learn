// supabase/functions/delete-student/index.ts
// نشر:  supabase functions deploy delete-student
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return json({ error: "unauthorized" }, 401);
  const { data: me } = await admin.from("profiles").select("role").eq("id", user.id).single();
  const { studentId, self } = await req.json();

  let target = studentId as string;
  if (self) {                                    // الطالب بيحذف حسابه
    if (me?.role === "admin") return json({ error: "admin_cannot_self_delete" }, 400);
    target = user.id;
  } else if (me?.role !== "admin" || !target || target === user.id) {
    return json({ error: "forbidden" }, 403);    // الأدمن بس يحذف غيره
  }
  const { error } = await admin.auth.admin.deleteUser(target);
  if (error) return json({ error: error.message }, 400);
  await admin.from("profiles").delete().eq("id", target); // احتياط لو مفيش cascade
  return json({ ok: true });
});
