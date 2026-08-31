const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";

function buildAuthUrl(path) {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}${path}`;
}

async function postJson(path, payload) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  let response;
  try {
    response = await fetch(buildAuthUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload || {}),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("Request timeout. Please check backend/email server and try again.");
    }
    throw new Error(
      `Cannot connect to backend (${STRAPI_URL}). Make sure Strapi is running.`,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      data?.error?.message || data?.message || `Request failed (${response.status})`,
    );
  }
  return data;
}

export function requestPasswordReset(email) {
  return postJson("/api/auth/forgot-password-2h", { email });
}

export function resetPasswordWithToken({ code, password, passwordConfirmation }) {
  return postJson("/api/auth/reset-password-2h", {
    code,
    password,
    passwordConfirmation,
  });
}
