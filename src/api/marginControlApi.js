const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";
const MARGIN_CONTROLS_ENDPOINT = "/api/margin-controls";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getMarginControlsBaseUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}${MARGIN_CONTROLS_ENDPOINT}`;
}

function buildHeaders() {
  const token = getStoredToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function findMarginControlDocumentIdByNumericId(id) {
  const baseUrl = getMarginControlsBaseUrl();
  const url = new URL(baseUrl);
  url.searchParams.set("filters[id][$eq]", String(id));
  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return null;
  const record = data?.data?.[0] || data?.[0] || null;
  return record?.documentId || record?.attributes?.documentId || null;
}

export async function fetchMarginControls({ populate = "*", searchParams } = {}) {
  const baseUrl = getMarginControlsBaseUrl();
  const url = new URL(baseUrl);
  if (populate) url.searchParams.set("populate", populate);
  if (searchParams && typeof searchParams === "object") {
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to fetch margin controls");
  }
  return data;
}

export async function fetchMarginControlById(identifier, { populate = "*" } = {}) {
  if (!identifier) throw new Error("Missing margin control identifier");
  const baseUrl = getMarginControlsBaseUrl();
  const url = new URL(`${baseUrl}/${identifier}`);
  if (populate) url.searchParams.set("populate", populate);

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to fetch margin control");
  }
  return data;
}

export async function createMarginControl(payload = {}) {
  const baseUrl = getMarginControlsBaseUrl();
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ data: payload }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to create margin control");
  }
  return data;
}

export async function updateMarginControl(identifier, payload = {}) {
  if (!identifier) throw new Error("Missing margin control identifier");
  const baseUrl = getMarginControlsBaseUrl();
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify({ data: payload }),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findMarginControlDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "PUT",
        headers: buildHeaders(),
        body: JSON.stringify({ data: payload }),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to update margin control");
  }
  return data;
}

export async function deleteMarginControl(identifier) {
  if (!identifier) throw new Error("Missing margin control identifier");
  const baseUrl = getMarginControlsBaseUrl();
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findMarginControlDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "DELETE",
        headers: buildHeaders(),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to delete margin control");
  }
  return data;
}
