import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import {
    Box,
    Typography,
    Paper,
    Chip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    IconButton,
    Tooltip,
    Grid,
    Card,
    CardContent,
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import { CheckCircle, Cancel, Visibility } from '@mui/icons-material'
import { kycAPI } from '../api/endpoints'
import { formatDate, getStatusColor, capitalize } from '../utils/helpers'
import { useUIStore } from '../store'

export default function KYC() {
    const queryClient = useQueryClient()
    const { showSnackbar } = useUIStore()

    const [page, setPage] = useState(0)
    const [pageSize, setPageSize] = useState(10)
    const [actionDialog, setActionDialog] = useState({ open: false, type: null })
    const [selectedUser, setSelectedUser] = useState(null)
    const [notes, setNotes] = useState('')

    const { data, isLoading } = useQuery(
        ['pendingKYC', page + 1, pageSize],
        () => kycAPI.getPending({ page: page + 1, limit: pageSize }),
        { keepPreviousData: true }
    )

    const approveMutation = useMutation(
        (data) => kycAPI.approve(data.userId, { verifiedWith: data.verifiedWith, notes: data.notes }),
        {
            onSuccess: () => {
                showSnackbar('KYC approved successfully', 'success')
                queryClient.invalidateQueries('pendingKYC')
                setActionDialog({ open: false, type: null })
                setNotes('')
            },
            onError: (error) => {
                showSnackbar(error.message || 'Failed to approve KYC', 'error')
            },
        }
    )

    const rejectMutation = useMutation(
        (data) => kycAPI.reject(data.userId, { reason: data.reason }),
        {
            onSuccess: () => {
                showSnackbar('KYC rejected successfully', 'success')
                queryClient.invalidateQueries('pendingKYC')
                setActionDialog({ open: false, type: null })
                setNotes('')
            },
            onError: (error) => {
                showSnackbar(error.message || 'Failed to reject  KYC', 'error')
            },
        }
    )

    const handleApprove = (user) => {
        setSelectedUser(user)
        setActionDialog({ open: true, type: 'approve' })
    }

    const handleReject = (user) => {
        setSelectedUser(user)
        setActionDialog({ open: true, type: 'reject' })
    }

    const handleConfirmAction = () => {
        if (actionDialog.type === 'approve') {
            approveMutation.mutate({ userId: selectedUser._id, verifiedWith: 'manual', notes })
        } else if (actionDialog.type === 'reject') {
            rejectMutation.mutate({ userId: selectedUser._id, reason: notes })
        }
    }

    const columns = [
        { field: '_id', headerName: 'User ID', width: 100 },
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
            field: 'sellerProfile',
            headerName: 'KYC Status',
            width: 150,
            renderCell: (params) => (
                <Chip
                    label={capitalize(params.row.sellerProfile?.kycStatus)}
                    color={getStatusColor(params.row.sellerProfile?.kycStatus)}
                    size="small"
                />
            ),
        },
        {
            field: 'createdAt',
            headerName: 'Submitted',
            width: 130,
            renderCell: (params) => formatDate(params.value),
        },
        {
            field: 'actions',
            headerName: 'Actions',
            width: 150,
            sortable: false,
            renderCell: (params) => (
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="Approve">
                        <IconButton
                            size="small"
                            color="success"
                            onClick={() => handleApprove(params.row)}
                        >
                            <CheckCircle fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Reject">
                        <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleReject(params.row)}
                        >
                            <Cancel fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Box>
            ),
        },
    ]

    return (
        <Box>
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" fontWeight={700} gutterBottom>
                    KYC Verification
                </Typography>
                <Typography color="textSecondary">
                    Review and approve KYC submissions
                </Typography>
            </Box>

            <Paper>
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
                />
            </Paper>

            {/* Action Dialog */}
            <Dialog open={actionDialog.open} onClose={() => setActionDialog({ open: false, type: null })}>
                <DialogTitle>
                    {actionDialog.type === 'approve' ? 'Approve KYC' : 'Reject KYC'}
                </DialogTitle>
                <DialogContent sx={{ minWidth: 400 }}>
                    <Typography variant="body2" color="textSecondary" paragraph>
                        {actionDialog.type === 'approve' ? 'Add verification notes (optional):' : 'Provide rejection reason:'}
                    </Typography>
                    <TextField
                        fullWidth
                        multiline
                        rows={3}
                        label={actionDialog.type === 'approve' ? 'Notes' : 'Reason'}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        required={actionDialog.type === 'reject'}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setActionDialog({ open: false, type: null })}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={handleConfirmAction}
                        disabled={
                            (actionDialog.type === 'reject' && !notes) ||
                            approveMutation.isLoading ||
                            rejectMutation.isLoading
                        }
                        color={actionDialog.type === 'approve' ? 'success' : 'error'}
                    >
                        {actionDialog.type === 'approve' ? 'Approve' : 'Reject'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    )
}
