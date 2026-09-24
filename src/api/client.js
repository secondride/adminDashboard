import axios from 'axios'

// Controlled by admin-dashboard/.env.local → VITE_API_BASE_URL
const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL || 'https://backend.secondride.in/api/v1'

const apiClient = axios.create({
    baseURL: apiBaseUrl,
    headers: {
        'Content-Type': 'application/json',
    },
})

if (import.meta.env.DEV) {
    console.info('[admin-api] baseURL =', apiBaseUrl)
}

// Request interceptor
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('adminToken')
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
        return config
    },
    (error) => Promise.reject(error)
)

// Response interceptor
apiClient.interceptors.response.use(
    (response) => response.data,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('adminToken')
            window.location.href = '/login'
        }
        return Promise.reject(error.response?.data || error.message)
    }
)

export default apiClient
