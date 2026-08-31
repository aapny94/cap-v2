const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";
const DOCUMENT_UPLOADS_ENDPOINT = "/api/document-uploads";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getDocumentUploadsBaseUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}${DOCUMENT_UPLOADS_ENDPOINT}`;
}

function getUploadUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}/api/upload`;
}

function buildHeaders() {
  const token = getStoredToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function isFileLike(value) {
  if (!value) return false;
  if (typeof File !== "undefined" && value instanceof File) return true;
  if (typeof Blob !== "undefined" && value instanceof Blob) return true;
  return false;
}

async function uploadDocumentFile(documentUploadId, file) {
  if (!documentUploadId || !file) return null;
  const formData = new FormData();
  formData.append("files", file);
  formData.append("ref", "api::document-upload.document-upload");
  formData.append("refId", String(documentUploadId));
  formData.append("field", "files");

  const response = await fetch(getUploadUrl(), {
    method: "POST",
    headers: {
      ...(getStoredToken() ? { Authorization: `Bearer ${getStoredToken()}` } : {}),
    },
    body: formData,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to upload document file");
  }
  return data;
}

async function findDocumentUploadDocumentIdByNumericId(id) {
  const baseUrl = getDocumentUploadsBaseUrl();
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

export async function fetchDocumentUploads({ populate = "*", searchParams } = {}) {
  const baseUrl = getDocumentUploadsBaseUrl();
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
    throw new Error(data?.error?.message || "Failed to fetch document uploads");
  }
  return data;
}

export async function fetchDocumentUploadById(identifier, { populate = "*" } = {}) {
  if (!identifier) throw new Error("Missing document upload identifier");
  const baseUrl = getDocumentUploadsBaseUrl();
  const url = new URL(`${baseUrl}/${identifier}`);
  if (populate) url.searchParams.set("populate", populate);

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to fetch document upload");
  }
  return data;
}

export async function createDocumentUpload(payload = {}, { file } = {}) {
  const { files, ...rest } = payload;
  const baseUrl = getDocumentUploadsBaseUrl();
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ data: rest }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to create document upload");
  }
  const created = data?.data || data || {};
  const createdId = created?.id || created?.attributes?.id || null;
  const fileToUpload = file || (isFileLike(files) ? files : null);
  if (createdId && fileToUpload) {
    await uploadDocumentFile(createdId, fileToUpload);
  }
  return data;
}

export async function updateDocumentUpload(identifier, payload = {}, { file } = {}) {
  if (!identifier) throw new Error("Missing document upload identifier");
  const { files, ...rest } = payload;
  const baseUrl = getDocumentUploadsBaseUrl();
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify({ data: rest }),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findDocumentUploadDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "PUT",
        headers: buildHeaders(),
        body: JSON.stringify({ data: rest }),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to update document upload");
  }
  const fileToUpload = file || (isFileLike(files) ? files : null);
  if (fileToUpload) {
    const uploadId =
      /^\d+$/.test(String(identifier))
        ? identifier
        : data?.data?.id || data?.id || null;
    if (uploadId) {
      await uploadDocumentFile(uploadId, fileToUpload);
    }
  }
  return data;
}

export async function deleteDocumentUpload(identifier) {
  if (!identifier) throw new Error("Missing document upload identifier");
  const baseUrl = getDocumentUploadsBaseUrl();
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findDocumentUploadDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "DELETE",
        headers: buildHeaders(),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to delete document upload");
  }
  return data;
}
