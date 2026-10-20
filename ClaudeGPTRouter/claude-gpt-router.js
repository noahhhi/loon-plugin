/*
 * Claude GPT Router (Loon request script)
 *
 * Claude Code 直连 api.anthropic.com 时，把模型名匹配前缀（默认 gpt-）的
 * /v1/messages 请求改发到本机 CLIProxyAPI，其余请求原样放行。
 * 这样不用设置 ANTHROPIC_BASE_URL，Remote Control 保持可用。
 */
const args = typeof $argument === "object" && $argument ? $argument : {};
const upstream = String(args.upstream || "http://127.0.0.1:8000").replace(/\/+$/, "");
const prefixes = String(args.prefixes || "gpt-")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function modelOf(body) {
  if (typeof body !== "string" || !body) return "";
  try {
    return String(JSON.parse(body).model || "");
  } catch (e) {
    // 请求体不完整时退回到正则，Claude Code 的请求里 model 是顶层第一个字段
    const m = body.match(/"model"\s*:\s*"([^"]+)"/);
    return m ? m[1] : "";
  }
}

const model = modelOf($request.body);

if (!prefixes.some((p) => model.startsWith(p))) {
  $done({});
} else {
  const path = $request.url.replace(/^https:\/\/api\.anthropic\.com/i, "");
  const headers = {};
  for (const k of Object.keys($request.headers || {})) {
    // 不把 Anthropic 的 OAuth 令牌和账号信息交给 CLIProxyAPI
    if (/^(:|host$|authorization$|x-api-key$|cookie$|anthropic-organization|anthropic-workspace)/i.test(k)) continue;
    headers[k] = $request.headers[k];
  }
  headers["Host"] = upstream.replace(/^https?:\/\//i, "");
  console.log(`[Claude GPT Router] ${model} -> ${upstream}${path}`);
  $done({ url: upstream + path, headers, policy: "DIRECT" });
}
