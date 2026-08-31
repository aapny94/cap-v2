const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";
const PROJECTS_ENDPOINT = "/api/projects";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getProjectsBaseUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}${PROJECTS_ENDPOINT}`;
}

function buildHeaders() {
  const token = getStoredToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function findProjectDocumentIdByNumericId(id) {
  const baseUrl = getProjectsBaseUrl();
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

export async function fetchProjects({ populate = "*", searchParams } = {}) {
  const baseUrl = getProjectsBaseUrl();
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
    throw new Error(data?.error?.message || "Failed to fetch projects");
  }
  return data;
}

export async function fetchProjectById(identifier, { populate = "*" } = {}) {
  if (!identifier) throw new Error("Missing project identifier");
  const baseUrl = getProjectsBaseUrl();
  const url = new URL(`${baseUrl}/${identifier}`);
  if (populate) url.searchParams.set("populate", populate);

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to fetch project");
  }
  return data;
}

export async function createProject(payload = {}) {
  const baseUrl = getProjectsBaseUrl();
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ data: payload }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error(
      "createProject error payload:",
      data,
      data?.error?.message,
      data?.error?.details,
    );
    throw new Error(data?.error?.message || "Failed to create project");
  }
  return data;
}

export async function updateProject(identifier, payload = {}) {
  if (!identifier) throw new Error("Missing project identifier");
  const baseUrl = getProjectsBaseUrl();
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify({ data: payload }),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findProjectDocumentIdByNumericId(identifier);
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
    throw new Error(data?.error?.message || "Failed to update project");
  }
  return data;
}

export async function deleteProject(identifier) {
  if (!identifier) throw new Error("Missing project identifier");
  const baseUrl = getProjectsBaseUrl();
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findProjectDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "DELETE",
        headers: buildHeaders(),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to delete project");
  }
  return data;
}
