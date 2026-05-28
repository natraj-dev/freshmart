import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
}

// Products
export const productsAPI = {
  list: (params) => api.get('/products', { params }),
  get: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  categories: () => api.get('/products/categories'),
  createCategory: (data) => api.post('/products/categories', data),
}

// Cart
export const cartAPI = {
  get: () => api.get('/cart'),
  add: (data) => api.post('/cart/add', data),
  update: (itemId, data) => api.put(`/cart/item/${itemId}`, data),
  remove: (itemId) => api.delete(`/cart/item/${itemId}`),
  clear: () => api.delete('/cart/clear'),
}

// Orders
export const ordersAPI = {
  place: () => api.post('/orders/place'),
  myOrders: () => api.get('/orders/my'),
  all: () => api.get('/orders/all'),
  get: (id) => api.get(`/orders/${id}`),
  updateStatus: (id, data) => api.put(`/orders/${id}/status`, data),
}

// Payments
export const paymentsAPI = {
  process: (data) => api.post('/payments/process', data),
  getByOrder: (orderId) => api.get(`/payments/order/${orderId}`),
}

// Deliveries
export const deliveriesAPI = {
  create: (data) => api.post('/deliveries', data),
  getByOrder: (orderId) => api.get(`/deliveries/order/${orderId}`),
  updateStatus: (id, data) => api.put(`/deliveries/${id}/status`, data),
}

// Reviews
export const reviewsAPI = {
  submit: (data) => api.post('/reviews', data),
  getByProduct: (productId) => api.get(`/reviews/product/${productId}`),
}

// Notifications
export const notificationsAPI = {
  get: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
}

// Chat
export const chatAPI = {
  send: (message) => api.post('/chat', { message }),
}

// Admin
export const adminAPI = {
  dashboard: () => api.get('/admin/dashboard'),
  users: () => api.get('/admin/users'),
  inventory: () => api.get('/inventory'),
  lowStock: () => api.get('/inventory/low-stock'),
}
