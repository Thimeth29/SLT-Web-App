export function getAuth() {
  try { return JSON.parse(localStorage.getItem("auth")); } catch { return null; }
}
export function setAuth(a) {
  if (a) localStorage.setItem("auth", JSON.stringify(a)); else localStorage.removeItem("auth");
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const a = getAuth();
  if (a?.token) headers.Authorization = "Bearer " + a.token;
  const res = await fetch("/api" + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (res.status === 401 && a) { setAuth(null); window.location.href = "/login"; throw new Error("Session expired"); }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed (" + res.status + ")");
  return data;
}

export async function downloadFile(path, defaultFilename = "export.csv") {
  const headers = {};
  const a = getAuth();
  if (a?.token) headers.Authorization = "Bearer " + a.token;
  const res = await fetch("/api" + path, { headers });
  if (res.status === 401 && a) {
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
