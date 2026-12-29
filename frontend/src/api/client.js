// fetch wrappers only: no UI code here. Errors from the backend are `{detail, code}`.

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request(path, { method = "POST", json, body, headers } = {}) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: { ...(json ? { "Content-Type": "application/json" } : {}), ...headers },
      body: json ? JSON.stringify(json) : body,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0, "network");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      data?.detail || `Something went wrong (HTTP ${response.status}).`,
      response.status,
      data?.code ?? null,
    );
  }
  return data;
}

export const api = {
  getConfig: () => request("/api/config", { method: "GET" }),
  ingest: (repo, days) => request("/api/ingest", { json: { repo, days } }),
  generate: (payload) => request("/api/drops/generate", { json: payload }),
  verify: (text, facts, stats) => request("/api/claims/verify", { json: { text, facts, stats } }),
  transform: (text, action, tone, platform) =>
    request("/api/drops/transform", { json: { text, action, tone, platform } }),
  designCard: (payload) => request("/api/cards/design", { json: payload }),
  translate: (text, targetLanguageCode, mode) =>
    request("/api/translate", { json: { text, target_language_code: targetLanguageCode, mode } }),
  narrate: (text, languageCode) =>
    request("/api/narrate", { json: { text, language_code: languageCode } }),
  transcribe: (blob) =>
    request("/api/voice-notes", { body: blob, headers: { "Content-Type": blob.type || "audio/webm" } }),
};
