const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";
const ORG_ENDPOINT = import.meta.env.VITE_STRAPI_ORG_ENDPOINT || "";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function buildHeaders({ json = true } = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function getOrgBaseUrl() {
  if (ORG_ENDPOINT) {
    if (/^https?:\/\//i.test(ORG_ENDPOINT)) return ORG_ENDPOINT;
    if (!STRAPI_URL) return ORG_ENDPOINT;
    return `${STRAPI_URL}${ORG_ENDPOINT.startsWith("/") ? "" : "/"}${ORG_ENDPOINT}`;
  }
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}/api/organizations`;
}

function getUploadUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}/api/upload`;
}

async function uploadOrganizationMedia(orgId, file, field) {
  if (!orgId) throw new Error("Missing organization id for upload");
  if (!field) throw new Error("Missing media field");
  const formData = new FormData();
  formData.append("files", file);
  formData.append("ref", "api::organization.organization");
  formData.append("refId", String(orgId));
  formData.append("field", field);

  const response = await fetch(getUploadUrl(), {
    method: "POST",
    headers: buildHeaders({ json: false }),
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to upload logo");
  }

  const ids = Array.isArray(data) ? data.map((item) => item?.id).filter(Boolean) : [];
  return ids;
}

export async function fetchOrganizations({ populate = "*", searchParams } = {}) {
  const baseUrl = getOrgBaseUrl();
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
    const message = data?.error?.message || "Failed to fetch organizations";
    throw new Error(message);
  }

  return data;
}

export async function fetchOrganizationById(id, { populate = "*" } = {}) {
  if (!id) throw new Error("Missing organization id");

  const baseUrl = getOrgBaseUrl();
  const url = new URL(`${baseUrl}/${id}`);
  if (populate) url.searchParams.set("populate", populate);

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });

  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || "Failed to fetch organization";
    throw new Error(message);
  }

  return data;
}

export async function updateOrganization(
  orgIdentifier,
  payload = {},
  { orgId } = {},
) {
  if (!orgIdentifier) throw new Error("Missing organization identifier");

  const { icon_logo, iconLogo, logo, doc_logo, docLogo, ...rest } = payload;
  const logoFile = icon_logo || iconLogo || logo || null;
  const docLogoFile = doc_logo || docLogo || null;
  const baseUrl = getOrgBaseUrl();
  let nextData = { ...rest };

  if (logoFile) {
    const uploadedIds = await uploadOrganizationMedia(orgId, logoFile, "icon_logo");
    if (uploadedIds.length > 0) {
      // For media fields, explicitly set the relation to the new upload ids.
      nextData = { ...nextData, icon_logo: uploadedIds };
    }
  }
  if (docLogoFile) {
    const uploadedIds = await uploadOrganizationMedia(orgId, docLogoFile, "doc_logo");
    if (uploadedIds.length > 0) {
      nextData = { ...nextData, doc_logo: uploadedIds };
    }
  }

  const identifiers = [orgIdentifier];
  if (orgId && String(orgId) !== String(orgIdentifier)) {
    identifiers.push(orgId);
  }

  let lastError;
  for (const id of identifiers) {
    const response = await fetch(`${baseUrl}/${id}`, {
      method: "PUT",
      headers: buildHeaders(),
      body: JSON.stringify({ data: nextData }),
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok) return data;
    lastError = data?.error?.message || `Failed to update organization (${response.status})`;
    if (response.status !== 404) break;
  }

  throw new Error(lastError || "Failed to update organization");
}
