export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

    if (url.pathname === "/upload" && request.method === "POST") {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!file) return new Response("No file", { status: 400 });
      if (file.name.match(/\.(exe|sh|bat|js)$/i)) {
        return new Response("Executable not allowed", { status: 400 });
      }
      const key = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '')}`;
      await env.IMAGES.put(key, file.stream(), { httpMetadata: { contentType: file.type || "application/octet-stream" } });
      const imageUrl = `https://image.ghotimarket.com/${key}`;
      return new Response(JSON.stringify({ url: imageUrl, key }), {
        headers: {...corsHeaders, "Content-Type": "application/json" }
      });
    }

    const key = url.pathname.slice(1);
    if (!key) return new Response("Ghoti Image Server Running 🎉", { headers: corsHeaders });

    // ✅ Direct Link Preview Allowed - Firebase Rules will protect the URL
    const object = await env.IMAGES.get(key);
    if (!object) return new Response("Not Found", { status: 404 });

    return new Response(object.body, {
      headers: {
        "Content-Type": object.httpMetadata?.contentType || "application/octet-stream",
        "Content-Disposition": "inline",
        "Cache-Control": "public, max-age=31536000",
        "Access-Control-Allow-Origin": "*",
        "Vary": "Origin"
      }
    });
  }
}
