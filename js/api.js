let isRedirectingToLogin = false;
function handleExpiredSession(customMessage) {
  clearAuthSession();

  const message =
    customMessage ||
    "Sesi Anda telah berakhir atau token tidak valid. Silakan login kembali.";

  setAuthNotice(message, "error");

  if (
    !isRedirectingToLogin &&
    !window.location.pathname.endsWith("login.html")
  ) {
    isRedirectingToLogin = true;
    window.location.href = "login.html";
  }
}

/**
 * Pembungkus fetch terpusat untuk seluruh request ke FlipPlay REST API.
 * @param {string} endpoint - Path relatif setelah /api, contoh: '/media', '/creator/media'
 * @param {RequestInit} options - Opsi fetch standar (method, body, headers, dll.)
 */
async function apiFetch(endpoint, options = {}) {
  const token = getToken();

  const headers = {
    Accept: "application/json",
    ...options.headers,
  };

  if (!(options.body instanceof FormData) && options.body) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (networkError) {
    const err = new Error(
      "Tidak dapat terhubung ke server API. Pastikan `php artisan serve` berjalan dan konfigurasi CORS sudah benar.",
    );
    err.status = 0;
    throw err;
  }

  if (response.status === 401) {
    const errorBody = await response.json().catch(() => null);
    handleExpiredSession(
      "Sesi Anda telah berakhir atau token tidak valid (401). Silakan login kembali.",
    );
    const err = new Error(
      errorBody?.message || "Sesi berakhir, silakan login ulang.",
    );
    err.status = 401;
    err.body = errorBody;
    throw err;
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const err = new Error(
      errorBody?.message ||
        `Terjadi kesalahan pada server (${response.status}).`,
    );
    err.status = response.status;
    err.body = errorBody;
    throw err;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}
