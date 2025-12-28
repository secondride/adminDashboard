import apiClient from './client'

// Authentication
export const authAPI = {
    login: (email, password) => apiClient.post('/auth/login', { email, password }),
    getCurrentUser: () => apiClient.get('/auth/me'),
}

// Listings
export const listingsAPI = {
    getAll: (params) => apiClient.get('/admin/listings', { params }),
    approve: (id) => apiClient.put(`/admin/listings/${id}/approve`),
    reject: (id, data) => apiClient.put(`/admin/listings/${id}/reject`, data),
}

// Users
export const usersAPI = {
    getAll: (params) => apiClient.get('/admin/users', { params }),
    getDetail: (id) => apiClient.get(`/admin/users/${id}`),
    updateStatus: (id, data) => apiClient.put(`/admin/users/${id}/status`, data),
    updateRole: (id, data) => apiClient.put(`/admin/users/${id}/role`, data),
    banUser: (id, data) => apiClient.delete(`/admin/users/${id}/ban`, { data }),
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

// Public APIs
export const publicAPI = {
    getCategories: () => apiClient.get('/browse/categories'),
    getBrands: (category) => apiClient.get(`/browse/brands`, { params: { category } }),
    getModels: (brand) => apiClient.get(`/browse/models`, { params: { brand } }),
    getCities: () => apiClient.get('/browse/cities'),
    getAppConfig: () => apiClient.get('/browse/app-config'),
}
