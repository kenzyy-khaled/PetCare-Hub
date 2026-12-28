const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const AUTH_TOKEN_KEY = "petcarehub-auth-token";
export const AUTH_USER_KEY = "petcarehub-demo-user";

export const UI_TO_API_ROLE = {
  "Pet Owner": "PET_OWNER",
  Veterinarian: "VETERINARIAN",
  "Shelter Staff": "SHELTER_STAFF",
  "Pet Shop Owner": "PET_SHOP_OWNER",
  "Service Provider": "SERVICE_PROVIDER",
  Administrator: "ADMINISTRATOR",
};

export const API_TO_UI_ROLE = {
  PET_OWNER: "Pet Owner",
  VETERINARIAN: "Veterinarian",
  SHELTER_STAFF: "Shelter Staff",
  PET_SHOP_OWNER: "Pet Shop Owner",
  SERVICE_PROVIDER: "Service Provider",
  ADMINISTRATOR: "Administrator",
};

export function formatEnumLabel(value) {
  if (!value) return "";
  return String(value)
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export async function apiRequest(path, options = {}) {
  const { method = "GET", body, token } = options;
  const authToken = token !== undefined ? token : getAuthToken();

  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      "Cannot reach the PetCare Hub backend server (http://localhost:5000). Please make sure the backend is running."
    );
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const err = new Error(data?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const authApi = {
  login: (email, password) =>
    apiRequest("/auth/login", { method: "POST", body: { email, password }, token: "" }),
  register: (payload) =>
    apiRequest("/auth/register", { method: "POST", body: payload, token: "" }),
};

export const petsApi = {
  listMine: () => apiRequest("/pets"),
  listPatients: () => apiRequest("/pets/patients"),
  create: (payload) => apiRequest("/pets", { method: "POST", body: payload }),
  update: (id, payload) =>
    apiRequest(`/pets/${id}`, { method: "PUT", body: payload }),
  remove: (id) => apiRequest(`/pets/${id}`, { method: "DELETE" }),
};

export const medicalRecordsApi = {
  create: (payload) =>
    apiRequest("/medical-records", { method: "POST", body: payload }),
  listForPet: (petId) => apiRequest(`/medical-records/pet/${petId}`),
  listVetRecords: () => apiRequest("/medical-records/vet"),
};

export const appointmentsApi = {
  getAvailability: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.date) qs.set("date", params.date);
    if (params.veterinarianId) qs.set("veterinarianId", String(params.veterinarianId));
    const query = qs.toString();
    return apiRequest(`/appointments/availability${query ? `?${query}` : ""}`);
  },
  updateAvailability: (payload) =>
    apiRequest("/appointments/availability", { method: "PUT", body: payload }),
  create: (payload) =>
    apiRequest("/appointments", { method: "POST", body: payload }),
  listMine: () => apiRequest("/appointments/my"),
  listVet: () => apiRequest("/appointments/vet"),
  updateStatus: (id, payload) =>
    apiRequest(`/appointments/${id}/status`, { method: "PATCH", body: payload }),
  respond: (id, action) =>
    apiRequest(`/appointments/${id}/respond`, {
      method: "PATCH",
      body: { action },
    }),
};

export const servicesApi = {
  listPublic: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.category && params.category !== "All") qs.set("category", params.category);
    if (params.search) qs.set("search", params.search);
    const query = qs.toString();
    return apiRequest(`/services${query ? `?${query}` : ""}`);
  },
  listMine: () => apiRequest("/services/my"),
  create: (payload) =>
    apiRequest("/services", { method: "POST", body: payload }),
  update: (id, payload) =>
    apiRequest(`/services/${id}`, { method: "PUT", body: payload }),
  remove: (id) => apiRequest(`/services/${id}`, { method: "DELETE" }),
  book: (payload) =>
    apiRequest("/services/bookings", { method: "POST", body: payload }),
  listMyBookings: () => apiRequest("/services/bookings/my"),
  listProviderBookings: () => apiRequest("/services/bookings/provider"),
  updateBookingStatus: (id, payload) =>
    apiRequest(`/services/bookings/${id}/status`, {
      method: "PATCH",
      body: payload,
    }),
  respondBooking: (id, action) =>
    apiRequest(`/services/bookings/${id}/respond`, {
      method: "PATCH",
      body: { action },
    }),
};

