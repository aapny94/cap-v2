const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";
const USERS_ENDPOINT = import.meta.env.VITE_STRAPI_USERS_ENDPOINT || "";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";



// get current user data base on localStorage token //

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getStoredUser() {
  const raw = localStorage.getItem(`${TOKEN_KEY}_user`);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getCurrentUserId() {
  const user = getStoredUser();
  return user?.id ?? user?.documentId ?? null;
}

function hasPrivilegedUserRole() {
  const user = getStoredUser();
  const roleValue = user?.UserRole || user?.userRole || user?.userrole || "";
  const normalizedRole = String(roleValue).toLowerCase();
  return normalizedRole === "admin" || normalizedRole === "webmin";
}

function getUsersBaseUrl() {
  if (USERS_ENDPOINT) {
    if (/^https?:\/\//i.test(USERS_ENDPOINT)) return USERS_ENDPOINT;
    if (!STRAPI_URL) return USERS_ENDPOINT;
    return `${STRAPI_URL}${USERS_ENDPOINT.startsWith("/") ? "" : "/"}${USERS_ENDPOINT}`;
  }
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}/api/users`;
}

function getUploadUrl() {
  if (!STRAPI_URL) throw new Error("Missing VITE_STRAPI_URL");
  return `${STRAPI_URL}/api/upload`;
}

async function uploadUserAvatar(userId, file, token) {
  const formData = new FormData();
  formData.append("files", file);
  formData.append("ref", "plugin::users-permissions.user");
  formData.append("refId", String(userId));
  formData.append("field", "avatar");

  const response = await fetch(getUploadUrl(), {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to upload avatar");
  }

  return data;
}

export async function fetchUserById(userId, { populate = "*" } = {}) {
  if (!userId) throw new Error("Missing userId");

  const baseUrl = getUsersBaseUrl();
  const url = new URL(`${baseUrl}/${userId}`);
  if (populate) url.searchParams.set("populate", populate);

  const token = getStoredToken();
  const response = await fetch(url.toString(), {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || "Failed to fetch user";
    throw new Error(message);
  }

  return data;
}

export async function fetchCurrentUser(options) {
  const userId = getCurrentUserId();
  if (!userId) throw new Error("No user id found in localStorage");

  return fetchUserById(userId, options);
}

export async function updateCurrentUserProfile(profilePayload = {}) {
  const userId = getCurrentUserId();
  if (!userId) throw new Error("No user id found in localStorage");

  const { avatar, defaultPicture, ...rest } = profilePayload;
  const avatarFile = avatar || defaultPicture || null;
  const baseUrl = getUsersBaseUrl();
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  if (avatarFile) {
    // Users-permissions user updates often require the upload endpoint to link media.
    await uploadUserAvatar(userId, avatarFile, token);
  }

  const response = await fetch(`${baseUrl}/${userId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(rest),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to update profile");
  }

  localStorage.setItem(`${TOKEN_KEY}_user`, JSON.stringify(data));
  return data;
}

export async function updateCurrentUserPassword(password) {
  const userId = getCurrentUserId();
  if (!userId) throw new Error("No user id found in localStorage");
  if (!password) throw new Error("Missing password");

  const baseUrl = getUsersBaseUrl();
  const token = getStoredToken();
  const response = await fetch(`${baseUrl}/${userId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ password }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to update password");
  }

  return data;
}

export async function fetchUsers({
  populate = "*",
  searchParams,
  allowUnprivileged = false,
} = {}) {
  if (!allowUnprivileged && !hasPrivilegedUserRole()) {
    throw new Error("Not authorized to fetch all users");
  }

  const baseUrl = getUsersBaseUrl();
  const url = new URL(baseUrl);
  if (populate) url.searchParams.set("populate", populate);
  if (searchParams && typeof searchParams === "object") {
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const token = getStoredToken();
  const response = await fetch(url.toString(), {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || "Failed to fetch users";
    throw new Error(message);
  }

  return data;
}
// end of the current user GET functions //

// create new user function //

export async function updateUserRole(userId, newUserRole) {
  if (!hasPrivilegedUserRole()) {
    throw new Error("Not authorized to update user role");
  }
  if (!userId) throw new Error("Missing user id");
  if (!newUserRole) throw new Error("Missing new user role");

  const baseUrl = getUsersBaseUrl();
  const token = getStoredToken();
  const response = await fetch(`${baseUrl}/${userId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      UserRole: newUserRole,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to update user role");
  }

  return data;
}

export async function updateUserBlocked(userId, blocked) {
  if (!hasPrivilegedUserRole()) {
    throw new Error("Not authorized to update user status");
  }
  if (!userId) throw new Error("Missing user id");

  const baseUrl = getUsersBaseUrl();
  const token = getStoredToken();
  const response = await fetch(`${baseUrl}/${userId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ blocked: Boolean(blocked) }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to update user status");
  }

  return data;
}

export async function deleteUser(userId) {
  if (!hasPrivilegedUserRole()) {
    throw new Error("Not authorized to delete user");
  }
  if (!userId) throw new Error("Missing user id");

  const baseUrl = getUsersBaseUrl();
  const token = getStoredToken();
  const response = await fetch(`${baseUrl}/${userId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to delete user");
  }

  return data;
}

export async function createUser(userPayload, { confirmed = true } = {}) {
  if (!userPayload || typeof userPayload !== "object") {
    throw new Error("Missing user payload");
  }

  const { avatar, defaultPicture, ...rest } = userPayload;
  const avatarFile = avatar || defaultPicture || null;

  const baseUrl = getUsersBaseUrl();
  const token = getStoredToken();
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  // Replace with your actual authenticated role id
  const AUTHENTICATED_ROLE_ID = 1;

  let body;
  if (avatarFile) {
    const formData = new FormData();
    Object.entries({
      ...rest,
      role: AUTHENTICATED_ROLE_ID, // ✅ integer id
      confirmed,
    }).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value));
      }
    });
    formData.append("files.avatar", avatarFile);
    body = formData;
  } else {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify({
      ...rest,
      role: AUTHENTICATED_ROLE_ID, // ✅ integer id
      confirmed,
    });
  }

  const response = await fetch(baseUrl, {
    method: "POST",
    headers,
    body,
  });

  const data = await response.json();
  if (!response.ok) {
    console.error("Create user error:", response.status, data);
    console.log("Create user error message:", data?.error?.message);
    console.log("Create user error details:", data?.error?.details);
    console.log("Create user error name:", data?.error?.name);
    throw new Error(data?.error?.message || "Failed to create user");
  }
  return data;
}

// end of user creation function //
