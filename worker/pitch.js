// Passcode-protected pitch deck at 1-earth.io/pitch (unlisted, not indexed).
// The PDF is NOT in the website files or the GitHub repo: it lives in Cloudflare KV (binding PITCH,
// key "deck.pdf"). The passcode is a Cloudflare secret (PITCH_CODE), never in the code.

const COOKIE = "pitch_access";
const NOINDEX = "noindex, nofollow, noarchive";

const reply = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": NOINDEX, ...extra },
  });

// The cookie holds a hash of the passcode, so changing PITCH_CODE logs everyone out.
async function token(env) {
  const data = new TextEncoder().encode(`1earth-pitch:${env.PITCH_CODE}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sameText(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hasAccess(request, env) {
  const cookies = request.headers.get("cookie") || "";
  const m = cookies.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  return Boolean(m && env.PITCH_CODE && sameText(m[1], await token(env)));
}

export async function pitchApi(request, env, url) {
  if (!env.PITCH_CODE || !env.PITCH) return reply({ error: "The pitch deck isn't set up yet." }, 503);

  if (url.pathname === "/api/pitch/status") return reply({ unlocked: await hasAccess(request, env) });

  if (url.pathname === "/api/pitch/unlock" && request.method === "POST") {
    // Slow down guessing: a limited number of tries per minute from each visitor.
    if (env.PITCH_LIMITER) {
      const ip = request.headers.get("cf-connecting-ip") || "unknown";
      const { success } = await env.PITCH_LIMITER.limit({ key: ip });
      if (!success) return reply({ error: "Too many attempts. Please wait a minute and try again." }, 429);
    }
    let code = "";
    try { code = String((await request.json()).code || "").trim(); } catch {}
    if (!sameText(code, String(env.PITCH_CODE))) {
      await new Promise((r) => setTimeout(r, 800));
      return reply({ error: "That passcode isn't right." }, 401);
    }
    const cookie = `${COOKIE}=${await token(env)}; Path=/api/pitch; Max-Age=604800; HttpOnly; Secure; SameSite=Strict`;
    return reply({ unlocked: true }, 200, { "set-cookie": cookie });
  }

  if (url.pathname === "/api/pitch/deck.pdf") {
    if (!(await hasAccess(request, env))) return reply({ error: "Enter the passcode first." }, 401);
    const pdf = await env.PITCH.get("deck.pdf", "arrayBuffer");
    if (!pdf) return reply({ error: "The pitch deck isn't uploaded yet." }, 404);
    return new Response(pdf, {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": 'inline; filename="1-Earth-Pitch-Deck.pdf"',
        "cache-control": "private, no-store",
        "x-robots-tag": NOINDEX,
      },
    });
  }

  return reply({ error: "Not found" }, 404);
}

// The /pitch page itself: the normal site page, told never to be indexed or previewed.
export async function pitchPage(request, env, url) {
  const page = await env.ASSETS.fetch(new Request(new URL("/", url).toString(), request));
  const res = new HTMLRewriter()
    .on("head", { element(el) { el.append('<meta name="robots" content="noindex, nofollow, noarchive">', { html: true }); } })
    .on("title", { element(el) { el.setInnerContent("1-Earth"); } })
    .transform(page);
  const out = new Response(res.body, res);
  out.headers.set("x-robots-tag", NOINDEX);
  out.headers.set("cache-control", "no-store");
  return out;
}
