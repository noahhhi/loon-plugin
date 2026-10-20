/*
 * Claude GPT Router (Loon request script)
 *
 * Claude Code 直连 api.anthropic.com 时，把模型名匹配前缀（默认 gpt-）的
 * /v1/messages 请求改发到本机 CLIProxyAPI，其余请求原样放行。
 * 这样不用设置 ANTHROPIC_BASE_URL，Remote Control 保持可用。
 *
 * 性能：请求体以二进制交给脚本（binary_body_mode），只解码开头 4KB 找 model，
 * 不把几 MB 的请求体整体转成字符串或 JSON.parse；放行时不回传 body。
 */
const HEAD_BYTES = 4096;
const args = typeof $argument === "object" && $argument ? $argument : {};
const upstream = String(args.upstream || "http://127.0.0.1:8000").replace(/\/+$/, "");
const prefixes = String(args.prefixes || "gpt-")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function headText(body) {
  if (typeof body === "string") return body.slice(0, HEAD_BYTES);
  if (body && typeof body.length === "number") {
    // model 名是 ASCII，按字节直接转字符即可，非 ASCII 字节不影响匹配
    return String.fromCharCode.apply(null, Array.prototype.slice.call(body, 0, HEAD_BYTES));
  }
  return "";
}

function fullText(body) {
  if (typeof body === "string") return body;
  if (body && typeof TextDecoder !== "undefined") return new TextDecoder().decode(body);
  return "";
}

function modelOf(body) {
  const m = headText(body).match(/"model"\s*:\s*"([^"]+)"/);
  if (m) return m[1];
  // 罕见情况：model 不在开头，退回完整解析
  try {
    return String(JSON.parse(fullText(body)).model || "");
  } catch (e) {
    return "";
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
