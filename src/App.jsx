import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useQuery } from 'react-query'
import { Snackbar, Alert } from '@mui/material'
import { useAuthStore, useUIStore } from './store'
import { authAPI } from './api/endpoints'

// Layouts
import MainLayout from './layouts/MainLayout'

// Pages
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Listings from './pages/Listings'
import Users from './pages/Users'
import KYC from './pages/KYC'
import MasterData from './pages/MasterData'
import Reports from './pages/Reports'
import Leads from './pages/Leads'
import Cibil from './pages/Cibil'

function ProtectedRoute({ children }) {
    const { isAuthenticated } = useAuthStore()
    return isAuthenticated ? children : <Navigate to="/login" replace />
}

function App() {
    const { setUser, isAuthenticated } = useAuthStore()
    const { snackbar, hideSnackbar } = useUIStore()

    // Auto-login if token exists
    const { } = useQuery('currentUser', authAPI.getCurrentUser, {
        enabled: !!localStorage.getItem('adminToken') && !isAuthenticated,
        onSuccess: (data) => {
            setUser(data.data.user)
        },
        onError: () => {
            localStorage.removeItem('adminToken')
        },
        retry: false,
    })

    return (
        <>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route
                    path="/"
                    element={
                        <ProtectedRoute>
                            <MainLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route index element={<Dashboard />} />
                    <Route path="listings" element={<Listings />} />
                    <Route path="leads" element={<Leads />} />
                    <Route path="cibil" element={<Cibil />} />
                    <Route path="users" element={<Users />} />
                    <Route path="kyc" element={<KYC />} />
                    <Route path="master-data" element={<MasterData />} />
                    <Route path="reports" element={<Reports />} />
                </Route>
            </Routes>

            <Snackbar
                open={snackbar.open}
                autoHideDuration={6000}
                onClose={hideSnackbar}
                anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
                <Alert onClose={hideSnackbar} severity={snackbar.severity} variant="filled">
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </>
    )
}

export default App
