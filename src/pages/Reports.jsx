import { useState } from 'react'
import { useQuery } from 'react-query'
import {
    Box,
    Typography,
    Paper,
    Grid,
    Card,
    CardContent,
    CircularProgress,
    Button,
    Tabs,
    Tab,
    Table,
    TableHead,
    TableBody,
    TableRow,
    TableCell,
    TableContainer,
    Chip,
    TextField,
    Divider,
} from '@mui/material'
import { Download, TrendingUp, People, ListAlt, VerifiedUser } from '@mui/icons-material'
import {
    BarChart,
    Bar,
    LineChart,
    Line,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts'
import { reportsAPI, listingsAPI, usersAPI, kycAPI, leadsAPI } from '../api/endpoints'
import { formatDate, formatCurrency, capitalize } from '../utils/helpers'
import { useUIStore } from '../store'

const COLORS = ['#FF6B35', '#1E3A5F', '#22C55E', '#F59E0B', '#3B82F6', '#8B5CF6']

// Excel export utility
const exportToExcel = (data, filename, columns) => {
    if (!data || data.length === 0) {
        alert('No data to export')
        return
    }

    // Create CSV content
    const headers = columns.map(col => col.label).join(',')
    const rows = data.map(row =>
        columns.map(col => {
            let value = col.accessor(row)
            // Escape commas and quotes
            if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
                value = `"${value.replace(/"/g, '""')}"`
            }
            return value ?? ''
        }).join(',')
    )

    const csvContent = [headers, ...rows].join('\n')

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
}

function TabPanel({ children, value, index }) {
    return value === index ? <Box sx={{ py: 3 }}>{children}</Box> : null
}

