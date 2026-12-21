import apiClient from './client'

// Authentication
export const authAPI = {
    login: (email, password) => apiClient.post('/auth/login', { email, password }),
    getCurrentUser: () => apiClient.get('/auth/me'),
}

// Listings
export const listingsAPI = {
    getAll: (params) => apiClient.get('/admin/listings', { params }),
    update: (id, data) => apiClient.put(`/admin/listings/${id}`, data),
    approve: (id, data) => apiClient.put(`/admin/listings/${id}/approve`, data),
    reject: (id, data) => apiClient.put(`/admin/listings/${id}/reject`, data),
    delete: (id) => apiClient.delete(`/admin/listings/${id}`),
    getHistory: (id, params) => apiClient.get(`/admin/listings/${id}/history`, { params }),
    presignImage: (id, data) => apiClient.post(`/admin/listings/${id}/images/presign`, data),
    addImages: (id, urls) => apiClient.post(`/admin/listings/${id}/images`, { urls }),
    removeImage: (id, url) => apiClient.delete(`/admin/listings/${id}/images`, { data: { url } }),
    setPrimaryImage: (id, url) => apiClient.put(`/admin/listings/${id}/images/primary`, { url }),
}

// Users
export const usersAPI = {
    getAll: (params) => apiClient.get('/admin/users', { params }),
    getDetail: (id) => apiClient.get(`/admin/users/${id}`),
    updateStatus: (id, data) => apiClient.put(`/admin/users/${id}/status`, data),
    updateRole: (id, data) => apiClient.put(`/admin/users/${id}/role`, data),
    ban: (id, data) => apiClient.delete(`/admin/users/${id}/ban`, { data }),
    createAdmin: (data) => apiClient.post('/admin/users/create-admin', data),
    fetchCibil: (userId, data) => apiClient.post(`/admin/users/${userId}/cibil`, data),
    getCibil: (userId) => apiClient.get(`/admin/users/${userId}/cibil`),
    generateCibilPdf: (userId, data) => apiClient.post(`/admin/users/${userId}/cibil-pdf`, data),
}

// KYC
export const kycAPI = {
    getPending: (params) => apiClient.get('/admin/kyc/pending', { params }),
    getDetail: (userId) => apiClient.get(`/admin/kyc/${userId}`),
    approve: (userId, data) => apiClient.put(`/admin/kyc/${userId}/approve`, data),
    reject: (userId, data) => apiClient.put(`/admin/kyc/${userId}/reject`, data),
}

// Master Data
export const masterDataAPI = {
    // Categories
    createCategory: (data) => apiClient.post('/admin/categories', data),
    updateCategory: (id, data) => apiClient.put(`/admin/categories/${id}`, data),
    deleteCategory: (id) => apiClient.delete(`/admin/categories/${id}`),

    // Brands
    createBrand: (data) => apiClient.post('/admin/brands', data),
    updateBrand: (id, data) => apiClient.put(`/admin/brands/${id}`, data),
    deleteBrand: (id) => apiClient.delete(`/admin/brands/${id}`),

    // Models
    createModel: (data) => apiClient.post('/admin/models', data),
    updateModel: (id, data) => apiClient.put(`/admin/models/${id}`, data),
    deleteModel: (id) => apiClient.delete(`/admin/models/${id}`),

    // Cities
    createCity: (data) => apiClient.post('/admin/cities', data),
    updateCity: (id, data) => apiClient.put(`/admin/cities/${id}`, data),

    // Config
    updateConfig: (data) => apiClient.put('/admin/config', data),
}

// Reports
export const reportsAPI = {
    getOverview: () => apiClient.get('/admin/reports/overview'),
    getListingStats: (params) => apiClient.get('/admin/reports/listings', { params }),
    getUserStats: (params) => apiClient.get('/admin/reports/users', { params }),
    getActivityLogs: (params) => apiClient.get('/admin/activity-logs', { params }),
}

// Leads
export const leadsAPI = {
    getAll: (params) => apiClient.get('/admin/leads', { params }),
    getDetail: (id) => apiClient.get(`/admin/leads/${id}`),
    updateStatus: (id, data) => apiClient.put(`/admin/leads/${id}/status`, data),
    updateRemark: (id, remark) => apiClient.put(`/admin/leads/${id}/remark`, { remark }),
    updateResponseStatus: (id, responseStatus) => apiClient.put(`/admin/leads/${id}/response-status`, { responseStatus }),
}

// Notifications
export const notificationsAPI = {
    getAll: (params) => apiClient.get('/admin/notifications', { params }),
    getUnreadCount: () => apiClient.get('/admin/notifications/unread-count'),
    markAsRead: (id) => apiClient.put(`/admin/notifications/${id}/read`),
    markAllAsRead: () => apiClient.put('/admin/notifications/read-all'),
}

// Public APIs (read-only, used for fetching master data lists)
export const publicAPI = {
    getCategories: () => apiClient.get('/app/categories'),
    getBrands: (category) => apiClient.get('/app/brands', { params: { category: category || undefined } }),
    getModels: (brand) => brand ? apiClient.get('/app/models', { params: { brand } }) : apiClient.get('/app/models-all'),
    getCities: () => apiClient.get('/app/cities'),
    getAppConfig: () => apiClient.get('/app/config'),
}

// Manual CIBIL checks
export const cibilAPI = {
    run: (data) => apiClient.post('/admin/cibil/check', data),
    getPdf: (id, data) => apiClient.post(`/admin/cibil/checks/${id}/pdf`, data),
    list: (params) => apiClient.get('/admin/cibil/checks', { params }),
    get: (id) => apiClient.get(`/admin/cibil/checks/${id}`),
}
