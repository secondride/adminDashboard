import { useQuery } from 'react-query'
import {
    Grid,
    Card,
    CardContent,
    Typography,
    Box,
    Paper,
    CircularProgress,
} from '@mui/material'
import {
    TrendingUp,
    People,
    ListAlt,
    VerifiedUser,
} from '@mui/icons-material'
import { reportsAPI } from '../api/endpoints'
import { formatCurrency } from '../utils/helpers'

function StatCard({ title, value, icon, color, subtitle }) {
    return (
        <Card>
            <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                        <Typography color="textSecondary" gutterBottom variant="body2">
                            {title}
                        </Typography>
                        <Typography variant="h4" fontWeight={700}>
                            {value}
                        </Typography>
                        {subtitle && (
                            <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                                {subtitle}
                            </Typography>
                        )}
                    </Box>
                    <Box
                        sx={{
                            width: 56,
                            height: 56,
                            borderRadius: 2,
                            bgcolor: color + '15',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        {icon}
                    </Box>
                </Box>
            </CardContent>
        </Card>
    )
}

export default function Dashboard() {
    const { data, isLoading } = useQuery('overview', reportsAPI.getOverview)

    if (isLoading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                <CircularProgress />
            </Box>
        )
    }

    const overview = data?.data || {}

    return (
        <Box>
            <Typography variant="h4" fontWeight={700} gutterBottom>
                Dashboard
            </Typography>
            <Typography color="textSecondary" paragraph>
                Welcome to your admin dashboard
            </Typography>

            <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Total Users"
                        value={overview.totalUsers || 0}
                        icon={<People sx={{ fontSize: 32, color: '#1976d2' }} />}
                        color="#1976d2"
                        subtitle={`${overview.activeUsers || 0} active`}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Total Listings"
                        value={overview.totalListings || 0}
                        icon={<ListAlt sx={{ fontSize: 32, color: '#2e7d32' }} />}
                        color="#2e7d32"
                        subtitle={`${overview.activeListings || 0} active`}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Pending Approvals"
                        value={overview.pendingApprovals || 0}
                        icon={<TrendingUp sx={{ fontSize: 32, color: '#ed6c02' }} />}
                        color="#ed6c02"
                        subtitle="Listings waiting"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Pending KYC"
                        value={overview.pendingKYC || 0}
                        icon={<VerifiedUser sx={{ fontSize: 32, color: '#9c27b0' }} />}
                        color="#9c27b0"
                        subtitle="Verifications needed"
                    />
                </Grid>

                <Grid item xs={12}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" fontWeight={600} gutterBottom>
                            Recent Activity
                        </Typography>
                        <Typography color="textSecondary">
                            Activity feed coming soon...
                        </Typography>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    )
}
