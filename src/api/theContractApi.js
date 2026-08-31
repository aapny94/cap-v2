const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";
const THE_CONTRACTS_ENDPOINT = "/api/the-contracts";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getTheContractsBaseUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}${THE_CONTRACTS_ENDPOINT}`;
}

function buildHeaders() {
  const token = getStoredToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function normalizeTheContractPayload(payload = {}, { forCreate = false } = {}) {
  const data = { ...payload };
  if (data.isActive !== undefined) {
    data.isActive = Boolean(data.isActive);
  } else if (forCreate) {
    data.isActive = false;
  }
  return data;
}

async function findTheContractDocumentIdByNumericId(id) {
  const baseUrl = getTheContractsBaseUrl();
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

export async function fetchTheContracts({ populate = "*", searchParams } = {}) {
  const baseUrl = getTheContractsBaseUrl();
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
    throw new Error(data?.error?.message || "Failed to fetch the contracts");
  }
  return data;
}

export async function fetchTheContractById(identifier, { populate = "*" } = {}) {
  if (!identifier) throw new Error("Missing the contract identifier");
  const baseUrl = getTheContractsBaseUrl();
  const url = new URL(`${baseUrl}/${identifier}`);
  if (populate) url.searchParams.set("populate", populate);

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to fetch the contract");
  }
  return data;
}

export async function createTheContract(payload = {}) {
  const baseUrl = getTheContractsBaseUrl();
  const normalizedPayload = normalizeTheContractPayload(payload, {
    forCreate: true,
  });
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ data: normalizedPayload }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to create the contract");
  }
  return data;
}

export async function updateTheContract(identifier, payload = {}) {
  if (!identifier) throw new Error("Missing the contract identifier");
  const baseUrl = getTheContractsBaseUrl();
  const normalizedPayload = normalizeTheContractPayload(payload);
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify({ data: normalizedPayload }),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findTheContractDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "PUT",
        headers: buildHeaders(),
        body: JSON.stringify({ data: normalizedPayload }),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to update the contract");
  }
  return data;
}

export async function deleteTheContract(identifier) {
  if (!identifier) throw new Error("Missing the contract identifier");
  const baseUrl = getTheContractsBaseUrl();
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findTheContractDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "DELETE",
        headers: buildHeaders(),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to delete the contract");
  }
  return data;
}
