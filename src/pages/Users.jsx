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
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import { Block, Person, Add } from '@mui/icons-material'
import { usersAPI } from '../api/endpoints'
import { formatDate, getStatusColor, capitalize } from '../utils/helpers'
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
    const [selectedUser, setSelectedUser] = useState(null)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [createAdminDialog, setCreateAdminDialog] = useState(false)
    const [reason, setReason] = useState('')
    const [newAdmin, setNewAdmin] = useState({ email: '', name: '' })

    const { data, isLoading } = useQuery(
        ['users', page + 1, pageSize, roleFilter, statusFilter],
        () => usersAPI.getAll({ role: roleFilter, status: statusFilter, page: page + 1, limit: pageSize })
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

    const handleStatusChange = (user, status) => {
        setSelectedUser(user)
        if (status === USER_STATUS.SUSPENDED || status === USER_STATUS.BANNED) {
            setDialogOpen(true)
        } else {
            statusMutation.mutate({ id: user._id, status, reason: '' })
        }
    }

    const columns = [
        { field: '_id', headerName: 'ID', width: 100 },
        {
            field: 'profile',
            headerName: 'Name',
            flex: 1,
            minWidth: 200,
            renderCell: (params) => (
                <Box>
                    <Typography variant="body2" fontWeight={600}>
                        {params.row.profile?.name}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                        {params.row.email}
                    </Typography>
                </Box>
            ),
        },
        {
            field: 'role',
            headerName: 'Role',
            width: 120,
            renderCell: (params) => (
                <Chip label={capitalize(params.value)} size="small" variant="outlined" />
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
            width: 150,
            sortable: false,
            renderCell: (params) => {
                // Only superadmin can manage users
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
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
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
                        <Select value={roleFilter} label="Role" onChange={(e) => setRoleFilter(e.target.value)}>
                            <MenuItem value="">All</MenuItem>
                            <MenuItem value={USER_ROLES.BUYER}>Buyer</MenuItem>
                            <MenuItem value={USER_ROLES.SELLER}>Seller</MenuItem>
                            <MenuItem value={USER_ROLES.ADMIN}>Admin</MenuItem>
                        </Select>
                    </FormControl>
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                        <InputLabel>Status</InputLabel>
                        <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value)}>
                            <MenuItem value="">All</MenuItem>
                            <MenuItem value={USER_STATUS.ACTIVE}>Active</MenuItem>
                            <MenuItem value={USER_STATUS.SUSPENDED}>Suspended</MenuItem>
                            <MenuItem value={USER_STATUS.BANNED}>Banned</MenuItem>
                        </Select>
                    </FormControl>
                </Box>
            </Box>

            <Paper>
                <DataGrid
                    rows={data?.data?.users || []}
                    columns={columns}
                    getRowId={(row) => row._id}
                    paginationModel={{ page, pageSize }}
                    onPaginationModelChange={(model) => {
                        setPage(model.page)
                        setPageSize(model.pageSize)
                    }}
                    rowCount={data?.data?.pagination?.total || 0}
                    paginationMode="server"
                    loading={isLoading}
                    pageSizeOptions={[10, 25, 50]}
                    autoHeight
                    disableRowSelectionOnClick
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
                <DialogContent sx={{ minWidth: 400 }}>
                    <Typography variant="body2" color="textSecondary" paragraph>
                        Create a new admin account (SuperAdmin only)
                    </Typography>
                    <TextField
                        fullWidth
                        label="Email"
                        type="email"
                        value={newAdmin.email}
                        onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                        required
                        sx={{ mt: 2, mb: 2 }}
                    />
                    <TextField
                        fullWidth
                        label="Full Name"
                        value={newAdmin.name}
                        onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                        required
                    />
                    <Typography variant="caption" color="textSecondary" sx={{ mt: 2, display: 'block' }}>
                        Note: Admin will need to set up their password via Firebase authentication
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreateAdminDialog(false)}>Cancel</Button>
                    <Button
                        variant="contained"
                        disabled={!newAdmin.email || !newAdmin.name}
                        onClick={() => {
                            showSnackbar('Admin creation feature requires backend implementation', 'info')
                            setCreateAdminDialog(false)
                            setNewAdmin({ email: '', name: '' })
                        }}
                    >
                        Create Admin
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    )
}
