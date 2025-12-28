import { useQuery } from 'react-query'
import {
    Box,
    Typography,
    Paper,
    Grid,
    Card,
    CardContent,
    CircularProgress,
} from '@mui/material'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { reportsAPI } from '../api/endpoints'

export default function Reports() {
    const { data: overview, isLoading: overviewLoading } = useQuery('overview', reportsAPI.getOverview)
    const { data: listingStats } = useQuery('listingStats', () => reportsAPI.getListingStats({}))
    const { data: userStats } = useQuery('userStats', () => reportsAPI.getUserStats({}))

    if (overviewLoading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                <CircularProgress />
            </Box>
        )
    }

    return (
        <Box>
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" fontWeight={700} gutterBottom>
                    Reports & Analytics
                </Typography>
                <Typography color="textSecondary">
                    View platform insights and statistics
                </Typography>
            </Box>

            <Grid container spacing={3}>
                <Grid item xs={12}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" fontWeight={600} gutterBottom>
                            Platform Overview
                        </Typography>
                        <Grid container spacing={2} sx={{ mt: 1 }}>
                            <Grid item xs={12} sm={6} md={3}>
                                <Card variant="outlined">
                                    <CardContent>
                                        <Typography color="textSecondary" variant="body2">
                                            Total Users
                                        </Typography>
                                        <Typography variant="h4" fontWeight={700}>
                                            {overview?.data?.totalUsers || 0}
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Grid>
                            <Grid item xs={12} sm={6} md={3}>
                                <Card variant="outlined">
                                    <CardContent>
                                        <Typography color="textSecondary" variant="body2">
                                            Total Listings
                                        </Typography>
                                        <Typography variant="h4" fontWeight={700}>
                                            {overview?.data?.totalListings || 0}
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Grid>
                            <Grid item xs={12} sm={6} md={3}>
                                <Card variant="outlined">
                                    <CardContent>
                                        <Typography color="textSecondary" variant="body2">
                                            Pending Approvals
                                        </Typography>
                                        <Typography variant="h4" fontWeight={700}>
                                            {overview?.data?.pendingApprovals || 0}
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Grid>
                            <Grid item xs={12} sm={6} md={3}>
                                <Card variant="outlined">
                                    <CardContent>
                                        <Typography color="textSecondary" variant="body2">
                                            Pending KYC
                                        </Typography>
                                        <Typography variant="h4" fontWeight={700}>
                                            {overview?.data?.pendingKYC || 0}
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Grid>
                        </Grid>
                    </Paper>
                </Grid>

                <Grid item xs={12}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" fontWeight={600} gutterBottom>
                            Listing Statistics
                        </Typography>
                        <Typography variant="body2" color="textSecondary" paragraph>
                            Analytics and charts coming soon...
                        </Typography>
                    </Paper>
                </Grid>

                <Grid item xs={12}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" fontWeight={600} gutterBottom>
                            User Growth
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                            User growth analytics coming soon...
                        </Typography>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    )
}