export const adoptionApi = {
  listListings: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.species && params.species !== "All") qs.set("species", params.species);
    if (params.search) qs.set("search", params.search);
    if (params.status) qs.set("status", params.status);
    const query = qs.toString();
    return apiRequest(`/adoption/listings${query ? `?${query}` : ""}`);
  },
  listShelterListings: () => apiRequest("/adoption/shelter/listings"),
  createListing: (payload) =>
    apiRequest("/adoption/listings", { method: "POST", body: payload }),
  updateListing: (id, payload) =>
    apiRequest(`/adoption/listings/${id}`, { method: "PUT", body: payload }),
  deleteListing: (id) =>
    apiRequest(`/adoption/listings/${id}`, { method: "DELETE" }),
  submitApplication: (payload) =>
    apiRequest("/adoption/applications", { method: "POST", body: payload }),
  listMyApplications: () => apiRequest("/adoption/applications/my"),
  listAllApplications: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set("status", params.status);
    const query = qs.toString();
    return apiRequest(`/adoption/applications${query ? `?${query}` : ""}`);
  },
  updateApplicationStatus: (id, payload) =>
    apiRequest(`/adoption/applications/${id}/status`, {
      method: "PATCH",
      body: payload,
    }),
  respondToApplication: (id, action) =>
    apiRequest(`/adoption/applications/${id}/confirm`, {
      method: "PATCH",
      body: { action },
    }),
};

export const marketplaceApi = {
  listShops: () => apiRequest("/marketplace/shops"),
  getMyShop: () => apiRequest("/marketplace/shops/my"),
  listProducts: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.category && params.category !== "All") qs.set("category", params.category);
    if (params.search) qs.set("search", params.search);
    if (params.sort) qs.set("sort", params.sort);
    const query = qs.toString();
    return apiRequest(`/marketplace/products${query ? `?${query}` : ""}`);
  },
  getShopInventory: () => apiRequest("/marketplace/shop/products"),
  createProduct: (payload) =>
    apiRequest("/marketplace/products", { method: "POST", body: payload }),
  updateProduct: (id, payload) =>
    apiRequest(`/marketplace/products/${id}`, { method: "PUT", body: payload }),
  adjustStock: (id, payload) =>
    apiRequest(`/marketplace/products/${id}/stock`, {
      method: "PATCH",
      body: payload,
    }),
  deleteProduct: (id) =>
    apiRequest(`/marketplace/products/${id}`, { method: "DELETE" }),
};

export const cartApi = {
  get: () => apiRequest("/cart"),
  addItem: (productId, quantity = 1) =>
    apiRequest("/cart/items", {
      method: "POST",
      body: { productId, quantity },
    }),
  updateItem: (itemId, quantity) =>
    apiRequest(`/cart/items/${itemId}`, {
      method: "PATCH",
      body: { quantity },
    }),
  removeItem: (itemId) =>
    apiRequest(`/cart/items/${itemId}`, { method: "DELETE" }),
  clear: () => apiRequest("/cart", { method: "DELETE" }),
};

export const ordersApi = {
  create: (payload) => apiRequest("/orders", { method: "POST", body: payload }),
  listMine: () => apiRequest("/orders/my"),
  listShopIncoming: () => apiRequest("/orders/shop/incoming"),
  cancel: (id) => apiRequest(`/orders/${id}/cancel`, { method: "PATCH" }),
  updateStatus: (id, status) =>
    apiRequest(`/orders/${id}/status`, { method: "PATCH", body: { status } }),
};

export const paymentsApi = {
  processMock: (payload) =>
    apiRequest("/payments/mock", { method: "POST", body: payload }),
  listMine: () => apiRequest("/payments/my"),
  refund: (id) => apiRequest(`/payments/${id}/refund`, { method: "POST" }),
};

export const notificationsApi = {
  list: (unreadOnly = false) =>
    apiRequest(`/notifications${unreadOnly ? "?unreadOnly=true" : ""}`),
  markRead: (id) =>
    apiRequest(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () =>
    apiRequest("/notifications/read-all", { method: "PATCH" }),
  remove: (id) => apiRequest(`/notifications/${id}`, { method: "DELETE" }),
};

export const adminApi = {
  getOverview: () => apiRequest("/admin/overview"),
  listUsers: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.role && params.role !== "ALL") qs.set("role", params.role);
    if (params.status && params.status !== "ALL") qs.set("status", params.status);
    if (params.search) qs.set("search", params.search);
    const query = qs.toString();
    return apiRequest(`/admin/users${query ? `?${query}` : ""}`);
  },
  updateUserStatus: (id, status) =>
    apiRequest(`/admin/users/${id}/status`, {
      method: "PATCH",
      body: { status },
    }),
  updateUserRole: (id, role) =>
    apiRequest(`/admin/users/${id}/role`, {
      method: "PATCH",
      body: { role },
    }),
  getModeration: () => apiRequest("/admin/moderation"),
  moderateListing: (id, status) =>
    apiRequest(`/admin/moderation/listings/${id}`, {
      method: "PATCH",
      body: { status },
    }),
  moderateProduct: (id, isApproved) =>
    apiRequest(`/admin/moderation/products/${id}`, {
      method: "PATCH",
      body: { isApproved },
    }),
  broadcastNotification: (payload) =>
    apiRequest("/admin/notifications/broadcast", {
      method: "POST",
      body: payload,
    }),
};
