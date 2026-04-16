import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { useNavigate } from 'react-router-dom'
import {
    Grid,
    Card,
    CardContent,
    Typography,
    Box,
    Paper,
    CircularProgress,
    Button,
    List,
    ListItem,
    ListItemAvatar,
    ListItemText,
    Avatar,
    Chip,
    Divider,
    Badge,
    IconButton,
    Popover,
    Tooltip,
} from '@mui/material'
import {
    TrendingUp,
    People,
    ListAlt,
    VerifiedUser,
    PhoneCallback,
    ArrowForward,
    DirectionsCar,
    PersonAdd,
    Notifications,
    NotificationsActive,
    DoneAll,
    FiberManualRecord,
} from '@mui/icons-material'
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from 'recharts'
import { reportsAPI, leadsAPI, notificationsAPI } from '../api/endpoints'
import { formatDate } from '../utils/helpers'

// Brand colors
const COLORS = ['#FF6B35', '#1E3A5F', '#22C55E', '#F59E0B', '#3B82F6']

function StatCard({ title, value, icon, color, subtitle, trend }) {
    return (
        <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                        <Typography color="textSecondary" variant="body2" fontWeight={500}>
                            {title}
                        </Typography>
                        <Typography variant="h3" fontWeight={700} sx={{ my: 1 }}>
                            {value}
                        </Typography>
                        {subtitle && (
                            <Typography variant="body2" color="textSecondary">
                                {subtitle}
                            </Typography>
                        )}
                        {trend && (
                            <Chip
                                label={trend}
                                size="small"
                                color="success"
                                variant="outlined"
                                sx={{ mt: 1 }}
                            />
                        )}
                    </Box>
                    <Box
                        sx={{
                            width: 56,
                            height: 56,
                            borderRadius: 3,
                            background: `linear-gradient(135deg, ${color}20 0%, ${color}30 100%)`,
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
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const [notifAnchor, setNotifAnchor] = useState(null)

    const { data: overviewData, isLoading: overviewLoading } = useQuery('overview', reportsAPI.getOverview)
    const { data: listingStatsData } = useQuery('listingStats', () => reportsAPI.getListingStats())
    const { data: leadsData } = useQuery(['leads', 1, 5], () => leadsAPI.getAll({ limit: 5 }))
    const { data: unreadData } = useQuery('unreadCount', notificationsAPI.getUnreadCount, {
        refetchInterval: 30000, // Poll every 30 seconds
    })
    const { data: notifData } = useQuery(
        'adminNotifications',
        () => notificationsAPI.getAll({ limit: 10 }),
        { enabled: Boolean(notifAnchor) } // Only fetch when popover is open
    )

    const markReadMutation = useMutation(
        (id) => notificationsAPI.markAsRead(id),
        {
            onSuccess: () => {
                queryClient.invalidateQueries('unreadCount')
                queryClient.invalidateQueries('adminNotifications')
            }
        }
    )
    const markAllReadMutation = useMutation(
        () => notificationsAPI.markAllAsRead(),
        {
            onSuccess: () => {
                queryClient.invalidateQueries('unreadCount')
                queryClient.invalidateQueries('adminNotifications')
            }
        }
    )

    const unreadCount = unreadData?.data?.unreadCount || 0
    const notifications = notifData?.data?.notifications || []

    if (overviewLoading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
                <CircularProgress sx={{ color: '#FF6B35' }} />
            </Box>
        )
    }

    const overview = overviewData?.data || {}
    const recentLeads = leadsData?.data?.leads || []
    const listingStats = listingStatsData?.data || {}

    // Dynamic chart data from API
    const listingTrendData = [
        { name: 'Approved', listings: overview.listings?.approved || 0, leads: overview.leads?.thisMonth || 0 },
        { name: 'Pending', listings: overview.listings?.pending || 0, leads: 0 },
        { name: 'Rejected', listings: overview.listings?.rejected || 0, leads: 0 },
        { name: 'Draft', listings: overview.listings?.draft || 0, leads: 0 },
    ]

    // Category data from listing stats API
    const categoryData = listingStats.byCategory
        ? Object.entries(listingStats.byCategory).map(([name, value]) => ({
            name: name.charAt(0).toUpperCase() + name.slice(1),
            value,
        }))
        : []

    return (
        <Box>
            {/* Header */}
            <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                    <Typography variant="h4" fontWeight={700} sx={{ color: '#1E3A5F' }}>
                        Dashboard
                    </Typography>
                    <Typography color="textSecondary" sx={{ mt: 0.5 }}>
                        Welcome back! Here's what's happening today.
                    </Typography>
                </Box>
                <Tooltip title="Notifications">
                    <IconButton
                        onClick={(e) => setNotifAnchor(e.currentTarget)}
                        sx={{ mt: 0.5 }}
                    >
                        <Badge badgeContent={unreadCount} color="error" max={99}>
                            {unreadCount > 0 ? (
                                <NotificationsActive sx={{ color: '#FF6B35', fontSize: 28 }} />
                            ) : (
                                <Notifications sx={{ fontSize: 28, color: '#1E3A5F' }} />
                            )}
                        </Badge>
                    </IconButton>
                </Tooltip>
                <Popover
                    open={Boolean(notifAnchor)}
                    anchorEl={notifAnchor}
                    onClose={() => setNotifAnchor(null)}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                    PaperProps={{ sx: { width: 380, maxHeight: 460 } }}
                >
                    <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee' }}>
                        <Typography fontWeight={600}>Notifications</Typography>
                        {unreadCount > 0 && (
                            <Button
                                size="small"
                                startIcon={<DoneAll />}
                                onClick={() => markAllReadMutation.mutate()}
                                disabled={markAllReadMutation.isLoading}
                            >
                                Mark all read
                            </Button>
                        )}
                    </Box>
                    {notifications.length === 0 ? (
                        <Box sx={{ p: 4, textAlign: 'center' }}>
                            <Typography color="textSecondary">No notifications</Typography>
                        </Box>
                    ) : (
                        <List dense sx={{ p: 0 }}>
                            {notifications.map((notif) => (
                                <ListItem
                                    key={notif._id}
                                    sx={{
                                        cursor: 'pointer',
                                        bgcolor: notif.isRead ? 'transparent' : 'action.hover',
                                        '&:hover': { bgcolor: 'action.selected' },
                                    }}
                                    onClick={() => {
                                        if (!notif.isRead) markReadMutation.mutate(notif._id)
                                        if (notif.metadata?.actionUrl) {
                                            navigate(notif.metadata.actionUrl)
                                            setNotifAnchor(null)
                                        }
                                    }}
                                    secondaryAction={
                                        !notif.isRead ? (
                                            <FiberManualRecord sx={{ fontSize: 10, color: '#FF6B35' }} />
                                        ) : null
                                    }
                                >
                                    <ListItemAvatar>
                                        <Avatar sx={{ bgcolor: notif.type === 'buyer_lead' ? '#22C55E' : '#3B82F6', width: 36, height: 36 }}>
                                            <PhoneCallback sx={{ fontSize: 18 }} />
                                        </Avatar>
                                    </ListItemAvatar>
                                    <ListItemText
                                        primary={notif.title}
                                        secondary={notif.message}
                                        primaryTypographyProps={{ variant: 'body2', fontWeight: notif.isRead ? 400 : 600 }}
                                        secondaryTypographyProps={{ variant: 'caption', noWrap: true }}
                                    />
                                </ListItem>
                            ))}
                        </List>
                    )}
                </Popover>
            </Box>

            {/* Stats Cards */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                        title="Total Users"
                        value={overview.users?.total || 0}
                        icon={<People sx={{ fontSize: 28, color: '#3B82F6' }} />}
                        color="#3B82F6"
                        subtitle={`${overview.users?.activeToday || 0} active today`}
                    />
                </Grid>
                <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                        title="Total Listings"
                        value={overview.listings?.total || 0}
                        icon={<ListAlt sx={{ fontSize: 28, color: '#22C55E' }} />}
                        color="#22C55E"
                        subtitle={`${overview.listings?.approved || 0} approved`}
                    />
                </Grid>
                <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                        title="Pending Approvals"
                        value={overview.listings?.pending || 0}
                        icon={<TrendingUp sx={{ fontSize: 28, color: '#FF6B35' }} />}
                        color="#FF6B35"
                        subtitle="Awaiting review"
                    />
                </Grid>
                <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                        title="Pending KYC"
                        value={overview.users?.kycPending || 0}
                        icon={<VerifiedUser sx={{ fontSize: 28, color: '#F59E0B' }} />}
                        color="#F59E0B"
                        subtitle="Verifications needed"
                    />
                </Grid>
            </Grid>

            {/* Charts Row */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                {/* Line Chart */}
                <Grid item xs={12} lg={8}>
                    <Paper sx={{ p: 3, height: '100%' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                            <Typography variant="h6" fontWeight={600}>
                                Weekly Activity
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 2 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <Box sx={{ width: 12, height: 12, borderRadius: 1, bgcolor: '#FF6B35' }} />
                                    <Typography variant="caption">Listings</Typography>
                                </Box>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <Box sx={{ width: 12, height: 12, borderRadius: 1, bgcolor: '#1E3A5F' }} />
                                    <Typography variant="caption">Leads</Typography>
                                </Box>
                            </Box>
                        </Box>
                        <ResponsiveContainer width="100%" height={280}>
                            <LineChart data={listingTrendData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#64748B" />
                                <YAxis tick={{ fontSize: 12 }} stroke="#64748B" />
                                <RechartsTooltip
                                    contentStyle={{
                                        backgroundColor: '#fff',
                                        border: '1px solid #E2E8F0',
                                        borderRadius: 8,
                                    }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="listings"
                                    stroke="#FF6B35"
                                    strokeWidth={3}
                                    dot={{ fill: '#FF6B35', strokeWidth: 2, r: 4 }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="leads"
                                    stroke="#1E3A5F"
                                    strokeWidth={3}
                                    dot={{ fill: '#1E3A5F', strokeWidth: 2, r: 4 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>

                {/* Pie Chart */}
                <Grid item xs={12} lg={4}>
                    <Paper sx={{ p: 3, height: '100%' }}>
                        <Typography variant="h6" fontWeight={600} gutterBottom>
                            Listings by Category
                        </Typography>
                        <ResponsiveContainer width="100%" height={280}>
                            <PieChart>
                                <Pie
                                    data={categoryData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={3}
                                    dataKey="value"
                                >
                                    {categoryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <RechartsTooltip />
                            </PieChart>
                        </ResponsiveContainer>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1, mt: 1 }}>
                            {categoryData.map((item, index) => (
                                <Box key={item.name} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <Box sx={{ width: 10, height: 10, borderRadius: 1, bgcolor: COLORS[index] }} />
                                    <Typography variant="caption">{item.name}</Typography>
                                </Box>
                            ))}
                        </Box>
                    </Paper>
                </Grid>
            </Grid>

            {/* Bottom Row */}
            <Grid container spacing={3}>
                {/* Recent Leads */}
                <Grid item xs={12} lg={7}>
                    <Paper sx={{ p: 0, overflow: 'hidden' }}>
                        <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="h6" fontWeight={600}>
                                Recent Leads
                            </Typography>
                            <Button
                                size="small"
                                endIcon={<ArrowForward />}
                                onClick={() => navigate('/leads')}
                            >
                                View All
                            </Button>
                        </Box>
                        <Divider />
                        {recentLeads.length > 0 ? (
                            <List sx={{ p: 0 }}>
                                {recentLeads.map((lead, index) => (
                                    <ListItem
                                        key={lead._id}
                                        sx={{
                                            py: 1.5,
                                            px: 2.5,
                                            borderBottom: index < recentLeads.length - 1 ? '1px solid #F1F5F9' : 'none',
                                        }}
                                    >
                                        <ListItemAvatar>
                                            <Avatar sx={{ bgcolor: '#FF6B3520', color: '#FF6B35' }}>
                                                <PhoneCallback fontSize="small" />
                                            </Avatar>
                                        </ListItemAvatar>
                                        <ListItemText
                                            primary={
                                                <Typography fontWeight={500}>
                                                    {lead.buyerId?.profile?.name || lead.buyerId?.phone || 'Buyer'}
                                                </Typography>
                                            }
                                            secondary={
                                                <Typography variant="body2" color="textSecondary">
                                                    {lead.listingId?.vehicle?.brand} {lead.listingId?.vehicle?.model} •{' '}
                                                    {formatDate(lead.createdAt)}
                                                </Typography>
                                            }
                                        />
                                        <Chip
                                            label={lead.status}
                                            size="small"
                                            color={lead.status === 'new' ? 'warning' : lead.status === 'contacted' ? 'success' : 'default'}
                                        />
                                    </ListItem>
                                ))}
                            </List>
                        ) : (
                            <Box sx={{ p: 4, textAlign: 'center' }}>
                                <Typography color="textSecondary">No recent leads</Typography>
                            </Box>
                        )}
                    </Paper>
                </Grid>

                {/* Quick Actions */}
                <Grid item xs={12} lg={5}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" fontWeight={600} gutterBottom>
                            Quick Actions
                        </Typography>
                        <Grid container spacing={2} sx={{ mt: 1 }}>
                            <Grid item xs={6}>
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    sx={{ py: 2, flexDirection: 'column', gap: 1 }}
                                    onClick={() => navigate('/listings')}
                                >
                                    <DirectionsCar />
                                    <Typography variant="body2">Review Listings</Typography>
                                </Button>
                            </Grid>
                            <Grid item xs={6}>
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    sx={{ py: 2, flexDirection: 'column', gap: 1 }}
                                    onClick={() => navigate('/leads')}
                                >
                                    <PhoneCallback />
                                    <Typography variant="body2">Manage Leads</Typography>
                                </Button>
                            </Grid>
                            <Grid item xs={6}>
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    sx={{ py: 2, flexDirection: 'column', gap: 1 }}
                                    onClick={() => navigate('/kyc')}
                                >
                                    <VerifiedUser />
                                    <Typography variant="body2">Verify KYC</Typography>
                                </Button>
                            </Grid>
                            <Grid item xs={6}>
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    sx={{ py: 2, flexDirection: 'column', gap: 1 }}
                                    onClick={() => navigate('/users')}
                                >
                                    <PersonAdd />
                                    <Typography variant="body2">Manage Users</Typography>
                                </Button>
                            </Grid>
                        </Grid>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    )
}