function StatCard({ title, value, icon, color }) {
    return (
        <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                        <Typography color="textSecondary" variant="body2">
                            {title}
                        </Typography>
                        <Typography variant="h4" fontWeight={700} sx={{ mt: 1 }}>
                            {value}
                        </Typography>
                    </Box>
                    <Box
                        sx={{
                            width: 48,
                            height: 48,
                            borderRadius: 2,
                            bgcolor: `${color}20`,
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

export default function Reports() {
    const { showSnackbar } = useUIStore()
    const [tab, setTab] = useState(0)
    const [dateRange, setDateRange] = useState({ start: '', end: '' })

    const { data: overview, isLoading: overviewLoading } = useQuery('overview', reportsAPI.getOverview)
    const { data: listingsData } = useQuery(['allListings'], () => listingsAPI.getAll({ limit: 1000 }))
    const { data: usersData } = useQuery(['allUsers'], () => usersAPI.getAll({ limit: 1000 }))
    const { data: kycData } = useQuery(['allKyc'], () => kycAPI.getPending())
    const { data: leadsData } = useQuery(['allLeads'], () => leadsAPI.getAll({ limit: 1000 }), {
        retry: false,
        onError: () => { } // Silently fail if leads route not deployed
    })

    if (overviewLoading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                <CircularProgress sx={{ color: '#FF6B35' }} />
            </Box>
        )
    }

    const stats = overview?.data || {}
    const listings = listingsData?.listings || listingsData?.data?.listings || []
    const users = usersData?.users || usersData?.data?.users || []
    const kyc = kycData?.kycRequests || kycData?.data?.kycRequests || []
    const leads = leadsData?.leads || leadsData?.data?.leads || []

    // Chart data
    const listingsByStatus = [
        { name: 'Approved', value: listings.filter(l => l.status === 'approved').length, color: '#22C55E' },
        { name: 'Pending', value: listings.filter(l => l.status === 'pending_approval').length, color: '#F59E0B' },
        { name: 'Rejected', value: listings.filter(l => l.status === 'rejected').length, color: '#EF4444' },
        { name: 'Draft', value: listings.filter(l => l.status === 'draft').length, color: '#6B7280' },
    ].filter(item => item.value > 0)

    const usersByRole = [
        { name: 'Buyers', value: users.filter(u => u.role === 'buyer').length },
        { name: 'Sellers', value: users.filter(u => u.role === 'seller').length },
        { name: 'Admins', value: users.filter(u => u.role === 'admin' || u.role === 'superadmin').length },
    ]

    // Export handlers
    const handleExportListings = () => {
        const columns = [
            { label: 'ID', accessor: (row) => row._id },
            { label: 'Brand', accessor: (row) => row.vehicle?.brand || '' },
            { label: 'Model', accessor: (row) => row.vehicle?.model || '' },
            { label: 'Year', accessor: (row) => row.vehicle?.year || '' },
            { label: 'Price', accessor: (row) => row.pricing?.askingPrice || '' },
            { label: 'Status', accessor: (row) => row.status || '' },
            { label: 'Seller Phone', accessor: (row) => row.sellerId?.phone || '' },
            { label: 'Created', accessor: (row) => row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '' },
        ]
        exportToExcel(listings, 'listings_export', columns)
        showSnackbar('Listings exported successfully', 'success')
    }

    const handleExportUsers = () => {
        const columns = [
            { label: 'ID', accessor: (row) => row._id },
            { label: 'Name', accessor: (row) => row.profile?.name || '' },
            { label: 'Email', accessor: (row) => row.email || '' },
            { label: 'Phone', accessor: (row) => row.phone || '' },
            { label: 'Role', accessor: (row) => row.role || '' },
            { label: 'Status', accessor: (row) => row.adminMetadata?.status || 'active' },
            { label: 'Joined', accessor: (row) => row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '' },
        ]
        exportToExcel(users, 'users_export', columns)
        showSnackbar('Users exported successfully', 'success')
    }

    const handleExportKYC = () => {
        const columns = [
            { label: 'User ID', accessor: (row) => row.userId || row._id },
            { label: 'Name', accessor: (row) => row.profile?.name || row.name || '' },
            { label: 'Document Type', accessor: (row) => row.documentType || row.kycDocuments?.documentType || '' },
            { label: 'Status', accessor: (row) => row.status || row.verificationStatus || '' },
            { label: 'Submitted', accessor: (row) => row.submittedAt ? new Date(row.submittedAt).toLocaleDateString() : '' },
        ]
        exportToExcel(kyc, 'kyc_export', columns)
        showSnackbar('KYC data exported successfully', 'success')
    }

    const handleExportLeads = () => {
        if (!leads.length) {
            showSnackbar('No leads data available. Make sure backend is deployed with leads routes.', 'warning')
            return
        }
        const columns = [
            { label: 'ID', accessor: (row) => row._id },
            { label: 'Buyer Name', accessor: (row) => row.buyerId?.profile?.name || '' },
            { label: 'Buyer Phone', accessor: (row) => row.buyerId?.phone || '' },
            { label: 'Vehicle', accessor: (row) => `${row.listingId?.vehicle?.brand || ''} ${row.listingId?.vehicle?.model || ''}`.trim() },
            { label: 'Price', accessor: (row) => row.listingId?.pricing?.askingPrice || '' },
            { label: 'Seller Name', accessor: (row) => row.sellerId?.profile?.name || '' },
            { label: 'Status', accessor: (row) => row.status || '' },
            { label: 'Created', accessor: (row) => row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '' },
        ]
        exportToExcel(leads, 'leads_export', columns)
        showSnackbar('Leads exported successfully', 'success')
    }

    return (
        <Box>
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                    <Typography variant="h4" fontWeight={700} gutterBottom>
                        Reports & Analytics
                    </Typography>
                    <Typography color="textSecondary">
                        View platform insights and export data
                    </Typography>
                </Box>
            </Box>

            {/* Overview Stats */}
            <Grid container spacing={2} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Total Users"
                        value={stats.totalUsers || 0}
                        icon={<People sx={{ color: '#3B82F6' }} />}
                        color="#3B82F6"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Total Listings"
                        value={stats.totalListings || 0}
                        icon={<ListAlt sx={{ color: '#22C55E' }} />}
                        color="#22C55E"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Pending Approvals"
                        value={stats.pendingApprovals || 0}
                        icon={<TrendingUp sx={{ color: '#FF6B35' }} />}
                        color="#FF6B35"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Pending KYC"
                        value={stats.pendingKYC || 0}
                        icon={<VerifiedUser sx={{ color: '#F59E0B' }} />}
                        color="#F59E0B"
                    />
                </Grid>
            </Grid>

            {/* Tabs */}
            <Paper sx={{ mb: 3 }}>
                <Tabs value={tab} onChange={(e, v) => setTab(v)}>
                    <Tab label="Overview" />
                    <Tab label="Listings" />
                    <Tab label="Users" />
                    <Tab label="Leads" />
                    <Tab label="KYC" />
                </Tabs>
            </Paper>

            {/* Overview Tab */}
            <TabPanel value={tab} index={0}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3 }}>
                            <Typography variant="h6" fontWeight={600} gutterBottom>
                                Listings by Status
                            </Typography>
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={listingsByStatus}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={100}
                                        paddingAngle={3}
                                        dataKey="value"
                                        label={({ name, value }) => `${name}: ${value}`}
                                    >
                                        {listingsByStatus.map((entry, index) => (
                                            <Cell key={index} fill={entry.color || COLORS[index]} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </Paper>
                    </Grid>
                    <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3 }}>
                            <Typography variant="h6" fontWeight={600} gutterBottom>
                                Users by Role
                            </Typography>
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={usersByRole}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <RechartsTooltip />
                                    <Bar dataKey="value" fill="#FF6B35" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </Paper>
                    </Grid>
                </Grid>
            </TabPanel>

            {/* Listings Tab */}
            <TabPanel value={tab} index={1}>
                <Paper sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                        <Typography variant="h6" fontWeight={600}>
                            Listings Report ({listings.length} total)
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<Download />}
                            onClick={handleExportListings}
                        >
                            Export to Excel
                        </Button>
                    </Box>
                    <TableContainer sx={{ maxHeight: 400 }}>
                        <Table stickyHeader size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>ID</TableCell>
                                    <TableCell>Vehicle</TableCell>
                                    <TableCell>Price</TableCell>
                                    <TableCell>Status</TableCell>
                                    <TableCell>Created</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {listings.slice(0, 50).map((listing) => (
                                    <TableRow key={listing._id} hover>
                                        <TableCell sx={{ fontFamily: 'monospace' }}>
                                            {listing._id?.slice(-8)}
                                        </TableCell>
                                        <TableCell>
                                            {listing.vehicle?.brand} {listing.vehicle?.model}
                                        </TableCell>
                                        <TableCell>{formatCurrency(listing.pricing?.askingPrice)}</TableCell>
                                        <TableCell>
                                            <Chip label={capitalize(listing.status?.replace('_', ' '))} size="small" />
                                        </TableCell>
                                        <TableCell>{formatDate(listing.createdAt)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                    {listings.length > 50 && (
                        <Typography variant="caption" color="textSecondary" sx={{ mt: 2, display: 'block' }}>
                            Showing 50 of {listings.length} listings. Export to see all.
                        </Typography>
                    )}
                </Paper>
            </TabPanel>

            {/* Users Tab */}
            <TabPanel value={tab} index={2}>
                <Paper sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                        <Typography variant="h6" fontWeight={600}>
                            Users Report ({users.length} total)
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<Download />}
                            onClick={handleExportUsers}
                        >
                            Export to Excel
                        </Button>
                    </Box>
                    <TableContainer sx={{ maxHeight: 400 }}>
                        <Table stickyHeader size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Name</TableCell>
                                    <TableCell>Email</TableCell>
                                    <TableCell>Phone</TableCell>
                                    <TableCell>Role</TableCell>
                                    <TableCell>Joined</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {users.slice(0, 50).map((user) => (
                                    <TableRow key={user._id} hover>
                                        <TableCell>{user.profile?.name || '-'}</TableCell>
                                        <TableCell>{user.email || '-'}</TableCell>
                                        <TableCell>{user.phone || '-'}</TableCell>
                                        <TableCell>
                                            <Chip
                                                label={capitalize(user.role)}
                                                size="small"
                                                color={user.role === 'superadmin' ? 'error' : user.role === 'admin' ? 'primary' : 'default'}
                                            />
                                        </TableCell>
                                        <TableCell>{formatDate(user.createdAt)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>
            </TabPanel>

            {/* Leads Tab */}
            <TabPanel value={tab} index={3}>
                <Paper sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                        <Typography variant="h6" fontWeight={600}>
                            Leads Report ({leads.length} total)
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<Download />}
                            onClick={handleExportLeads}
                            disabled={!leads.length}
                        >
                            Export to Excel
                        </Button>
                    </Box>
                    {leads.length > 0 ? (
                        <TableContainer sx={{ maxHeight: 400 }}>
                            <Table stickyHeader size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>ID</TableCell>
                                        <TableCell>Buyer</TableCell>
                                        <TableCell>Vehicle</TableCell>
                                        <TableCell>Status</TableCell>
                                        <TableCell>Created</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {leads.slice(0, 50).map((lead) => (
                                        <TableRow key={lead._id} hover>
                                            <TableCell sx={{ fontFamily: 'monospace' }}>
                                                {lead._id?.slice(-8)}
                                            </TableCell>
                                            <TableCell>
                                                {lead.buyerId?.profile?.name || lead.buyerId?.phone || '-'}
                                            </TableCell>
                                            <TableCell>
                                                {lead.listingId?.vehicle?.brand} {lead.listingId?.vehicle?.model}
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={capitalize(lead.status)}
                                                    size="small"
                                                    color={lead.status === 'new' ? 'warning' : lead.status === 'contacted' ? 'success' : 'default'}
                                                />
                                            </TableCell>
                                            <TableCell>{formatDate(lead.createdAt)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    ) : (
                        <Box sx={{ py: 4, textAlign: 'center' }}>
                            <Typography color="textSecondary">
                                No leads data available. Deploy backend with leads routes to enable this feature.
                            </Typography>
                        </Box>
                    )}
                </Paper>
            </TabPanel>

            {/* KYC Tab */}
            <TabPanel value={tab} index={4}>
                <Paper sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                        <Typography variant="h6" fontWeight={600}>
                            KYC Report ({kyc.length} pending)
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<Download />}
                            onClick={handleExportKYC}
                            disabled={!kyc.length}
                        >
                            Export to Excel
                        </Button>
                    </Box>
                    {kyc.length > 0 ? (
                        <TableContainer sx={{ maxHeight: 400 }}>
                            <Table stickyHeader size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>User</TableCell>
                                        <TableCell>Document Type</TableCell>
                                        <TableCell>Status</TableCell>
                                        <TableCell>Submitted</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {kyc.slice(0, 50).map((item, index) => (
                                        <TableRow key={item._id || index} hover>
                                            <TableCell>{item.profile?.name || item.name || '-'}</TableCell>
                                            <TableCell>{item.documentType || item.kycDocuments?.documentType || '-'}</TableCell>
                                            <TableCell>
                                                <Chip label={capitalize(item.status || item.verificationStatus || 'pending')} size="small" />
                                            </TableCell>
                                            <TableCell>{formatDate(item.submittedAt || item.createdAt)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    ) : (
                        <Box sx={{ py: 4, textAlign: 'center' }}>
                            <Typography color="textSecondary">
                                No pending KYC verifications
                            </Typography>
                        </Box>
                    )}
                </Paper>
            </TabPanel>
        </Box>
    )
}
