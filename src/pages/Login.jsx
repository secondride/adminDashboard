import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Box,
    Container,
    Paper,
    TextField,
    Button,
    Typography,
    Alert,
    CircularProgress,
} from '@mui/material'
import { LockOutlined } from '@mui/icons-material'
import apiClient from '../api/client'
import { useAuthStore, useUIStore } from '../store'

export default function Login() {
    const navigate = useNavigate()
    const { setUser } = useAuthStore()
    const { showSnackbar } = useUIStore()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            // Login with backend email/password
            const response = await apiClient.post('/admin/auth/login', {
                email,
                password
            })

            if (response.success) {
                const { user, token } = response.data

                // Store token
                localStorage.setItem('adminToken', token)

                // Set user in store
                setUser(user)

                showSnackbar('Login successful!', 'success')
                navigate('/')
            } else {
                setError(response.message || 'Login failed')
            }
        } catch (err) {
            console.error('Login error:', err)
            setError(err.message || 'Invalid email or password')
            localStorage.removeItem('adminToken')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            }}
        >
            <Container maxWidth="sm">
                <Paper elevation={24} sx={{ p: 4, borderRadius: 3 }}>
                    <Box sx={{ mb: 3, textAlign: 'center' }}>
                        <Box
                            sx={{
                                width: 60,
                                height: 60,
                                borderRadius: '50%',
                                bgcolor: 'primary.main',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                mb: 2,
                            }}
                        >
                            <LockOutlined sx={{ fontSize: 32, color: 'white' }} />
                        </Box>
                        <Typography variant="h4" fontWeight={700} gutterBottom>
                            Admin Login
                        </Typography>
                        <Typography color="text.secondary">
                            Sign in to access the admin dashboard
                        </Typography>
                    </Box>

                    {error && (
                        <Alert severity="error" sx={{ mb: 3 }}>
                            {error}
                        </Alert>
                    )}

                    <form onSubmit={handleSubmit}>
                        <TextField
                            fullWidth
                            label="Email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            margin="normal"
                            required
                            placeholder="admin@example.com"
                        />
                        <TextField
                            fullWidth
                            label="Password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            margin="normal"
                            required
                            placeholder="Enter your password"
                        />
                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            size="large"
                            disabled={loading}
                            sx={{ mt: 3, py: 1.5 }}
                        >
                            {loading ? <CircularProgress size={24} color="inherit" /> : 'Sign In'}
                        </Button>
                    </form>
                </Paper>
            </Container>
        </Box>
    )
}
