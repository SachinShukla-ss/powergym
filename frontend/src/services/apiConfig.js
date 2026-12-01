const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const DEFAULT_TIMEOUT_MS = 30000;

export default async function apiClient({
  method = "GET",
  url = "",
  data = null,
  params = null,
  headers = {}
}) {
  const token = localStorage.getItem("token");

  let fullUrl = `${BASE_URL}${url}`;
  if (params && typeof params === "object") {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        qs.append(k, String(v));
      }
    });
    const queryString = qs.toString();
    if (queryString) {
      fullUrl += (fullUrl.includes("?") ? "&" : "?") + queryString;
    }
  }

  const finalHeaders = {
    "Content-Type": "application/json",
    ...headers
  };
  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const res = await fetch(fullUrl, {
      method: String(method).toUpperCase(),
      headers: finalHeaders,
      body: data !== null && data !== undefined && String(method).toUpperCase() !== "GET"
        ? JSON.stringify(data)
        : undefined,
      signal: controller.signal
    });

    const text = await res.text();
    let parsed = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = { message: text };
    }

    if (!res.ok) {
      if (res.status === 401 && !window.location.pathname.startsWith("/login")) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
      const err = new Error(parsed?.message || `HTTP ${res.status}`);
      err.response = { status: res.status, data: parsed };
      throw err;
    }

    return { data: parsed, status: res.status };
  } finally {
    clearTimeout(timer);
  }
}
