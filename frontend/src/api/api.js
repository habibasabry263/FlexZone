import axios from 'axios';

/**
 * Axios API client — uses token from localStorage.
 * Base URL uses Vite proxy: /api → backend.
 */
const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  if (typeof localStorage !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

async function request(path, options = {}) {
  try {
    const res = await api.request({
      url: path,
      method: options.method || 'GET',
      data: options.body ? JSON.parse(options.body) : options.data,
      headers: options.headers || undefined
    });
    return res.data;
  } catch (err) {
    const message = err?.response?.data?.error || err?.response?.data?.message || err.message || 'Request failed';
    throw new Error(message);
  }
}

/** Plans — AI & Coach Review */
export const plansApi = {
  getPending: () => request('/plans/pending'),
  getCurrent: () => request('/plans/current'),
  selectCoach: (body) => request('/plans/select-coach', { method: 'POST', body: JSON.stringify(body) }),
  generateBasicPlan: (clientId) =>
    request('/plans/generate-basic-plan', {
      method: 'POST',
      body: JSON.stringify(clientId != null ? { clientId } : {})
    }),
  approve: (planId, body) => request(`/plans/${planId}/approve`, { method: 'PATCH', body: JSON.stringify(body) }),
  reject: (planId, body) => request(`/plans/${planId}/reject`, { method: 'PUT', body: JSON.stringify(body) })
};

/** Coaches — list, get by id, coach profile update, AI recommend */
export const coachesApi = {
  list: () => request('/coaches'),
  getById: (id) => request(`/coaches/${id}`),
  updateProfile: (body) => request('/coaches/profile', { method: 'PATCH', body: JSON.stringify(body) }),
  recommend: () => request('/coaches/recommend')
};

/** Products — from PostgreSQL PRODUCT; create/update/delete require shop_manager */
export const productsApi = {
  list: (category) => request(category ? `/products?category=${encodeURIComponent(category)}` : '/products'),
  create: (body) => request('/products', { method: 'POST', data: body }),
  update: (id, body) => request(`/products/${id}`, { method: 'PUT', data: body }),
  delete: (id) => request(`/products/${id}`, { method: 'DELETE' })
};

/** Orders — checkout: inventory check, payment, ORDER + ORDER_ITEM, stock update */
export const ordersApi = {
  checkout: (body) => request('/orders/checkout', { method: 'POST', body: JSON.stringify(body) })
};

/** Notifications — View Notification, mark read */
export const notificationsApi = {
  list: () => request('/notifications'),
  markRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' })
};

/** Analytics — PROGRESS_REPORT & ATTENDANCE */
export const analyticsApi = {
  getProgress: (clientId) =>
    request(clientId ? `/analytics/progress/${clientId}` : '/analytics/progress'),
  submitProgress: (body) =>
    request('/analytics/progress', { method: 'POST', body: JSON.stringify(body) }),
  getCoachClientsReport: () => request('/analytics/coach/clients'),
  getGymAttendance: (days) =>
    request(days ? `/analytics/gym/attendance?days=${days}` : '/analytics/gym/attendance')
};

/** Two-Factor Authentication */
export const twoFaApi = {
  status: () => request('/auth/2fa/status'),
  setup: () => request('/auth/2fa/setup', { method: 'POST' }),
  verify: (code) => request('/auth/2fa/verify', { method: 'POST', body: JSON.stringify({ code }) }),
  disable: (password, code) =>
    request('/auth/2fa/disable', { method: 'POST', body: JSON.stringify({ password, code }) }),
  validate: (tempToken, code) =>
    request('/auth/2fa/validate', { method: 'POST', body: JSON.stringify({ tempToken, code }) })
};

/** Onboarding — حفظ الأهداف والملف البدني (وزن، طول، هدف) */
export const onboardingApi = {
  save: (body) => request('/onboarding', { method: 'POST', data: body })
};

/** Subscriptions — اشتراك العميل مع المدرب؛ canChatWithCoach لتفعيل زر الشات */
export const subscriptionsApi = {
  getMe: () => request('/subscriptions/me'),
  create: (body) => request('/subscriptions', { method: 'POST', data: body }),
  completePayment: (subscriptionId) =>
    request(`/subscriptions/${subscriptionId}`, { method: 'PATCH', data: { paymentStatus: 'completed' } })
};

/** Stripe — إنشاء جلسة الدفع ثم التوجيه لصفحة Stripe Checkout */
export const paymentApi = {
  createCheckoutSession: (body) => request('/payment/create-checkout-session', { method: 'POST', data: body })
};

/** Gym profiles — list (public), get my profile / update (gym_owner only) */
export const gymProfilesApi = {
  list: () => request('/gym-profiles'),
  getMyProfile: () => request('/gym-profiles/me'),
  updateMyProfile: (body) => request('/gym-profiles/me', { method: 'PATCH', data: body })
};

/** Chat — سجل المحادثة مع مدرب + إرسال رسالة (الشات الفعلي عبر Socket) */
export const chatApi = {
  getHistory: (otherUserId) => request(`/chat/history/${otherUserId}`),
  send: (body) => request('/chat/send', { method: 'POST', data: body })
};

/** Admin — User management + DB view (admin only) */
export const adminApi = {
  listUsers: (role) =>
    request(role ? `/admin/users?role=${encodeURIComponent(role)}` : '/admin/users'),
  updateUserRole: (userId, role) =>
    request(`/admin/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  getPlans: (status) =>
    request(status ? `/admin/plans?status=${encodeURIComponent(status)}` : '/admin/plans'),
  getDbStats: () => request('/admin/db-stats')
};

export default request;
