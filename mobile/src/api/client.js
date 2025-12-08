import { API_BASE_URL } from "../config";

export async function apiRequest(path, { method = "GET", token, body } = {}) {
  const url = `${API_BASE_URL}${path}`;

  const headers = {
    Accept: "application/json",
  };

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // JSON classique
  if (body && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  const options = {
    method,
    headers,
  };

  if (body) {
    options.body = isFormData ? body : JSON.stringify(body);
  }

  const res = await fetch(url, options);

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data && data.msg) {
        msg = data.msg;
      }
    } catch {
      // ignore parse error
    }
    throw new Error(msg);
  }

  // No content
  if (res.status === 204) return null;

  const contentType = res.headers.get("Content-Type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }

  return res.text();
}
