import axios from 'axios'

const apiClient = axios.create({
    baseURL: 'https://backend.secondride.in/api/v1',
    headers: {
        'Content-Type': 'application/json',
    },
})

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
