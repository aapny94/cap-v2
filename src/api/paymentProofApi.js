const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";
const PAYMENT_PROOFS_ENDPOINT = "/api/payment-proofs";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getPaymentProofsBaseUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}${PAYMENT_PROOFS_ENDPOINT}`;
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

function toCents(value) {
  if (value === undefined || value === null || value === "") return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return Math.round(numeric * 100);
}

function fromCents(value) {
  if (value === undefined || value === null || value === "") return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return numeric / 100;
}

function normalizeProofAmount(record) {
  if (!record) return record;
  const attrs = record.attributes;
  if (attrs && Object.prototype.hasOwnProperty.call(attrs, "amount")) {
    return {
      ...record,
      attributes: {
        ...attrs,
        amount: fromCents(attrs.amount),
      },
    };
  }
  if (Object.prototype.hasOwnProperty.call(record, "amount")) {
    return {
      ...record,
      amount: fromCents(record.amount),
    };
  }
  return record;
}

async function uploadReceipt(proofId, file) {
  if (!proofId) throw new Error("Missing payment proof id for upload");
  const formData = new FormData();
  formData.append("files", file);
  formData.append("ref", "api::payment-proof.payment-proof");
  formData.append("refId", String(proofId));
  formData.append("field", "receipt");

  const response = await fetch(getUploadUrl(), {
    method: "POST",
    headers: {
      ...(getStoredToken() ? { Authorization: `Bearer ${getStoredToken()}` } : {}),
    },
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to upload receipt");
  }

  const ids = Array.isArray(data) ? data.map((item) => item?.id).filter(Boolean) : [];
  return ids[0] || null;
}

async function findPaymentProofDocumentIdByNumericId(id) {
  const baseUrl = getPaymentProofsBaseUrl();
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

export async function fetchPaymentProofs({ populate = "*", searchParams } = {}) {
  const baseUrl = getPaymentProofsBaseUrl();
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
    throw new Error(data?.error?.message || "Failed to fetch payment proofs");
  }
  if (Array.isArray(data?.data)) {
    return {
      ...data,
      data: data.data.map(normalizeProofAmount),
    };
  }
  if (Array.isArray(data)) {
    return data.map(normalizeProofAmount);
  }
  return normalizeProofAmount(data);
}

export async function fetchPaymentProofById(id, { populate = "*" } = {}) {
  if (!id) throw new Error("Missing payment proof id");
  const baseUrl = getPaymentProofsBaseUrl();
  const url = new URL(`${baseUrl}/${id}`);
  if (populate) url.searchParams.set("populate", populate);

  const response = await fetch(url.toString(), {
    headers: buildHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to fetch payment proof");
  }
  return normalizeProofAmount(data);
}

export async function createPaymentProof(payload = {}, { receiptFile } = {}) {
  const { receipt, ...rest } = payload;
  const payloadWithCents = {
    ...rest,
    ...(Object.prototype.hasOwnProperty.call(rest, "amount")
      ? { amount: toCents(rest.amount) }
      : {}),
  };
  console.log("createPaymentProof payload:", payloadWithCents);
  const baseUrl = getPaymentProofsBaseUrl();
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ data: payloadWithCents }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.log("createPaymentProof error payload:", data);
  }
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to create payment proof");
  }

  const record = data?.data || data;
  const proofId = record?.id || record?.attributes?.id;
  const fileToUpload = receiptFile || (isFileLike(receipt) ? receipt : null);
  if (fileToUpload && proofId) {
    const receiptId = await uploadReceipt(proofId, fileToUpload);
    if (receiptId) {
      await updatePaymentProof(proofId, { receipt: receiptId });
    }
  }

  return normalizeProofAmount(data);
}

export async function updatePaymentProof(identifier, payload = {}, { receiptFile } = {}) {
  if (!identifier) throw new Error("Missing payment proof identifier");
  const { receipt, ...rest } = payload;
  const payloadWithCents = {
    ...rest,
    ...(Object.prototype.hasOwnProperty.call(rest, "amount")
      ? { amount: toCents(rest.amount) }
      : {}),
  };
  const baseUrl = getPaymentProofsBaseUrl();
  const nextData = {
    ...payloadWithCents,
    ...(receipt && !isFileLike(receipt) ? { receipt } : {}),
  };
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify({ data: nextData }),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findPaymentProofDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "PUT",
        headers: buildHeaders(),
        body: JSON.stringify({ data: nextData }),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to update payment proof");
  }

  const fileToUpload = receiptFile || (isFileLike(receipt) ? receipt : null);
  if (fileToUpload) {
    const receiptId = await uploadReceipt(identifier, fileToUpload);
    if (receiptId) {
      await updatePaymentProof(identifier, { receipt: receiptId });
    }
  }

  return normalizeProofAmount(data);
}

export async function deletePaymentProof(identifier) {
  if (!identifier) throw new Error("Missing payment proof identifier");
  const baseUrl = getPaymentProofsBaseUrl();
  let response = await fetch(`${baseUrl}/${identifier}`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 404 && /^\d+$/.test(String(identifier))) {
    const documentId = await findPaymentProofDocumentIdByNumericId(identifier);
    if (documentId) {
      response = await fetch(`${baseUrl}/${documentId}`, {
        method: "DELETE",
        headers: buildHeaders(),
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to delete payment proof");
  }
  return data;
}
