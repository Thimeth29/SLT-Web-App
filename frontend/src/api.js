const TOKEN_KEY = "portal_token";
const AUTH_KEY = "auth";
const REQUEST_TIMEOUT_MS = 15000;

function getToken() {
  try { return sessionStorage.getItem(TOKEN_KEY) || null; } catch { return null; }
}
function setToken(t) {
  try {
    if (t) sessionStorage.setItem(TOKEN_KEY, t);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export function getAuth() {
  try { return JSON.parse(sessionStorage.getItem(AUTH_KEY)); } catch { return null; }
}
export function setAuth(a) {
  if (a) {
    // Store token and profile in sessionStorage so each browser tab keeps its own account session
    if (a.token) {
      setToken(a.token);
      const { token, ...profile } = a;
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(profile));
    } else {
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(a));
    }
  } else {
    sessionStorage.removeItem(AUTH_KEY);
    try { localStorage.removeItem(AUTH_KEY); } catch {}
    setToken(null);
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const auth = getAuth();
  const token = getToken();
  if (token) headers.Authorization = "Bearer " + token;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res;
  try {
    res = await fetch("/api" + path, {
      method,
      headers,
      credentials: "include",
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("The server did not respond in time. Check whether your profile was saved before retrying.");
    }
    if (error instanceof TypeError) {
      throw new Error("Could not reach the server. Check your connection and try again.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
  if (res.status === 401 && auth) { setAuth(null); window.location.href = "/login"; throw new Error("Session expired"); }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed (" + res.status + ")");
  // Capture token if returned (e.g. from login)
  if (data.token) setToken(data.token);
  return data;
}

export async function downloadFile(path, defaultFilename = "export.csv") {
  const auth = getAuth();
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch("/api" + path, { headers, credentials: "include" });
  if (res.status === 401 && auth) {
    setAuth(null);
    window.location.href = "/login";
    throw new Error("Session expired");
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || "Download failed");
  }
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition");
  let filename = defaultFilename;
  if (disposition && disposition.includes("filename=")) {
    const match = disposition.match(/filename="?([^";]+)"?/);
    if (match && match[1]) filename = match[1];
  }
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
