import { useMemo, useState } from 'react'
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
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Stack,
} from '@mui/material'
import { Download, TrendingUp, People, ListAlt, VerifiedUser } from '@mui/icons-material'
import {
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    ResponsiveContainer,
} from 'recharts'
import { reportsAPI, listingsAPI, usersAPI, kycAPI, leadsAPI } from '../api/endpoints'
import { formatDate, formatCurrency, capitalize, getUserDisplayName, getUserPhone, formatPhone, getLeadPartyName, getLeadPartyPhone } from '../utils/helpers'
import { useUIStore } from '../store'

const COLORS = ['#FF6B35', '#1E3A5F', '#22C55E', '#F59E0B', '#3B82F6', '#8B5CF6']

const getItemDate = (item, dateField = 'createdAt') => {
    const raw = item?.[dateField] || item?.createdAt || item?.submittedAt
    if (!raw) return null
    const d = new Date(raw)
    return Number.isNaN(d.getTime()) ? null : d
}

/**
 * Filter rows by export period: all | specific month (YYYY-MM) | specific date (YYYY-MM-DD)
 */
const filterByExportPeriod = (items, { mode, month, date }, dateField = 'createdAt') => {
    if (!Array.isArray(items) || items.length === 0) return []
    if (mode === 'all') return items

    return items.filter((item) => {
        const d = getItemDate(item, dateField)
        if (!d) return false
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')

        if (mode === 'month' && month) {
            return `${y}-${m}` === month
        }
        if (mode === 'date' && date) {
            return `${y}-${m}-${day}` === date
        }
        return true
    })
}

const exportPeriodSuffix = ({ mode, month, date }) => {
    if (mode === 'month' && month) return month
    if (mode === 'date' && date) return date
    return new Date().toISOString().split('T')[0]
}

