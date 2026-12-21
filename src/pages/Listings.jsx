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
    Grid,
    Divider,
    Stack,
    Alert,
    InputAdornment,
    Tabs,
    Tab,
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import { CheckCircle, Cancel, Visibility, Close, VerifiedUser, Warning, Edit, Delete, Search } from '@mui/icons-material'
import { listingsAPI } from '../api/endpoints'
import { formatDate, formatCurrency, getStatusColor, capitalize, getUserDisplayName, getUserPhone, formatPhone } from '../utils/helpers'
import { useUIStore } from '../store'
import ListingEditForm from './listings/ListingEditForm'
import ListingPhotoManager from './listings/ListingPhotoManager'
import ListingHistoryTab from './listings/ListingHistoryTab'
import { LISTING_STATUS } from '../constants'

export default function Listings() {
    const queryClient = useQueryClient()
    const { showSnackbar } = useUIStore()

    const [page, setPage] = useState(0)
    const [pageSize, setPageSize] = useState(10)
    const [statusFilter, setStatusFilter] = useState('')
    const [search, setSearch] = useState('')
    const [selectedListing, setSelectedListing] = useState(null)
    const [actionDialog, setActionDialog] = useState({ open: false, type: null })
    const [detailDialog, setDetailDialog] = useState({ open: false, listing: null })
    const [rejectionReason, setRejectionReason] = useState('')
    const [editedPrice, setEditedPrice] = useState('')
    const [isEditingPrice, setIsEditingPrice] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [detailTab, setDetailTab] = useState('details')

    const { data, isLoading } = useQuery(
        ['listings', page + 1, pageSize, statusFilter, search],
        () => listingsAPI.getAll({
            status: statusFilter || undefined,
            search: search.trim() || undefined,
            page: page + 1,
            limit: pageSize,
        }),
        { keepPreviousData: true }
    )

    const approveMutation = useMutation((data) => listingsAPI.approve(data.id, { updatedPrice: data.price }), {
        onSuccess: () => {
            showSnackbar('Listing approved successfully', 'success')
            queryClient.invalidateQueries('listings')
            setActionDialog({ open: false, type: null })
            setDetailDialog({ open: false, listing: null })
        },
        onError: (error) => {
            showSnackbar(error.message || 'Failed to approve listing', 'error')
        },
    })

    const updateMutation = useMutation((data) => listingsAPI.update(data.id, data.updateData), {
        onSuccess: (response) => {
            showSnackbar('Listing updated successfully', 'success')
            queryClient.invalidateQueries('listings')
            setDetailDialog(prev => ({ ...prev, listing: response.data.listing }))
            setIsEditingPrice(false)
            setIsEditing(false)
            queryClient.invalidateQueries('listing-history')
        },
        onError: (error) => {
            showSnackbar(error.message || 'Failed to update listing', 'error')
        },
    })

    const rejectMutation = useMutation(
        (data) => listingsAPI.reject(data.id, { rejectionReason: data.reason }),
        {
            onSuccess: () => {
                showSnackbar('Listing rejected successfully', 'success')
                queryClient.invalidateQueries('listings')
                setActionDialog({ open: false, type: null })
                setDetailDialog({ open: false, listing: null })
                setRejectionReason('')
            },
            onError: (error) => {
                showSnackbar(error.message || 'Failed to reject listing', 'error')
            },
        }
    )

    const deleteMutation = useMutation(
        (id) => listingsAPI.delete(id),
        {
            onSuccess: () => {
                showSnackbar('Listing deleted successfully', 'success')
                queryClient.invalidateQueries('listings')
                setActionDialog({ open: false, type: null })
                setDetailDialog({ open: false, listing: null })
            },
            onError: (error) => {
                showSnackbar(error.message || 'Failed to delete listing', 'error')
            },
        }
    )

    const handleApprove = (listing) => {
        setSelectedListing(listing)
        setEditedPrice(listing.pricing?.askingPrice || '')
        setActionDialog({ open: true, type: 'approve' })
    }

    const handleReject = (listing) => {
        setSelectedListing(listing)
        setActionDialog({ open: true, type: 'reject' })
    }

    const handleDelete = (listing) => {
        setSelectedListing(listing)
        setActionDialog({ open: true, type: 'delete' })
    }

    const handleConfirmAction = () => {
        if (actionDialog.type === 'approve') {
            approveMutation.mutate({ id: selectedListing._id, price: editedPrice })
        } else if (actionDialog.type === 'reject') {
            rejectMutation.mutate({ id: selectedListing._id, reason: rejectionReason })
        } else if (actionDialog.type === 'delete') {
            deleteMutation.mutate(selectedListing._id)
        }
    }

    const columns = [
        {
            field: 'vehicle',
            headerName: 'Vehicle',
            flex: 1,
            minWidth: 200,
            renderCell: (params) => (
                <Box>
                    <Typography variant="body2" fontWeight={600}>
                        {params.row.vehicle?.brand} {params.row.vehicle?.model}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                        {params.row.vehicle?.year} • {params.row.vehicle?.kmDriven?.toLocaleString()} km
                    </Typography>
                </Box>
            ),
        },
        {
            field: 'category',
            headerName: 'Category',
            width: 110,
            renderCell: (params) => (
                <Chip
                    label={capitalize(params.row.vehicle?.category || '—')}
                    size="small"
                    variant="outlined"
                    sx={{ fontWeight: 500, borderRadius: '6px', bgcolor: 'rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.1)' }}
                />
            ),
        },
        {
            field: 'pricing',
            headerName: 'Price',
            width: 130,
            renderCell: (params) => (
                <Typography variant="body2" fontWeight={600}>
                    {formatCurrency(params.row.pricing?.askingPrice)}
                </Typography>
            ),
        },
        {
            field: 'location',
            headerName: 'Location',
            width: 120,
            renderCell: (params) => params.row.location?.city || '—',
        },
        {
            field: 'status',
            headerName: 'Status',
            width: 150,
            renderCell: (params) => (
                <Chip
                    label={capitalize(params.value?.replace('_', ' '))}
                    color={getStatusColor(params.value)}
                    size="small"
                    variant="outlined"
                    sx={{ fontWeight: 600, borderRadius: '6px', textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.5px' }}
                />
            ),
        },
        {
            field: 'createdAt',
            headerName: 'Created',
            width: 110,
            renderCell: (params) => formatDate(params.value),
        },
        {
            field: 'seller',
            headerName: 'Seller',
            width: 180,
            renderCell: (params) => {
                const seller = params.row.sellerId
                const name = getUserDisplayName(seller)
                const phone = formatPhone(getUserPhone(seller))
                return (
                    <Box sx={{ minWidth: 0, overflow: 'hidden' }}>
                        <Typography variant="body2" noWrap title={name}>
                            {name}
                        </Typography>
                        {phone ? (
                            <Typography variant="caption" color="textSecondary" noWrap display="block">
                                {phone}
                            </Typography>
                        ) : null}
                    </Box>
                )
            },
        },
        {
            field: 'actions',
            headerName: 'Actions',
            width: 180,
            sortable: false,
            renderCell: (params) => (
                <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                    <Tooltip title="View Details">
                        <IconButton
                            size="small"
                            color="primary"
                            onClick={() => { setDetailTab('details'); setIsEditing(false); setDetailDialog({ open: true, listing: params.row }) }}
                        >
                            <Visibility fontSize="small" />
                        </IconButton>
                    </Tooltip>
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
                    <Tooltip title="Delete">
                        <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDelete(params.row)}
                        >
                            <Delete fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Box>
            ),
        },
    ]

    const listings = data?.data?.listings || []
    const totalCount = data?.data?.pagination?.total || data?.data?.total || 0
    const pendingCount = listings.filter(l => l.status === LISTING_STATUS.PENDING_APPROVAL).length

    return (
        <Box>
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                <Box>
                    <Typography variant="h4" fontWeight={700} gutterBottom>
                        Listings
                    </Typography>
                    <Typography color="textSecondary">
                        Manage and approve vehicle listings
                    </Typography>
                </Box>
                <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
                    <TextField
                        size="small"
                        placeholder="Search brand, model, seller, phone..."
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                        sx={{ minWidth: 260 }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <Search fontSize="small" color="action" />
                                </InputAdornment>
                            ),
                        }}
                    />
                    {statusFilter === '' && pendingCount > 0 && (
                        <Chip
                            label={`${pendingCount} pending on this page`}
                            color="warning"
                            variant="outlined"
                        />
                    )}
                    <FormControl size="small" sx={{ minWidth: 200 }}>
                        <InputLabel>Status Filter</InputLabel>
                        <Select
                            value={statusFilter}
                            label="Status Filter"
                            onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
                        >
                            <MenuItem value="">All</MenuItem>
                            <MenuItem value={LISTING_STATUS.PENDING_APPROVAL}>⏳ Pending Approval</MenuItem>
                            <MenuItem value={LISTING_STATUS.APPROVED}>✅ Approved</MenuItem>
                            <MenuItem value={LISTING_STATUS.REJECTED}>❌ Rejected</MenuItem>
                            <MenuItem value={LISTING_STATUS.DRAFT}>📝 Draft</MenuItem>
                        </Select>
                    </FormControl>
                </Stack>
            </Box>

            <Paper>
                <DataGrid
                    rows={listings}
                    columns={columns}
                    getRowId={(row) => row._id}
                    paginationModel={{ page, pageSize }}
                    onPaginationModelChange={(model) => {
                        // changing the page size starts again from the first page
                        setPage(model.pageSize !== pageSize ? 0 : model.page)
                        setPageSize(model.pageSize)
                    }}
                    rowCount={totalCount}
                    paginationMode="server"
                    loading={isLoading}
                    pageSizeOptions={[10, 25, 50, 100]}
                    autoHeight
                    rowHeight={72}
                    disableRowSelectionOnClick
                    sx={{
                        border: 'none',
                        '& .MuiDataGrid-cell:focus': { outline: 'none' },
                        '& .MuiDataGrid-row:hover': { bgcolor: 'rgba(0,0,0,0.02)' },
                        '& .MuiDataGrid-columnHeader': { bgcolor: '#f8fafc', fontWeight: 600 },
                        '& .MuiDataGrid-cell': { py: 1 },
                    }}
                />
            </Paper>

            {/* ========== Detail Dialog ========== */}
            <Dialog
                open={detailDialog.open}
                onClose={() => setDetailDialog({ open: false, listing: null })}
                maxWidth="md"
                fullWidth
            >
                {detailDialog.listing && (
                    <>
                        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                                <Typography variant="h6" fontWeight={700}>
                                    {detailDialog.listing.vehicle?.brand} {detailDialog.listing.vehicle?.model}
                                </Typography>
                                <Chip
                                    label={capitalize(detailDialog.listing.status?.replace('_', ' '))}
                                    color={getStatusColor(detailDialog.listing.status)}
                                    size="small"
                                    sx={{ mt: 0.5 }}
                                />
                            </Box>
                            <IconButton onClick={() => setDetailDialog({ open: false, listing: null })}>
                                <Close />
                            </IconButton>
                        </DialogTitle>
                        <DialogContent dividers>
                            <Tabs value={detailTab} onChange={(_, v) => setDetailTab(v)} sx={{ mb: 2 }}>
                                <Tab value="details" label="Details" />
                                <Tab value="history" label="History" />
                            </Tabs>
                            {detailTab === 'history' && <ListingHistoryTab listingId={detailDialog.listing._id} />}
                            {detailTab === 'details' && isEditing && (
                                <ListingEditForm
                                    listing={detailDialog.listing}
                                    saving={updateMutation.isLoading}
                                    onCancel={() => setIsEditing(false)}
                                    onSave={(updateData) =>
                                        Object.keys(updateData).length === 0
                                            ? setIsEditing(false)
                                            : updateMutation.mutate({ id: detailDialog.listing._id, updateData })
                                    }
                                />
                            )}
                            {detailTab === 'details' && !isEditing && (
                            <Grid container spacing={3}>
                                <Grid item xs={12}>
                                    <Button size="small" startIcon={<Edit />} onClick={() => setIsEditing(true)}>Edit details</Button>
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <Typography variant="subtitle2" color="textSecondary">Vehicle Details</Typography>
                                    <Divider sx={{ my: 1 }} />
                                    <Stack spacing={1}>
                                        <Typography><strong>Category:</strong> {capitalize(detailDialog.listing.vehicle?.category || '—')}</Typography>
                                        <Typography><strong>Brand:</strong> {detailDialog.listing.vehicle?.brand}</Typography>
                                        <Typography><strong>Model:</strong> {detailDialog.listing.vehicle?.model}</Typography>
                                        <Typography><strong>Year:</strong> {detailDialog.listing.vehicle?.year}</Typography>
                                        <Typography><strong>KM Driven:</strong> {detailDialog.listing.vehicle?.kmDriven?.toLocaleString()}</Typography>
                                        <Typography><strong>Fuel Type:</strong> {capitalize(detailDialog.listing.vehicle?.fuelType || '—')}</Typography>
                                        <Typography><strong>Transmission:</strong> {capitalize(detailDialog.listing.vehicle?.transmission || '—')}</Typography>
                                        <Typography><strong>Owners:</strong> {detailDialog.listing.vehicle?.owners ?? detailDialog.listing.verification?.vahanData?.ownerNumber ?? '—'}</Typography>
                                        <Typography><strong>Registration No:</strong> <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{detailDialog.listing.vehicle?.registrationNumber || '—'}</span></Typography>
                                    </Stack>
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <Typography variant="subtitle2" color="textSecondary">Pricing & Location</Typography>
                                    <Divider sx={{ my: 1 }} />
                                    <Stack spacing={1}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Typography><strong>Asking Price:</strong></Typography>
                                            {isEditingPrice ? (
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <TextField
                                                        size="small"
                                                        type="number"
                                                        value={editedPrice}
                                                        onChange={(e) => setEditedPrice(e.target.value)}
                                                        sx={{ width: 120 }}
                                                    />
                                                    <IconButton 
                                                        size="small" 
                                                        color="success" 
                                                        onClick={() => updateMutation.mutate({ 
                                                            id: detailDialog.listing._id, 
                                                            updateData: { 'pricing.askingPrice': parseInt(editedPrice) } 
                                                        })}
                                                    >
                                                        <CheckCircle fontSize="small" />
                                                    </IconButton>
                                                    <IconButton size="small" color="error" onClick={() => setIsEditingPrice(false)}>
                                                        <Cancel fontSize="small" />
                                                    </IconButton>
                                                </Box>
                                            ) : (
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Typography>{formatCurrency(detailDialog.listing.pricing?.askingPrice)}</Typography>
                                                    <IconButton 
                                                        size="small" 
                                                        onClick={() => {
                                                            setEditedPrice(detailDialog.listing.pricing?.askingPrice || '')
                                                            setIsEditingPrice(true)
                                                        }}
                                                    >
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                </Box>
                                            )}
                                        </Box>
                                        <Typography><strong>City:</strong> {detailDialog.listing.location?.city || '—'}</Typography>
                                        <Typography><strong>State:</strong> {detailDialog.listing.location?.state || '—'}</Typography>
                                        <Typography><strong>Created:</strong> {formatDate(detailDialog.listing.createdAt)}</Typography>
                                        {detailDialog.listing.approvedAt && (
                                            <Typography><strong>Approved:</strong> {formatDate(detailDialog.listing.approvedAt)}</Typography>
                                        )}
                                    </Stack>
                                </Grid>
                                {detailDialog.listing.description && (
                                    <Grid item xs={12}>
                                        <Typography variant="subtitle2" color="textSecondary">Description</Typography>
                                        <Divider sx={{ my: 1 }} />
                                        <Typography>{detailDialog.listing.description}</Typography>
                                    </Grid>
                                )}
                                {detailDialog.listing.rejectionReason && (
                                    <Grid item xs={12}>
                                        <Alert severity="error">
                                            <strong>Rejection Reason:</strong> {detailDialog.listing.rejectionReason}
                                        </Alert>
                                    </Grid>
                                )}
                                {/* Photos */}
                                <Grid item xs={12}>
                                    <ListingPhotoManager
                                        listing={detailDialog.listing}
                                        onChanged={(listing) => {
                                            setDetailDialog((prev) => ({ ...prev, listing }))
                                            queryClient.invalidateQueries('listings')
                                            queryClient.invalidateQueries('listing-history')
                                        }}
                                    />
                                </Grid>
                                {/* Verified RTO (Vahan) Records */}
                                {detailDialog.listing.verification?.vahanVerified && detailDialog.listing.verification?.vahanData && (
                                    <Grid item xs={12}>
                                        <Typography variant="subtitle2" color="textSecondary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <VerifiedUser color="success" fontSize="small" /> 
                                            Verified RTO (Vahan) Records
                                        </Typography>
                                        <Divider sx={{ my: 1 }} />
                                        <Grid container spacing={2}>
                                            <Grid item xs={12} sm={6}>
                                                <Stack spacing={1}>
                                                    <Typography variant="body2"><strong>Owner Name (RC):</strong> {detailDialog.listing.verification.vahanData.ownerName || detailDialog.listing.verification.vahanData.owner_name || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Owner Serial No. (RC):</strong> {detailDialog.listing.verification.vahanData.ownerNumber ?? detailDialog.listing.verification.vahanData.owner_number ?? detailDialog.listing.vehicle?.owners ?? '—'}</Typography>
                                                    <Typography variant="body2"><strong>Father Name:</strong> {detailDialog.listing.verification.vahanData.fatherName || detailDialog.listing.verification.vahanData.father_name || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Registered Brand/Model:</strong> {detailDialog.listing.verification.vahanData.makerModel || detailDialog.listing.verification.vahanData.maker_model || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Maker:</strong> {detailDialog.listing.verification.vahanData.makerDescription || detailDialog.listing.verification.vahanData.maker_description || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Chassis Number:</strong> {detailDialog.listing.verification.vahanData.chassisNumber || detailDialog.listing.verification.vahanData.vehicle_chasi_number || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Engine Number:</strong> {detailDialog.listing.verification.vahanData.engineNumber || detailDialog.listing.verification.vahanData.vehicle_engine_number || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Fuel Type (RC):</strong> {detailDialog.listing.verification.vahanData.fuelType || detailDialog.listing.verification.vahanData.fuel_type || '—'}</Typography>
                                                    <Typography variant="body2"><strong>RTO Color:</strong> {detailDialog.listing.verification.vahanData.color || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Body Type:</strong> {detailDialog.listing.verification.vahanData.bodyType || detailDialog.listing.verification.vahanData.body_type || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Seat Capacity:</strong> {detailDialog.listing.verification.vahanData.seatCapacity || detailDialog.listing.verification.vahanData.seat_capacity || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Cubic Capacity:</strong> {detailDialog.listing.verification.vahanData.cubicCapacity || detailDialog.listing.verification.vahanData.cubic_capacity || '—'}</Typography>
                                                </Stack>
                                            </Grid>
                                            <Grid item xs={12} sm={6}>
                                                <Stack spacing={1}>
                                                    <Typography variant="body2"><strong>Registration Date:</strong> {detailDialog.listing.verification.vahanData.registrationDate || detailDialog.listing.verification.vahanData.registration_date || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Registered At:</strong> {detailDialog.listing.verification.vahanData.registeredAt || detailDialog.listing.verification.vahanData.registered_at || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Manufacturing Date:</strong> {detailDialog.listing.verification.vahanData.manufacturingDate || detailDialog.listing.verification.vahanData.manufacturing_date || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Fitness Valid Upto:</strong> {detailDialog.listing.verification.vahanData.fitnessUpTo || detailDialog.listing.verification.vahanData.fit_up_to || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Insurance Valid Upto:</strong> {detailDialog.listing.verification.vahanData.insuranceUpTo || detailDialog.listing.verification.vahanData.insurance_upto || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Insurance Company:</strong> {detailDialog.listing.verification.vahanData.insuranceCompany || detailDialog.listing.verification.vahanData.insurance_company || '—'}</Typography>
                                                    <Typography variant="body2"><strong>PUCC Upto:</strong> {detailDialog.listing.verification.vahanData.puccUpTo || detailDialog.listing.verification.vahanData.pucc_upto || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Tax Upto:</strong> {detailDialog.listing.verification.vahanData.taxUpTo || detailDialog.listing.verification.vahanData.tax_upto || '—'}</Typography>
                                                    <Typography variant="body2"><strong>BS Norms:</strong> {detailDialog.listing.verification.vahanData.normsType || detailDialog.listing.verification.vahanData.norms_type || '—'}</Typography>
                                                    <Typography variant="body2"><strong>RC Status:</strong> {detailDialog.listing.verification.vahanData.rcStatus || detailDialog.listing.verification.vahanData.rc_status || '—'}</Typography>
                                                    <Typography variant="body2"><strong>Financed:</strong> {detailDialog.listing.verification.vahanData.financed === true ? 'Yes' : detailDialog.listing.verification.vahanData.financed === false ? 'No' : '—'}</Typography>
                                                    <Typography variant="body2"><strong>Verified At:</strong> {formatDate(detailDialog.listing.verification.verifiedAt || detailDialog.listing.verification.vahanData.verifiedAt)}</Typography>
                                                </Stack>
                                            </Grid>
                                            {(detailDialog.listing.verification.vahanData.presentAddress || detailDialog.listing.verification.vahanData.present_address) && (
                                                <Grid item xs={12}>
                                                    <Typography variant="body2"><strong>Present Address (RC):</strong> {detailDialog.listing.verification.vahanData.presentAddress || detailDialog.listing.verification.vahanData.present_address}</Typography>
                                                </Grid>
                                            )}
                                        </Grid>
                                    </Grid>
                                )}
                                {/* Seller KYC Verification */}
                                <Grid item xs={12}>
                                    <Typography variant="subtitle2" color="textSecondary">Seller KYC Verification</Typography>
                                    <Divider sx={{ my: 1 }} />
                                    <Stack spacing={1}>
                                        <Typography variant="body2">
                                            <strong>Seller:</strong>{' '}
                                            {getUserDisplayName(detailDialog.listing.sellerId)}
                                            {getUserPhone(detailDialog.listing.sellerId)
                                                ? ` (${formatPhone(getUserPhone(detailDialog.listing.sellerId))})`
                                                : ''}
                                        </Typography>
                                        <Stack direction="row" spacing={1.5} flexWrap="wrap">
                                            {(() => {
                                                const seller = detailDialog.listing.sellerId
                                                const panDoc = seller?.sellerProfile?.kycDocuments?.pan
                                                const aadhaarDoc = seller?.sellerProfile?.kycDocuments?.aadhaar
                                                return (
                                                    <>
                                                        <Chip
                                                            icon={panDoc?.verified ? <VerifiedUser /> : <Warning />}
                                                            label={panDoc?.verified
                                                                ? `PAN Verified${panDoc?.panNumber ? ' (' + panDoc.panNumber + ')' : ''}`
                                                                : 'PAN Not Verified'}
                                                            color={panDoc?.verified ? 'success' : 'warning'}
                                                            variant="outlined"
                                                        />
                                                        <Chip
                                                            icon={aadhaarDoc?.verified ? <VerifiedUser /> : <Warning />}
                                                            label={aadhaarDoc?.verified ? 'Aadhaar Verified' : 'Aadhaar Not Verified'}
                                                            color={aadhaarDoc?.verified ? 'success' : 'warning'}
                                                            variant="outlined"
                                                        />
                                                    </>
                                                )
                                            })()}
                                        </Stack>
                                        {detailDialog.listing.sellerId?.sellerProfile?.kycDocuments?.pan?.verifiedAt && (
                                            <Typography variant="caption" color="textSecondary">
                                                PAN verified on: {formatDate(detailDialog.listing.sellerId.sellerProfile.kycDocuments.pan.verifiedAt)}
                                            </Typography>
                                        )}
                                        {detailDialog.listing.sellerId?.sellerProfile?.kycDocuments?.aadhaar?.verifiedAt && (
                                            <Typography variant="caption" color="textSecondary">
                                                Aadhaar verified on: {formatDate(detailDialog.listing.sellerId.sellerProfile.kycDocuments.aadhaar.verifiedAt)}
                                            </Typography>
                                        )}
                                    </Stack>
                                </Grid>
                            </Grid>
                            )}
                        </DialogContent>
                        {detailDialog.listing.status === LISTING_STATUS.PENDING_APPROVAL && (
                            <DialogActions sx={{ p: 2, gap: 1 }}>
                                <Button
                                    variant="contained"
                                    color="success"
                                    startIcon={<CheckCircle />}
                                    onClick={() => handleApprove(detailDialog.listing)}
                                    size="large"
                                >
                                    Approve Listing
                                </Button>
                                <Button
                                    variant="contained"
                                    color="error"
                                    startIcon={<Cancel />}
                                    onClick={() => handleReject(detailDialog.listing)}
                                    size="large"
                                >
                                    Reject Listing
                                </Button>
                            </DialogActions>
                        )}
                    </>
                )}
            </Dialog>

            {/* ========== Approve/Reject Confirmation Dialog ========== */}
            <Dialog open={actionDialog.open} onClose={() => setActionDialog({ open: false, type: null })}>
                <DialogTitle>
                    {actionDialog.type === 'approve'
                        ? 'Approve Listing'
                        : actionDialog.type === 'delete'
                            ? 'Delete Listing'
                            : 'Reject Listing'}
                </DialogTitle>
                <DialogContent sx={{ minWidth: 400 }}>
                    {selectedListing && (
                        <Alert severity="info" sx={{ mb: 2 }}>
                            <strong>{selectedListing.vehicle?.brand} {selectedListing.vehicle?.model}</strong> ({selectedListing.vehicle?.year})
                            — {formatCurrency(selectedListing.pricing?.askingPrice)}
                        </Alert>
                    )}
                    <Typography variant="body2" color="textSecondary" paragraph>
                        {actionDialog.type === 'approve'
                            ? 'This listing will become live and visible to all buyers immediately.'
                            : actionDialog.type === 'delete'
                                ? 'This will permanently delete the car listing from the app. This action cannot be undone.'
                                : 'Please provide a reason for rejection. The seller will be notified.'}
                    </Typography>
                    {actionDialog.type === 'approve' && (
                        <TextField
                            fullWidth
                            label="Approve With Price (Rupees)"
                            type="number"
                            value={editedPrice}
                            onChange={(e) => setEditedPrice(e.target.value)}
                            sx={{ mt: 2 }}
                            helperText="You can edit the seller's asking price before approving."
                        />
                    )}
                    {actionDialog.type === 'reject' && (
                        <TextField
                            fullWidth
                            multiline
                            rows={3}
                            label="Rejection Reason"
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            required
                            placeholder="e.g. Incomplete vehicle details, blurry images, etc."
                            sx={{ mt: 1 }}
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
                            deleteMutation.isLoading ||
                            (actionDialog.type === 'reject' && !rejectionReason)
                        }
                        color={actionDialog.type === 'approve' ? 'success' : 'error'}
                    >
                        {approveMutation.isLoading || rejectMutation.isLoading || deleteMutation.isLoading ? (
                            <CircularProgress size={20} />
                        ) : actionDialog.type === 'approve' ? (
                            'Approve'
                        ) : actionDialog.type === 'delete' ? (
                            'Delete'
                        ) : (
                            'Reject'
                        )}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    )
}
