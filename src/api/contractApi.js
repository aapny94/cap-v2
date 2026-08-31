const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";
const CONTRACTS_ENDPOINT = "/api/contracts";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getContractsBaseUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}${CONTRACTS_ENDPOINT}`;
}

function buildHeaders() {
  const token = getStoredToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function fetchContracts({ populate = "*", searchParams } = {}) {
  const baseUrl = getContractsBaseUrl();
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
    const message = data?.error?.message || "Failed to fetch contracts";
    throw new Error(message);
  }
  return data;
}

export async function fetchContractById(id, { populate = "*" } = {}) {
  if (!id) throw new Error("Missing contract id");
  const baseUrl = getContractsBaseUrl();
  const url = new URL(`${baseUrl}/${id}`);
  if (populate) url.searchParams.set("populate", populate);

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || "Failed to fetch contract";
    throw new Error(message);
  }
  return data;
}

export async function fetchContractByDocumentId(
  documentId,
  { populate = "*" } = {},
) {
  if (!documentId) throw new Error("Missing contract document id");
  const baseUrl = getContractsBaseUrl();
  const url = new URL(baseUrl);
  url.searchParams.set("filters[documentId][$eq]", documentId);
  if (populate) url.searchParams.set("populate", populate);

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || "Failed to fetch contract";
    throw new Error(message);
  }
  return data;
}

async function findContractIdByDocumentId(documentId) {
  const data = await fetchContractByDocumentId(documentId);
  const record = data?.data?.[0] || data?.[0] || null;
  return record?.id || record?.attributes?.id || null;
}

export async function createContract(payload = {}) {
  const baseUrl = getContractsBaseUrl();
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ data: payload }),
  });
  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || "Failed to create contract";
    throw new Error(message);
  }
  return data;
}

export async function updateContractByDocumentId(documentId, payload = {}) {
  if (!documentId) throw new Error("Missing contract document id");
  const baseUrl = getContractsBaseUrl();
  let response = await fetch(`${baseUrl}/${documentId}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify({ data: payload }),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(documentId))) {
    return updateContract(documentId, payload);
  }

  if (!response.ok) {
    const message = data?.error?.message || "Failed to update contract";
    throw new Error(message);
  }
  return data;
}

export async function updateContract(id, payload = {}) {
  if (!id) throw new Error("Missing contract id");
  const baseUrl = getContractsBaseUrl();
  const response = await fetch(`${baseUrl}/${id}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify({ data: payload }),
  });
  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || "Failed to update contract";
    throw new Error(message);
  }
  return data;
}

export async function deleteContract(id) {
  if (!id) throw new Error("Missing contract id");
  const baseUrl = getContractsBaseUrl();
  let response = await fetch(`${baseUrl}/${id}`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && !/^\d+$/.test(String(id))) {
    const contractId = await findContractIdByDocumentId(id);
    if (contractId) {
      response = await fetch(`${baseUrl}/${contractId}`, {
        method: "DELETE",
        headers: buildHeaders(),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    const message = data?.error?.message || "Failed to delete contract";
    throw new Error(message);
  }
  return data;
}