// Excel export utility
const exportToExcel = (data, filename, columns, periodLabel) => {
    if (!data || data.length === 0) {
        return false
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
    link.download = `${filename}_${periodLabel || new Date().toISOString().split('T')[0]}.csv`
    link.click()
    return true
}

function TabPanel({ children, value, index }) {
    return value === index ? <Box sx={{ py: 3 }}>{children}</Box> : null
}

function ExportPeriodControls({ filter, onChange }) {
    return (
        <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            sx={{ flexWrap: 'wrap' }}
        >
            <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel id="export-period-label">Export Period</InputLabel>
                <Select
                    labelId="export-period-label"
                    label="Export Period"
                    value={filter.mode}
                    onChange={(e) => onChange({ ...filter, mode: e.target.value })}
                >
                    <MenuItem value="all">All time</MenuItem>
                    <MenuItem value="month">Specific month</MenuItem>
                    <MenuItem value="date">Specific date</MenuItem>
                </Select>
            </FormControl>

            {filter.mode === 'month' && (
                <TextField
                    size="small"
                    type="month"
                    label="Month"
                    value={filter.month}
                    onChange={(e) => onChange({ ...filter, month: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                    sx={{ minWidth: 180 }}
                />
            )}

            {filter.mode === 'date' && (
                <TextField
                    size="small"
                    type="date"
                    label="Date"
                    value={filter.date}
                    onChange={(e) => onChange({ ...filter, date: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                    sx={{ minWidth: 180 }}
                />
            )}
        </Stack>
    )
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
    const now = new Date()
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const defaultDate = now.toISOString().split('T')[0]
    const [exportFilter, setExportFilter] = useState({
        mode: 'all',
        month: defaultMonth,
        date: defaultDate,
    })

    const { data: overview, isLoading: overviewLoading } = useQuery('overview', reportsAPI.getOverview)
    const { data: listingsData } = useQuery(['allListings'], () => listingsAPI.getAll({ limit: 1000 }))
    const { data: usersData } = useQuery(['allUsers'], () => usersAPI.getAll({ limit: 1000 }))
    const { data: kycData } = useQuery(['allKyc'], () => kycAPI.getPending())
    const { data: leadsData } = useQuery(['allLeads'], () => leadsAPI.getAll({ limit: 1000 }), {
        retry: false,
        onError: () => { }, // Silently fail if leads route not deployed
    })

    const allListings = listingsData?.listings || listingsData?.data?.listings || []
    const allUsers = usersData?.users || usersData?.data?.users || []
    const allKyc = kycData?.kycRequests || kycData?.data?.kycRequests || []
    const allLeads = leadsData?.leads || leadsData?.data?.leads || []

    const listings = useMemo(
        () => filterByExportPeriod(allListings, exportFilter, 'createdAt'),
        [allListings, exportFilter]
    )
    const users = useMemo(
        () => filterByExportPeriod(allUsers, exportFilter, 'createdAt'),
        [allUsers, exportFilter]
    )
    const leads = useMemo(
        () => filterByExportPeriod(allLeads, exportFilter, 'createdAt'),
        [allLeads, exportFilter]
    )
    const kyc = useMemo(
        () => filterByExportPeriod(allKyc, exportFilter, 'submittedAt'),
        [allKyc, exportFilter]
    )

    if (overviewLoading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                <CircularProgress sx={{ color: '#FF6B35' }} />
            </Box>
        )
    }

    const stats = overview?.data || {}
    const periodLabel = exportPeriodSuffix(exportFilter)

    // Chart data (use filtered sets so charts match export period)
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

    const requirePeriodSelection = () => {
        if (exportFilter.mode === 'month' && !exportFilter.month) {
            showSnackbar('Please select a month to export', 'warning')
            return false
        }
        if (exportFilter.mode === 'date' && !exportFilter.date) {
            showSnackbar('Please select a date to export', 'warning')
            return false
        }
        return true
    }

    // Export handlers
    const handleExportListings = () => {
        if (!requirePeriodSelection()) return
        const columns = [
            { label: 'ID', accessor: (row) => row._id },
            { label: 'Brand', accessor: (row) => row.vehicle?.brand || '' },
            { label: 'Model', accessor: (row) => row.vehicle?.model || '' },
            { label: 'Year', accessor: (row) => row.vehicle?.year || '' },
            { label: 'Price', accessor: (row) => row.pricing?.askingPrice || '' },
            { label: 'Status', accessor: (row) => row.status || '' },
            { label: 'Seller Name', accessor: (row) => getUserDisplayName(row.sellerId, '') },
            { label: 'Seller Phone', accessor: (row) => getUserPhone(row.sellerId) },
            { label: 'Created', accessor: (row) => row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '' },
        ]
        const ok = exportToExcel(listings, 'listings_export', columns, periodLabel)
        if (ok) showSnackbar(`Listings exported (${periodLabel})`, 'success')
        else showSnackbar('No listings found for the selected period', 'warning')
    }

    const handleExportUsers = () => {
        if (!requirePeriodSelection()) return
        const columns = [
            { label: 'ID', accessor: (row) => row._id },
            { label: 'Name', accessor: (row) => getUserDisplayName(row, '') },
            { label: 'Email', accessor: (row) => row.email || '' },
            { label: 'Phone', accessor: (row) => getUserPhone(row) },
            { label: 'Role', accessor: (row) => row.role || '' },
            { label: 'Status', accessor: (row) => row.adminMetadata?.status || 'active' },
            { label: 'Joined', accessor: (row) => row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '' },
        ]
        const ok = exportToExcel(users, 'users_export', columns, periodLabel)
        if (ok) showSnackbar(`Users exported (${periodLabel})`, 'success')
        else showSnackbar('No users found for the selected period', 'warning')
    }

    const handleExportKYC = () => {
        if (!requirePeriodSelection()) return
        const columns = [
            { label: 'User ID', accessor: (row) => row.userId || row._id },
            { label: 'Name', accessor: (row) => row.profile?.name || row.name || '' },
            { label: 'Document Type', accessor: (row) => row.documentType || row.kycDocuments?.documentType || '' },
            { label: 'Status', accessor: (row) => row.status || row.verificationStatus || '' },
            { label: 'Submitted', accessor: (row) => row.submittedAt ? new Date(row.submittedAt).toLocaleDateString() : '' },
        ]
        const ok = exportToExcel(kyc, 'kyc_export', columns, periodLabel)
        if (ok) showSnackbar(`KYC data exported (${periodLabel})`, 'success')
        else showSnackbar('No KYC records found for the selected period', 'warning')
    }

    const handleExportLeads = () => {
        if (!requirePeriodSelection()) return
        if (!allLeads.length) {
            showSnackbar('No leads data available. Make sure backend is deployed with leads routes.', 'warning')
            return
        }
        const columns = [
            { label: 'ID', accessor: (row) => row._id },
            { label: 'Buyer Name', accessor: (row) => getLeadPartyName(row.buyerId, row, '') },
            { label: 'Buyer Phone', accessor: (row) => getLeadPartyPhone(row.buyerId, row) },
            { label: 'Vehicle', accessor: (row) => `${row.listingId?.vehicle?.brand || ''} ${row.listingId?.vehicle?.model || ''}`.trim() },
            { label: 'Price', accessor: (row) => row.listingId?.pricing?.askingPrice || '' },
            { label: 'Seller Name', accessor: (row) => getLeadPartyName(row.sellerId, row, '') },
            { label: 'Seller Phone', accessor: (row) => getLeadPartyPhone(row.sellerId, row) },
            { label: 'Status', accessor: (row) => row.status || '' },
            { label: 'Created', accessor: (row) => row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '' },
        ]
        const ok = exportToExcel(leads, 'leads_export', columns, periodLabel)
        if (ok) showSnackbar(`Leads exported (${periodLabel})`, 'success')
        else showSnackbar('No leads found for the selected period', 'warning')
    }

    return (
        <Box>
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap' }}>
                <Box>
                    <Typography variant="h4" fontWeight={700} gutterBottom>
                        Reports & Analytics
                    </Typography>
                    <Typography color="textSecondary">
                        View platform insights and export data
                    </Typography>
                </Box>
                <ExportPeriodControls filter={exportFilter} onChange={setExportFilter} />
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
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, gap: 2, flexWrap: 'wrap' }}>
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
                                    <TableCell>Seller</TableCell>
                                    <TableCell>Phone</TableCell>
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
                                        <TableCell>{getUserDisplayName(listing.sellerId)}</TableCell>
                                        <TableCell>{formatPhone(getUserPhone(listing.sellerId)) || '-'}</TableCell>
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
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, gap: 2, flexWrap: 'wrap' }}>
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
                                        <TableCell>{getUserDisplayName(user)}</TableCell>
                                        <TableCell>{user.email || '-'}</TableCell>
                                        <TableCell>{formatPhone(getUserPhone(user)) || '-'}</TableCell>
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
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, gap: 2, flexWrap: 'wrap' }}>
                        <Typography variant="h6" fontWeight={600}>
                            Leads Report ({leads.length} total)
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<Download />}
                            onClick={handleExportLeads}
                            disabled={!allLeads.length}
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
                                                {getLeadPartyName(lead.buyerId, lead)}
                                                {getLeadPartyPhone(lead.buyerId, lead)
                                                    ? ` (${formatPhone(getLeadPartyPhone(lead.buyerId, lead))})`
                                                    : ''}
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
                                {allLeads.length
                                    ? 'No leads found for the selected period.'
                                    : 'No leads data available. Deploy backend with leads routes to enable this feature.'}
                            </Typography>
                        </Box>
                    )}
                </Paper>
            </TabPanel>

            {/* KYC Tab */}
            <TabPanel value={tab} index={4}>
                <Paper sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, gap: 2, flexWrap: 'wrap' }}>
                        <Typography variant="h6" fontWeight={600}>
                            KYC Report ({kyc.length} pending)
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<Download />}
                            onClick={handleExportKYC}
                            disabled={!allKyc.length}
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
                                {allKyc.length
                                    ? 'No KYC records found for the selected period.'
                                    : 'No pending KYC verifications'}
                            </Typography>
                        </Box>
                    )}
                </Paper>
            </TabPanel>
        </Box>
    )
}
