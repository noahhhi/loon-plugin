# Claude GPT Router

Loon 插件。让 Claude Code 在**不设置 `ANTHROPIC_BASE_URL`** 的情况下使用本机 CLIProxyAPI 提供的 GPT 子代理，从而保留 Remote Control（手机控制本地会话）。

Claude Code 2.1.196 起，只要 `ANTHROPIC_BASE_URL` 指向非 `api.anthropic.com` 的地址（包括 127.0.0.1），就会关闭 Remote Control。本插件改在 Loon 里分流：

- MITM `api.anthropic.com`，只检查 `POST /v1/messages` 和 `/v1/messages/count_tokens`
- 请求体里 `model` 以指定前缀（默认 `gpt-`）开头 → 脚本返回 307，Claude Code 自行重发到 CLIProxyAPI（默认 `http://127.0.0.1:8000`）；跨域重定向时客户端会去掉 Authorization
- 其他请求原样放行

## 安装

```
https://raw.githubusercontent.com/noahhhi/loon-plugin/main/ClaudeGPTRouter/ClaudeGPTRouter.plugin
```

前提：Loon 开启 MITM，CA 证书须为 X.509 v3 且含 `CA:TRUE`（2019 年的旧 Quantumult 证书不行），并在 Claude Code 的 `NODE_EXTRA_CA_CERTS` 中指向该 CA 的 PEM。

## 参数

| 参数 | 默认值 | 说明 |
|---|---|---|
| CLIProxyAPI 地址 | `http://127.0.0.1:8000` | GPT 请求转发目标 |
| 模型前缀 | `gpt-` | 逗号分隔 |
| 启用 | 开 | |
