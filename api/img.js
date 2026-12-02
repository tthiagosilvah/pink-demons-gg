const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
async function redis(cmd) {
  if (!URL_ || !TOK) throw new Error("Banco não conectado: faltam KV_REST_API_URL e KV_REST_API_TOKEN (conecte o Upstash Redis ao projeto e faça o Redeploy).");
  const r = await fetch(URL_, { method: "POST", headers: { Authorization: "Bearer " + TOK, "content-type": "application/json" }, body: JSON.stringify(cmd) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || "Redis respondeu " + r.status);
  return j.result;
}
const ok = (req) => !!process.env.EDIT_PASSWORD && req.headers["x-edit-password"] === process.env.EDIT_PASSWORD;

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const id = String((req.query && req.query.id) || "").replace(/[^a-f0-9]/g, "");
      const v = id ? await redis(["GET", "pd:img:" + id]) : null;
      const m = v && String(v).match(/^data:(image\/[\w+.-]+);base64,([\s\S]*)$/);
      if (!m) return res.status(404).end();
      res.setHeader("content-type", m[1]);
      res.setHeader("cache-control", "public, max-age=31536000, s-maxage=31536000, immutable");
      return res.status(200).send(Buffer.from(m[2], "base64"));
    }
    res.setHeader("cache-control", "no-store");
    if (req.method !== "PUT") return res.status(405).end();
    if (!ok(req)) return res.status(401).json({ erro: "senha" });
    const data = String((req.body && req.body.data) || "");
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(data)) return res.status(400).json({ erro: "imagem" });
    const id = crypto.randomUUID().replace(/-/g, "");
    await redis(["SET", "pd:img:" + id, data]);
    return res.status(200).json({ url: "/api/img?id=" + id });
  } catch (e) {
    res.setHeader("cache-control", "no-store");
    res.status(500).json({ erro: e.message });
  }
}
