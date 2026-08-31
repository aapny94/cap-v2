const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";
const SERVICE_TYPES_ENDPOINT = "/api/service-types";
const SERVICE_LISTS_ENDPOINT = "/api/service-lists";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getServiceTypesBaseUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}${SERVICE_TYPES_ENDPOINT}`;
}

function getServiceListsBaseUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}${SERVICE_LISTS_ENDPOINT}`;
}

function buildHeaders() {
  const token = getStoredToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function normalizeServiceTypePayload(payload = {}) {
  const data = { ...payload };

  if (data.isAble !== undefined) {
    data.isAble = Boolean(data.isAble);
  }

  if (data.position !== undefined && data.position !== null && data.position !== "") {
    const numericPosition = Number(data.position);
    if (Number.isFinite(numericPosition)) {
      data.position = numericPosition;
    } else {
      delete data.position;
    }
  }

  return data;
}

function normalizeServiceListPayload(payload = {}) {
  const data = { ...payload };

  const normalizeNumber = (value) => {
    if (value === undefined) return undefined;
    if (value === null || value === "") return null;
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return null;
    return Number(numericValue.toFixed(2));
  };

  if (Object.prototype.hasOwnProperty.call(data, "price")) {
    data.price = normalizeNumber(data.price);
  }

  if (Object.prototype.hasOwnProperty.call(data, "cost")) {
    data.cost = normalizeNumber(data.cost);
  }

  return data;
}

async function findServiceTypeDocumentIdByNumericId(id) {
  const baseUrl = getServiceTypesBaseUrl();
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

async function findServiceListDocumentIdByNumericId(id) {
  const baseUrl = getServiceListsBaseUrl();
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

export async function fetchServiceListsByServiceType(
  identifier,
  { pageSize = 500, numericId } = {},
) {
  const byDocumentId = await fetchServiceLists({
    populate: "*",
    searchParams: {
      "filters[service_type][documentId][$eq]": String(identifier),
      "pagination[pageSize]": pageSize,
    },
  });
  const docData = Array.isArray(byDocumentId?.data)
    ? byDocumentId.data
    : Array.isArray(byDocumentId)
      ? byDocumentId
      : [];
  if (docData.length > 0) return docData;

  const fallbackId = numericId || identifier;
  const isNumeric = /^\d+$/.test(String(fallbackId));
  if (!isNumeric) return [];

  const byId = await fetchServiceLists({
    populate: "*",
    searchParams: {
      "filters[service_type][id][$eq]": String(fallbackId),
      "pagination[pageSize]": pageSize,
    },
  });
  return Array.isArray(byId?.data)
    ? byId.data
    : Array.isArray(byId)
      ? byId
      : [];
}

export async function fetchServiceTypes({ populate = "*", searchParams } = {}) {
  const baseUrl = getServiceTypesBaseUrl();
  const url = new URL(baseUrl);
  if (populate) url.searchParams.set("populate", populate);
  if (!searchParams?.["sort[0]"]) {
    url.searchParams.set("sort[0]", "position:asc");
  }
  if (!searchParams?.["sort[1]"]) {
    url.searchParams.set("sort[1]", "id:asc");
  }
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
    throw new Error(data?.error?.message || "Failed to fetch service types");
  }
  return data;
}

export async function fetchServiceTypeById(identifier, { populate = "*" } = {}) {
  if (!identifier) throw new Error("Missing service type identifier");
  const baseUrl = getServiceTypesBaseUrl();
  const url = new URL(`${baseUrl}/${identifier}`);
  if (populate) url.searchParams.set("populate", populate);

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to fetch service type");
  }
  return data;
}

export async function createServiceType(payload = {}) {
  const baseUrl = getServiceTypesBaseUrl();
  const normalizedPayload = normalizeServiceTypePayload(payload);
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ data: normalizedPayload }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to create service type");
  }
  return data;
}

export async function updateServiceType(identifier, payload = {}) {
  if (!identifier) throw new Error("Missing service type identifier");
  const baseUrl = getServiceTypesBaseUrl();
  const normalizedPayload = normalizeServiceTypePayload(payload);
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify({ data: normalizedPayload }),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findServiceTypeDocumentIdByNumericId(identifier);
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
    throw new Error(data?.error?.message || "Failed to update service type");
  }
  return data;
}

export async function deleteServiceType(identifier) {
  if (!identifier) throw new Error("Missing service type identifier");

  // Delete linked service-list rows first to avoid orphan relations.
  const relatedLists = await fetchServiceListsByServiceType(identifier);
  for (const item of relatedLists) {
    const itemAttrs = item?.attributes || item || {};
    const relatedIdentifier =
      item?.documentId || itemAttrs?.documentId || item?.id || itemAttrs?.id || null;
    if (relatedIdentifier) {
      await deleteServiceList(relatedIdentifier);
    }
  }

  const baseUrl = getServiceTypesBaseUrl();
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findServiceTypeDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "DELETE",
        headers: buildHeaders(),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to delete service type");
  }
  return data;
}

export async function fetchServiceLists({ populate = "*", searchParams } = {}) {
  const baseUrl = getServiceListsBaseUrl();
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
    throw new Error(data?.error?.message || "Failed to fetch service lists");
  }
  return data;
}

export async function fetchServiceListById(identifier, { populate = "*" } = {}) {
  if (!identifier) throw new Error("Missing service list identifier");
  const baseUrl = getServiceListsBaseUrl();
  const url = new URL(`${baseUrl}/${identifier}`);
  if (populate) url.searchParams.set("populate", populate);

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to fetch service list");
  }
  return data;
}

export async function createServiceList(payload = {}) {
  const baseUrl = getServiceListsBaseUrl();
  const normalizedPayload = normalizeServiceListPayload(payload);
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ data: normalizedPayload }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to create service list");
  }
  return data;
}

export async function updateServiceList(identifier, payload = {}) {
  if (!identifier) throw new Error("Missing service list identifier");
  const baseUrl = getServiceListsBaseUrl();
  const normalizedPayload = normalizeServiceListPayload(payload);
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify({ data: normalizedPayload }),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findServiceListDocumentIdByNumericId(identifier);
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
    throw new Error(data?.error?.message || "Failed to update service list");
  }
  return data;
}

export async function deleteServiceList(identifier) {
  if (!identifier) throw new Error("Missing service list identifier");
  const baseUrl = getServiceListsBaseUrl();
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findServiceListDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "DELETE",
        headers: buildHeaders(),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to delete service list");
  }
  return data;
}
