let sessionToken = null;

export function getAuth() {
  try {
    const auth = JSON.parse(localStorage.getItem("auth"));
    if (auth?.token) {
      sessionToken = auth.token;
      const { token, ...safeAuth } = auth;
      localStorage.setItem("auth", JSON.stringify(safeAuth));
      return safeAuth;
    }
    return auth;
  } catch { return null; }
}
export function setAuth(a) {
  sessionToken = a?.token || null;
  if (a) {
    const { token, ...safeAuth } = a;
    localStorage.setItem("auth", JSON.stringify(safeAuth));
  } else {
    localStorage.removeItem("auth");
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const auth = getAuth();
  if (sessionToken) headers.Authorization = "Bearer " + sessionToken;
  const res = await fetch("/api" + path, {
    method,
    headers,
    credentials: "include",
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && auth) { setAuth(null); window.location.href = "/login"; throw new Error("Session expired"); }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed (" + res.status + ")");
  if (data.token) sessionToken = data.token;
  return data;
}

export async function downloadFile(path, defaultFilename = "export.csv") {
  const auth = getAuth();
  const headers = {};
  if (sessionToken) headers.Authorization = "Bearer " + sessionToken;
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
