import { createClient } from "npm:@supabase/supabase-js@2";
import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use("*", logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-0258b305/health", (c) => {
  return c.json({ status: "ok" });
});

// Verify each request against Supabase Auth before accessing private store records.
async function currentUser(c: any) {
  const auth = c.req.header("Authorization") || "";
  const response = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: Deno.env.get("SUPABASE_ANON_KEY") || "" },
  });
  if (!response.ok) return null;
  return await response.json();
}
app.get("/make-server-0258b305/store", async (c) => {
  const user = await currentUser(c);
  if (!user?.id) return c.json({ error: "Sign in required" }, 401);
  return c.json((await kv.get(`store:${user.id}`)) || null);
});
app.put("/make-server-0258b305/store", async (c) => {
  const user = await currentUser(c);
  if (!user?.id) return c.json({ error: "Sign in required" }, 401);
  const data = await c.req.json();
  if (!Array.isArray(data.products) || !Array.isArray(data.sales) || !Array.isArray(data.expenses))
    return c.json({ error: "Invalid store data" }, 400);
  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const key = `store:${user.id}`,
    revision = Date.now();
  const value = { ...data, _revision: revision };
  if (data._revision === null) {
    const { error } = await db.from("kv_store_0258b305").insert({ key, value });
    if (error) return c.json({ error: "Store already exists. Reload before syncing." }, 409);
  } else {
    let query = db.from("kv_store_0258b305").update({ value }).eq("key", key);
    query =
      data._revision === 0
        ? query.is("value->>_revision", null)
        : query.eq("value->>_revision", String(data._revision));
    const { data: updated, error } = await query.select("key");
    if (error) throw error;
    if (!updated?.length)
      return c.json(
        { error: "Store changed on another device. Export local data before reloading." },
        409,
      );
  }
  return c.json({ success: true, _revision: revision });
});
app.get("/make-server-0258b305/messages", async (c) => {
  const user = await currentUser(c);
  if (!user?.id) return c.json({ error: "Sign in required" }, 401);
  const messages = await kv.getByPrefix("message:");
  return c.json(messages.sort((a: any, b: any) => a.time.localeCompare(b.time)).slice(-100));
});
app.post("/make-server-0258b305/messages", async (c) => {
  const user = await currentUser(c);
  if (!user?.id) return c.json({ error: "Sign in required" }, 401);
  const data = await c.req.json();
  if (
    !["text", "image", "video", "audio"].includes(data.kind) ||
    typeof data.content !== "string" ||
    !data.content.trim() ||
    data.content.length > 12000000
  )
    return c.json({ error: "Invalid message" }, 400);
  const message = {
    id: crypto.randomUUID(),
    userId: user.id,
    name: user.user_metadata?.name || "Shopkeeper",
    kind: data.kind,
    content: data.content,
    time: new Date().toISOString(),
  };
  await kv.set(`message:${message.id}`, message);
  return c.json({ success: true });
});
Deno.serve(app.fetch);
