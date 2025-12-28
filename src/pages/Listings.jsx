import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import {
    Box,
    Typography,
    Paper,
    Button,
    Chip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    CircularProgress,
    IconButton,
    Tooltip,
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import { CheckCircle, Cancel, Visibility } from '@mui/icons-material'
import { listingsAPI } from '../api/endpoints'
import { formatDate, formatCurrency, getStatusColor, capitalize } from '../utils/helpers'
import { useUIStore } from '../store'
import { LISTING_STATUS } from '../constants'

export default function Listings() {
    const queryClient = useQueryClient()
    const { showSnackbar } = useUIStore()

    const [page, setPage] = useState(0)
    const [pageSize, setPageSize] = useState(10)
    const [statusFilter, setStatusFilter] = useState('')
    const [selectedListing, setSelectedListing] = useState(null)
    const [actionDialog, setActionDialog] = useState({ open: false, type: null })
    const [rejectionReason, setRejectionReason] = useState('')

    const { data, isLoading } = useQuery(
        ['listings', page + 1, pageSize, statusFilter],
        () => listingsAPI.getAll({ status: statusFilter, page: page + 1, limit: pageSize })
    )

    const approveMutation = useMutation(listingsAPI.approve, {
        onSuccess: () => {
            showSnackbar('Listing approved successfully', 'success')
            queryClient.invalidateQueries('listings')
            setActionDialog({ open: false, type: null })
        },
        onError: (error) => {
            showSnackbar(error.message || 'Failed to approve listing', 'error')
        },
    })

    const rejectMutation = useMutation(
        (data) => listingsAPI.reject(data.id, { rejectionReason: data.reason }),
        {
            onSuccess: () => {
                showSnackbar('Listing rejected successfully', 'success')
                queryClient.invalidateQueries('listings')
                setActionDialog({ open: false, type: null })
                setRejectionReason('')
            },
            onError: (error) => {
                showSnackbar(error.message || 'Failed to reject listing', 'error')
            },
        }
    )

    const handleApprove = (listing) => {
        setSelectedListing(listing)
        setActionDialog({ open: true, type: 'approve' })
    }

    const handleReject = (listing) => {
        setSelectedListing(listing)
        setActionDialog({ open: true, type: 'reject' })
    }

    const handleConfirmAction = () => {
        if (actionDialog.type === 'approve') {
            approveMutation.mutate(selectedListing._id)
        } else if (actionDialog.type === 'reject') {
            rejectMutation.mutate({ id: selectedListing._id, reason: rejectionReason })
        }
    }

    const columns = [
        { field: '_id', headerName: 'ID', width: 100, sortable: false },
        {
            field: 'vehicle',
            headerName: 'Vehicle',
            flex: 1,
            minWidth: 200,
            renderCell: (params) => (
                <Box>
                    <Typography variant="body2" fontWeight={600}>
                        {params.row.vehicle.brand} {params.row.vehicle.model}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                        {params.row.vehicle.year} • {params.row.vehicle.kmDriven?.toLocaleString()} km
                    </Typography>
                </Box>
            ),
        },
        {
            field: 'pricing',
            headerName: 'Price',
            width: 130,
            renderCell: (params) => formatCurrency(params.row.pricing?.askingPrice),
        },
        {
            field: 'status',
            headerName: 'Status',
            width: 150,
            renderCell: (params) => (
                <Chip
                    label={capitalize(params.value)}
                    color={getStatusColor(params.value)}
                    size="small"
                />
            ),
        },
        {
            field: 'createdAt',
            headerName: 'Created',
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
                    {params.row.status === LISTING_STATUS.PENDING_APPROVAL && (
                        <>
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
                        </>
                    )}
                </Box>
            ),
        },
    ]

    return (
        <Box>
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                    <Typography variant="h4" fontWeight={700} gutterBottom>
                        Listings
                    </Typography>
                    <Typography color="textSecondary">
                        Manage and approve vehicle listings
                    </Typography>
                </Box>
                <FormControl size="small" sx={{ minWidth: 200 }}>
                    <InputLabel>Status Filter</InputLabel>
                    <Select
                        value={statusFilter}
                        label="Status Filter"
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <MenuItem value="">All</MenuItem>
                        <MenuItem value={LISTING_STATUS.PENDING_APPROVAL}>Pending Approval</MenuItem>
                        <MenuItem value={LISTING_STATUS.APPROVED}>Approved</MenuItem>
                        <MenuItem value={LISTING_STATUS.REJECTED}>Rejected</MenuItem>
                        <MenuItem value={LISTING_STATUS.DRAFT}>Draft</MenuItem>
                    </Select>
                </FormControl>
            </Box>

            <Paper>
                <DataGrid
                    rows={data?.data?.listings || []}
                    columns={columns}
                    getRowId={(row) => row._id}
                    paginationModel={{ page, pageSize }}
                    onPaginationModelChange={(model) => {
                        setPage(model.page)
                        setPageSize(model.pageSize)
                    }}
                    rowCount={data?.data?.total || 0}
                    paginationMode="server"
                    loading={isLoading}
                    pageSizeOptions={[10, 25, 50]}
                    autoHeight
                    disableRowSelectionOnClick
                    sx={{
                        '& .MuiDataGrid-cell:focus': {
                            outline: 'none',
                        },
                    }}
                />
            </Paper>

            {/* Action Dialog */}
            <Dialog open={actionDialog.open} onClose={() => setActionDialog({ open: false, type: null })}>
                <DialogTitle>
                    {actionDialog.type === 'approve' ? 'Approve Listing' : 'Reject Listing'}
                </DialogTitle>
                <DialogContent sx={{ minWidth: 400 }}>
                    <Typography variant="body2" color="textSecondary" paragraph>
                        {actionDialog.type === 'approve'
                            ? 'Are you sure you want to approve this listing?'
                            : 'Please provide a reason for rejection:'}
                    </Typography>
                    {actionDialog.type === 'reject' && (
                        <TextField
                            fullWidth
                            multiline
                            rows={3}
                            label="Rejection Reason"
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            required
                            sx={{ mt: 2 }}
                        />
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setActionDialog({ open: false, type: null })}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleConfirmAction}
                        disabled={
                            approveMutation.isLoading ||
                            rejectMutation.isLoading ||
                            (actionDialog.type === 'reject' && !rejectionReason)
                        }
                        color={actionDialog.type === 'approve' ? 'success' : 'error'}
                    >
                        {approveMutation.isLoading || rejectMutation.isLoading ? (
                            <CircularProgress size={20} />
                        ) : actionDialog.type === 'approve' ? (
                            'Approve'
                        ) : (
                            'Reject'
                        )}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    )
}
