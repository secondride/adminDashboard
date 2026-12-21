import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import {
    Box,
    Typography,
    Paper,
    Chip,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    IconButton,
    Tooltip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Alert,
    CircularProgress,
    InputAdornment,
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import { Block, Add, ContentCopy, Search } from '@mui/icons-material'
import { usersAPI } from '../api/endpoints'
import { formatDate, getStatusColor, capitalize, getUserDisplayName, getUserPhone, formatPhone } from '../utils/helpers'
import { useUIStore } from '../store'
import { USER_ROLES, USER_STATUS } from '../constants'
import { usePermissions } from '../hooks/usePermissions'

export default function Users() {
    const queryClient = useQueryClient()
    const { showSnackbar } = useUIStore()
    const permissions = usePermissions()

    const [page, setPage] = useState(0)
    const [pageSize, setPageSize] = useState(10)
    const [roleFilter, setRoleFilter] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [search, setSearch] = useState('')
    const [selectedUser, setSelectedUser] = useState(null)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [createAdminDialog, setCreateAdminDialog] = useState(false)
    const [credentialsDialog, setCredentialsDialog] = useState(false)
    const [reason, setReason] = useState('')
    const [newAdmin, setNewAdmin] = useState({ email: '', name: '', role: 'admin' })
    const [createdCredentials, setCreatedCredentials] = useState(null)

    const { data, isLoading } = useQuery(
        ['users', page + 1, pageSize, roleFilter, statusFilter, search],
        () => usersAPI.getAll({
            role: roleFilter || undefined,
            status: statusFilter || undefined,
            search: search.trim() || undefined,
            page: page + 1,
            limit: pageSize,
        }),
        { keepPreviousData: true }
    )

    const statusMutation = useMutation(
        (data) => usersAPI.updateStatus(data.id, { status: data.status, reason: data.reason }),
        {
            onSuccess: () => {
                showSnackbar('User status updated successfully', 'success')
                queryClient.invalidateQueries('users')
                setDialogOpen(false)
                setReason('')
            },
            onError: (error) => {
                showSnackbar(error.message || 'Failed to update user status', 'error')
            },
        }
    )

    const createAdminMutation = useMutation(
        (data) => usersAPI.createAdmin(data),
        {
            onSuccess: (response) => {
                showSnackbar('Admin user created successfully', 'success')
                queryClient.invalidateQueries('users')
                setCreateAdminDialog(false)
                setNewAdmin({ email: '', name: '', role: 'admin' })
                // Show credentials dialog
                setCreatedCredentials(response.data)
                setCredentialsDialog(true)
            },
            onError: (error) => {
                showSnackbar(error.response?.data?.message || 'Failed to create admin user', 'error')
            },
        }
    )

    const handleStatusChange = (user, status) => {
        setSelectedUser(user)
        if (status === USER_STATUS.SUSPENDED || status === USER_STATUS.BANNED) {
            setDialogOpen(true)
        } else {
            statusMutation.mutate({ id: user._id, status, reason: '' })
        }
    }

    const handleCreateAdmin = () => {
        if (!newAdmin.email || !newAdmin.name) return
        createAdminMutation.mutate(newAdmin)
    }

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text)
        showSnackbar('Copied to clipboard', 'success')
    }

    const columns = [
        {
            field: '_id',
            headerName: 'ID',
            width: 100,
            renderCell: (params) => (
                <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                    {params.value?.slice(-8)}
                </Typography>
            ),
        },
        {
            field: 'profile',
            headerName: 'Name',
            flex: 1,
            minWidth: 200,
            renderCell: (params) => (
                <Box>
                    <Typography variant="body2" fontWeight={600}>
                        {getUserDisplayName(params.row)}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                        {params.row.email}
                    </Typography>
                </Box>
            ),
        },
        {
            field: 'phone',
            headerName: 'Phone',
            width: 150,
            renderCell: (params) => formatPhone(getUserPhone(params.row)) || '-',
        },
        {
            field: 'role',
            headerName: 'Role',
            width: 120,
            renderCell: (params) => (
                <Chip
                    label={capitalize(params.value)}
                    size="small"
                    variant="outlined"
                    color={params.value === 'superadmin' ? 'error' : params.value === 'admin' ? 'primary' : 'default'}
                />
            ),
        },
        {
            field: 'adminMetadata',
            headerName: 'Status',
            width: 130,
            renderCell: (params) => (
                <Chip
                    label={capitalize(params.row.adminMetadata?.status || 'active')}
                    color={getStatusColor(params.row.adminMetadata?.status || 'active')}
                    size="small"
                />
            ),
        },
        {
            field: 'createdAt',
            headerName: 'Joined',
            width: 130,
            renderCell: (params) => formatDate(params.value),
        },
        {
            field: 'actions',
            headerName: 'Actions',
            width: 100,
            sortable: false,
            renderCell: (params) => {
                if (!permissions.canManageUsers) return null

                return (
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <Tooltip title={params.row.adminMetadata?.status === 'active' ? 'Suspend' : 'Activate'}>
                            <IconButton
                                size="small"
                                onClick={() =>
                                    handleStatusChange(
                                        params.row,
                                        params.row.adminMetadata?.status === 'active' ? USER_STATUS.SUSPENDED : USER_STATUS.ACTIVE
                                    )
                                }
                            >
                                <Block fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </Box>
                )
            },
        },
    ]

    return (
        <Box>
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                    <Typography variant="h4" fontWeight={700} gutterBottom>
                        Users
                    </Typography>
                    <Typography color="textSecondary">
                        Manage all platform users
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                    <TextField
                        size="small"
                        placeholder="Search name, email, phone..."
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                        sx={{ minWidth: 240 }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <Search fontSize="small" color="action" />
                                </InputAdornment>
                            ),
                        }}
                    />
                    {permissions.canCreateAdmin && (
                        <Button
                            variant="contained"
                            startIcon={<Add />}
                            onClick={() => setCreateAdminDialog(true)}
                        >
                            Create Admin
                        </Button>
                    )}
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                        <InputLabel>Role</InputLabel>
                        <Select value={roleFilter} label="Role" onChange={(e) => { setRoleFilter(e.target.value); setPage(0); }}>
                            <MenuItem value="">All</MenuItem>
                            <MenuItem value={USER_ROLES.BUYER}>Buyer</MenuItem>
                            <MenuItem value={USER_ROLES.SELLER}>Seller</MenuItem>
                            <MenuItem value={USER_ROLES.ADMIN}>Admin</MenuItem>
                            <MenuItem value={USER_ROLES.SUPERADMIN}>SuperAdmin</MenuItem>
                        </Select>
                    </FormControl>
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                        <InputLabel>Status</InputLabel>
                        <Select value={statusFilter} label="Status" onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
                            <MenuItem value="">All</MenuItem>
                            <MenuItem value={USER_STATUS.ACTIVE}>Active</MenuItem>
                            <MenuItem value={USER_STATUS.SUSPENDED}>Suspended</MenuItem>
                            <MenuItem value={USER_STATUS.BANNED}>Banned</MenuItem>
                        </Select>
                    </FormControl>
                </Box>
            </Box>

            <Paper sx={{ p: 0 }}>
                <DataGrid
                    rows={data?.data?.users || []}
                    columns={columns}
                    getRowId={(row) => row._id}
                    paginationModel={{ page, pageSize }}
                    onPaginationModelChange={(model) => {
                        // changing the page size starts again from the first page
                        setPage(model.pageSize !== pageSize ? 0 : model.page)
                        setPageSize(model.pageSize)
                    }}
                    rowCount={data?.data?.pagination?.total || 0}
                    paginationMode="server"
                    loading={isLoading}
                    pageSizeOptions={[10, 25, 50, 100]}
                    autoHeight
                    disableRowSelectionOnClick
                    sx={{
                        '& .MuiDataGrid-cell:focus': {
                            outline: 'none',
                        },
                    }}
                />
            </Paper>

            {/* Suspension/Ban Dialog */}
            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
                <DialogTitle>Suspend/Ban User</DialogTitle>
                <DialogContent sx={{ minWidth: 400 }}>
                    <Typography variant="body2" color="textSecondary" paragraph>
                        Please provide a reason:
                    </Typography>
                    <TextField
                        fullWidth
                        multiline
                        rows={3}
                        label="Reason"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        required
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                    <Button
                        variant="contained"
                        color="error"
                        disabled={!reason || statusMutation.isLoading}
                        onClick={() =>
                            statusMutation.mutate({
                                id: selectedUser?._id,
                                status: USER_STATUS.SUSPENDED,
                                reason,
                            })
                        }
                    >
                        Confirm
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Create Admin Dialog */}
            <Dialog open={createAdminDialog} onClose={() => setCreateAdminDialog(false)}>
                <DialogTitle>Create New Admin</DialogTitle>
                <DialogContent sx={{ minWidth: 450 }}>
                    <Alert severity="info" sx={{ mb: 2 }}>
                        A secure password will be auto-generated for the new admin.
                    </Alert>
                    <TextField
                        fullWidth
                        label="Email"
                        type="email"
                        value={newAdmin.email}
                        onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                        required
                        sx={{ mb: 2 }}
                    />
                    <TextField
                        fullWidth
                        label="Full Name"
                        value={newAdmin.name}
                        onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                        required
                        sx={{ mb: 2 }}
                    />
                    <FormControl fullWidth>
                        <InputLabel>Role</InputLabel>
                        <Select
                            value={newAdmin.role}
                            label="Role"
                            onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}
                        >
                            <MenuItem value="admin">Admin</MenuItem>
                            <MenuItem value="superadmin">SuperAdmin</MenuItem>
                        </Select>
                    </FormControl>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreateAdminDialog(false)} disabled={createAdminMutation.isLoading}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        disabled={!newAdmin.email || !newAdmin.name || createAdminMutation.isLoading}
                        onClick={handleCreateAdmin}
                    >
                        {createAdminMutation.isLoading ? <CircularProgress size={20} /> : 'Create Admin'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Credentials Dialog */}
            <Dialog open={credentialsDialog} onClose={() => setCredentialsDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ bgcolor: 'success.main', color: 'white' }}>
                    🎉 Admin Created Successfully
                </DialogTitle>
                <DialogContent sx={{ pt: 3 }}>
                    <Alert severity="warning" sx={{ mb: 3 }}>
                        <strong>Important:</strong> Save these credentials now! The password cannot be recovered after closing this dialog.
                    </Alert>

                    <Box sx={{ bgcolor: 'grey.100', p: 2, borderRadius: 2, mb: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="caption" color="textSecondary">Email</Typography>
                            <IconButton size="small" onClick={() => copyToClipboard(createdCredentials?.email)}>
                                <ContentCopy fontSize="small" />
                            </IconButton>
                        </Box>
                        <Typography fontWeight={600} sx={{ fontFamily: 'monospace' }}>
                            {createdCredentials?.email}
                        </Typography>
                    </Box>

                    <Box sx={{ bgcolor: 'grey.100', p: 2, borderRadius: 2, mb: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="caption" color="textSecondary">Password</Typography>
                            <IconButton size="small" onClick={() => copyToClipboard(createdCredentials?.password)}>
                                <ContentCopy fontSize="small" />
                            </IconButton>
                        </Box>
                        <Typography fontWeight={600} sx={{ fontFamily: 'monospace', fontSize: 18 }}>
                            {createdCredentials?.password}
                        </Typography>
                    </Box>

                    <Box sx={{ bgcolor: 'grey.100', p: 2, borderRadius: 2 }}>
                        <Typography variant="caption" color="textSecondary">Role</Typography>
                        <Typography fontWeight={600}>
                            {capitalize(createdCredentials?.role)}
                        </Typography>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button
                        variant="contained"
                        onClick={() => {
                            copyToClipboard(`Email: ${createdCredentials?.email}\nPassword: ${createdCredentials?.password}`)
                        }}
                    >
                        Copy All
                    </Button>
                    <Button onClick={() => setCredentialsDialog(false)}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    )
}
