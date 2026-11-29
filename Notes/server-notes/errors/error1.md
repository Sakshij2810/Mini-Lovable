**ERROR:**

Tool call validation failed:

attempted to call tool
'bash<|channel|>commentary'

which was not in request.tools

**DETAILS:**

✅ Conversation summary generated.
🧮 Main Agent: Context after adding summary: 3275 tokens
✅ Main Agent: 1 old group(s) summarized.

🏁 Main Agent: Compaction completed.
Main Agent │ Before: 3692 estimated tokens
Main Agent │ After: 3275 estimated tokens
Main Agent │ Removed: 417 estimated tokens
Main Agent │ Summarized groups: 1
Main Agent │ Preserved groups: 4
⚠️ Main Agent: Could not reach target context size without removing protected history.
🧮 Main Agent: Estimated prompt tokens: 3275
41 | logger.error(`Could not parse message into JSON:`, sse.data);
42 | logger.error(`From chunk:`, sse.raw);
43 | throw e;
44 | }
45 | if (data && data.error) {
46 | throw new APIError(undefined, data.error, undefined, response.headers);
^
error: Tool call validation failed: tool call validation failed: attempted to call tool 'bash<|channel|>commentary' which was not in request.tools
status: undefined,
headers: Headers {
"date": "Sun, 29 Nov 2026 19:48:34 GMT",
"content-type": "text/event-stream",
"transfer-encoding": "chunked",
"connection": "keep-alive",
"cache-control": "no-cache",
"vary": "Origin",
"via": "1.1 google",
"strict-transport-security": "max-age=15552000",
"set-cookie": [Array ...],
"server": "cloudflare",
"x-groq-region": "bom",
"x-ratelimit-limit-requests": "1000",
"x-ratelimit-limit-tokens": "8000",
"x-ratelimit-remaining-requests": "980",
"x-ratelimit-remaining-tokens": "135",
"x-ratelimit-reset-requests": "28m48s",
"x-ratelimit-reset-tokens": "58.987s",
"x-request-id": "req_01m8mdm95ze5mvjn94tb9n5ss4",
"cf-cache-status": "DYNAMIC",
"cf-ray": "a62421745d5d99c8-BOM",
"alt-svc": "h3=\":443\"; ma=86400",
},
error: {
message: "Tool call validation failed: tool call validation failed: attempted to call tool 'bash<|channel|>commentary' which was not in request.tools",
type: "invalid_request_error",
code: "tool_use_failed",
failed_generation: "{\"name\": \"bash<|channel|>commentary\", \"arguments\": {\"command\":\"ls -la outputs/compaction-test\"}}",
status_code: 400,
},

      at iterator (/Users/sakshikalyanjadhav/Desktop/coding/after october 2026/Winter Arc Bootcamp by Harkirat Singh/web-dev/projects/practice-terminal-agent/Modularised-Stage-version/server/node_modules/groq-sdk/core/streaming.mjs:46:35)

Bun v1.4.4 (macOS arm64)
error: script "start" exited with code 1
sakshikalyanjadhav@Sakshis-MacBook-Air server %
