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
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    CircularProgress,
    IconButton,
    Tooltip,
    Button,
    Card,
    CardContent,
    Grid,
    Avatar,
    Divider,
    InputAdornment,
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import {
    Phone,
    Email,
    CheckCircle,
    Visibility,
    DirectionsCar,
    Person,
    AccessTime,
    VerifiedUser,
    Warning,
    Assessment,
    ReceiptLong,
    AssignmentInd,
    PictureAsPdf,
    Search,
    EditNote,
} from '@mui/icons-material'
import { leadsAPI, usersAPI } from '../api/endpoints'
import { formatDate, formatCurrency, capitalize, getLeadPartyName, getLeadPartyPhone, formatPhone } from '../utils/helpers'
import { useUIStore } from '../store'
import LeadRemarkDialog from './leads/LeadRemarkDialog'
import LeadResponseChip from './leads/LeadResponseChip'
import LeadResponseHistory from './leads/LeadResponseHistory'
import { PARTY_RESPONSES, RESPONSE_PARTIES } from './leads/responseStatus'

const LEAD_STATUS = {
    NEW: 'new',
    CONTACTED: 'contacted',
    CLOSED: 'closed',
}

const getStatusColor = (status) => {
    switch (status) {
        case LEAD_STATUS.NEW:
            return 'warning'
        case LEAD_STATUS.CONTACTED:
            return 'success'
        case LEAD_STATUS.CLOSED:
            return 'default'
        default:
            return 'default'
    }
}

const getPanStatusProps = (status) => {
    switch (status) {
        case 'verified':
            return { label: 'Verified', color: 'success', icon: <VerifiedUser sx={{ fontSize: 14 }} /> }
        case 'failed':
            return { label: 'Failed', color: 'error', icon: <Warning sx={{ fontSize: 14 }} /> }
        case 'pending':
            return { label: 'Pending', color: 'warning', icon: null }
        case 'skipped':
            return { label: 'Skipped', color: 'default', icon: null }
        default:
            return { label: 'Pending', color: 'warning', icon: null }
    }
}

export default function Leads() {
    const queryClient = useQueryClient()
    const { showSnackbar } = useUIStore()

    const [page, setPage] = useState(0)
    const [pageSize, setPageSize] = useState(10)
    const [statusFilter, setStatusFilter] = useState('')
    const [buyerResponseFilter, setBuyerResponseFilter] = useState('')
    const [sellerResponseFilter, setSellerResponseFilter] = useState('')
    const [search, setSearch] = useState('')
    const [selectedLead, setSelectedLead] = useState(null)
    const [detailDialogOpen, setDetailDialogOpen] = useState(false)
    const [statusDialogOpen, setStatusDialogOpen] = useState(false)
    const [panDialogOpen, setPanDialogOpen] = useState(false)
    const [manualPan, setManualPan] = useState('')
    const [newStatus, setNewStatus] = useState('')
    const [statusNotes, setStatusNotes] = useState('')
    const [remarkLead, setRemarkLead] = useState(null)

    const { data, isLoading } = useQuery(
        ['leads', page + 1, pageSize, statusFilter, buyerResponseFilter, sellerResponseFilter, search],
        () => leadsAPI.getAll({
            status: statusFilter || undefined,
            buyerResponse: buyerResponseFilter || undefined,
            sellerResponse: sellerResponseFilter || undefined,
            search: search.trim() || undefined,
            page: page + 1,
            limit: pageSize,
        }),
        { keepPreviousData: true }
    )

    const updateStatusMutation = useMutation(
        ({ id, status, notes }) => leadsAPI.updateStatus(id, { status, notes }),
        {
            onSuccess: () => {
                showSnackbar('Lead status updated successfully', 'success')
                queryClient.invalidateQueries('leads')
                setStatusDialogOpen(false)
                setNewStatus('')
                setStatusNotes('')
            },
            onError: (error) => {
                showSnackbar(error.message || 'Failed to update lead status', 'error')
            },
        }
    )

    const fetchCibilMutation = useMutation(
        ({ userId, pan }) => usersAPI.fetchCibil(userId, { pan }),
        {
            onSuccess: (data) => {
                showSnackbar(`CIBIL Report fetched! Score: ${data.data.score}`, 'success')
                queryClient.invalidateQueries('leads')
                queryClient.invalidateQueries(['cibil', selectedLead?.buyerId?._id])
                setPanDialogOpen(false)
                setManualPan('')
            },
            onError: (error) => {
                showSnackbar(error.message || 'Failed to fetch CIBIL report', 'error')
            },
        }
    )

    const generateCibilPdfMutation = useMutation(
        ({ userId, pan }) => usersAPI.generateCibilPdf(userId, { pan }),
        {
            onSuccess: (data) => {
                showSnackbar('CIBIL PDF generated successfully', 'success')
                if (data.data.pdfUrl) {
                    window.open(data.data.pdfUrl, '_blank')
                }
                queryClient.invalidateQueries(['cibil', selectedLead?.buyerId?._id])
            },
            onError: (error) => {
                showSnackbar(error.message || 'Failed to generate CIBIL PDF', 'error')
            },
        }
    )

    const { data: cibilData, isLoading: isCibilLoading } = useQuery(
        ['cibil', selectedLead?.buyerId?._id],
        () => usersAPI.getCibil(selectedLead.buyerId._id),
        {
            enabled: !!selectedLead?.buyerId?._id && detailDialogOpen,
            retry: false,
        }
    )

    const handleFetchCibil = (userId, panFromProfile) => {
        if (panFromProfile && panFromProfile.length === 10) {
            fetchCibilMutation.mutate({ userId })
        } else {
            setPanDialogOpen(true)
        }
    }

    const handleConfirmManualPan = () => {
        if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i.test(manualPan)) {
            showSnackbar('Please enter a valid 10-digit PAN', 'error')
            return
        }
        fetchCibilMutation.mutate({
            userId: selectedLead?.buyerId?._id,
            pan: manualPan
        })
    }

    const handleViewDetail = (lead) => {
        setSelectedLead(lead)
        setDetailDialogOpen(true)
    }

    const handleOpenStatusDialog = (lead) => {
        setSelectedLead(lead)
        setNewStatus(lead.status)
        setStatusDialogOpen(true)
    }

    const handleUpdateStatus = () => {
        if (!newStatus) return
        updateStatusMutation.mutate({
            id: selectedLead._id,
            status: newStatus,
            notes: statusNotes,
        })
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
            field: 'buyer',
            headerName: 'Buyer',
            flex: 1.2,
            minWidth: 200,
            renderCell: (params) => {
                const name = getLeadPartyName(params.row.buyerId, params.row)
                const phone = formatPhone(getLeadPartyPhone(params.row.buyerId, params.row))
                return (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%', minWidth: 0, pr: 1 }}>
                    <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', flexShrink: 0 }}>
                        {name?.charAt(0) || 'B'}
                    </Avatar>
                    <Box sx={{ minWidth: 0, overflow: 'hidden' }}>
                        <Typography
                            variant="body2"
                            fontWeight={500}
                            noWrap
                            title={name}
                        >
                            {name}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" noWrap display="block">
                            {phone}
                        </Typography>
                    </Box>
                </Box>
                )
            },
        },
        {
            field: 'vehicle',
            headerName: 'Vehicle',
            flex: 1.1,
            minWidth: 180,
            renderCell: (params) => {
                const listing = params.row.listingId
                const vehicleName = `${listing?.vehicle?.brand || ''} ${listing?.vehicle?.model || ''}`.trim()
                return (
                    <Box sx={{ width: '100%', minWidth: 0, overflow: 'hidden', pr: 1 }}>
                        <Typography
                            variant="body2"
                            fontWeight={500}
                            noWrap
                            title={vehicleName || 'N/A'}
                        >
                            {vehicleName || 'N/A'}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" noWrap display="block">
                            {formatCurrency(listing?.pricing?.askingPrice)}
                        </Typography>
                    </Box>
                )
            },
        },
        {
            field: 'seller',
            headerName: 'Seller',
            flex: 1.2,
            minWidth: 200,
            renderCell: (params) => {
                const name = getLeadPartyName(params.row.sellerId, params.row)
                const phone = formatPhone(getLeadPartyPhone(params.row.sellerId, params.row))
                return (
                <Box sx={{ width: '100%', minWidth: 0, overflow: 'hidden', pr: 1 }}>
                    <Typography
                        variant="body2"
                        fontWeight={500}
                        noWrap
                        title={name}
                    >
                        {name}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" noWrap display="block">
                        {phone}
                    </Typography>
                </Box>
                )
            },
        },
        {
            field: 'type',
            headerName: 'Type',
            width: 120,
            renderCell: (params) => (
                <Chip
                    label={capitalize(params.value?.replace('_', ' ') || 'N/A')}
                    size="small"
                    variant="outlined"
                    sx={{ fontWeight: 500, borderRadius: '6px', bgcolor: 'rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.1)' }}
                />
            ),
        },
        {
            field: 'status',
            headerName: 'Status',
            width: 120,
            renderCell: (params) => (
                <Chip
                    label={capitalize(params.value)}
                    color={getStatusColor(params.value)}
                    size="small"
                    variant="outlined"
                    sx={{ fontWeight: 600, borderRadius: '6px', textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.5px' }}
                />
            ),
        },
        ...Object.entries(RESPONSE_PARTIES).map(([party, { field, label }]) => ({
            field,
            headerName: `${label} response`,
            width: 170,
            sortable: false,
            renderCell: (params) => <LeadResponseChip lead={params.row} party={party} />,
        })),
        {
            field: 'remark',
            headerName: 'Remark',
            width: 170,
            sortable: false,
            renderCell: (params) => {
                const text = params.row.remark?.text
                if (!text) {
                    return <Typography variant="body2" color="textSecondary">—</Typography>
                }
                return (
                    <Tooltip title={<span style={{ whiteSpace: 'pre-wrap' }}>{text}</span>}>
                        <Typography variant="body2" noWrap sx={{ width: '100%' }}>{text}</Typography>
                    </Tooltip>
                )
            },
        },
        {
            field: 'createdAt',
            headerName: 'Created',
            width: 130,
            renderCell: (params) => formatDate(params.value),
        },
        {
            field: 'panVerification',
            headerName: 'PAN Status',
            width: 130,
            renderCell: (params) => {
                const panStatus = params.row.panVerification?.status || 'pending'
                const props = getPanStatusProps(panStatus)
                return (
                    <Chip
                        label={props.label}
                        color={props.color}
                        size="small"
                        icon={props.icon}
                        variant="outlined"
                        sx={{ fontWeight: 500, borderRadius: '6px' }}
                    />
                )
            },
        },
        {
            field: 'actions',
            headerName: 'Actions',
            width: 120,
            sortable: false,
            renderCell: (params) => (
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="View Details">
                        <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleViewDetail(params.row)}
                        >
                            <Visibility fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title={params.row.remark?.text ? 'Update remark' : 'Add remark'}>
                        <IconButton
                            size="small"
                            color={params.row.remark?.text ? 'secondary' : 'default'}
                            onClick={() => setRemarkLead(params.row)}
                        >
                            <EditNote fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Update Status">
                        <IconButton
                            size="small"
                            color="success"
                            onClick={() => handleOpenStatusDialog(params.row)}
                        >
                            <CheckCircle fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Check CIBIL Score">
                        <IconButton
                            size="small"
                            color="warning"
                            onClick={() => {
                                setSelectedLead(params.row)
                                handleFetchCibil(params.row.buyerId?._id, params.row.buyerId?.sellerProfile?.kycDocuments?.pan?.panNumber)
                            }}
                            disabled={fetchCibilMutation.isLoading && selectedLead?.buyerId?._id === params.row.buyerId?._id}
                        >
                            {fetchCibilMutation.isLoading && selectedLead?.buyerId?._id === params.row.buyerId?._id ? (
                                <CircularProgress size={16} color="inherit" />
                            ) : (
                                <Assessment fontSize="small" />
                            )}
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Download CIBIL PDF">
                        <IconButton
                            size="small"
                            color="info"
                            onClick={() => {
                                setSelectedLead(params.row)
                                const pan = params.row.buyerId?.sellerProfile?.kycDocuments?.pan?.panNumber
                                generateCibilPdfMutation.mutate({ userId: params.row.buyerId?._id, pan })
                            }}
                            disabled={generateCibilPdfMutation.isLoading && selectedLead?.buyerId?._id === params.row.buyerId?._id}
                        >
                            {generateCibilPdfMutation.isLoading && selectedLead?.buyerId?._id === params.row.buyerId?._id ? (
                                <CircularProgress size={16} color="inherit" />
                            ) : (
                                <PictureAsPdf fontSize="small" />
                            )}
                        </IconButton>
                    </Tooltip>
                </Box>
            ),
        },
    ]

    return (
        <Box>
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                <Box>
                    <Typography variant="h4" fontWeight={700} gutterBottom>
                        Leads & Callbacks
                    </Typography>
                    <Typography color="textSecondary">
                        Manage buyer callback requests and interests
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                    <TextField
                        size="small"
                        placeholder="Search buyer, seller, vehicle, phone..."
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                        sx={{ minWidth: 280 }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <Search fontSize="small" color="action" />
                                </InputAdornment>
                            ),
                        }}
                    />
                    <FormControl size="small" sx={{ minWidth: 180 }}>
                        <InputLabel>Status Filter</InputLabel>
                        <Select
                            value={statusFilter}
                            label="Status Filter"
                            onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
                        >
                            <MenuItem value="">All</MenuItem>
                            <MenuItem value={LEAD_STATUS.NEW}>New</MenuItem>
                            <MenuItem value={LEAD_STATUS.CONTACTED}>Contacted</MenuItem>
                            <MenuItem value={LEAD_STATUS.CLOSED}>Closed</MenuItem>
                        </Select>
                    </FormControl>
                    {[
                        ['Buyer Response', buyerResponseFilter, setBuyerResponseFilter],
                        ['Seller Response', sellerResponseFilter, setSellerResponseFilter],
                    ].map(([label, value, setValue]) => (
                        <FormControl key={label} size="small" sx={{ minWidth: 170 }}>
                            <InputLabel>{label}</InputLabel>
                            <Select
                                value={value}
                                label={label}
                                onChange={(e) => { setValue(e.target.value); setPage(0); }}
                            >
                                <MenuItem value="">All</MenuItem>
                                {PARTY_RESPONSES.map((r) => <MenuItem key={r.value} value={r.value}>{r.label}</MenuItem>)}
                                <MenuItem value="none">Not marked</MenuItem>
                            </Select>
                        </FormControl>
                    ))}
                </Box>
            </Box>

            {/* Stats Cards */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={4}>
                    <Card>
                        <CardContent sx={{ py: 2 }}>
                            <Typography color="warning.main" fontWeight={600}>
                                New Leads
                            </Typography>
                            <Typography variant="h4" fontWeight={700}>
                                {data?.data?.leads?.filter(l => l.status === 'new').length || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={4}>
                    <Card>
                        <CardContent sx={{ py: 2 }}>
                            <Typography color="success.main" fontWeight={600}>
                                Contacted
                            </Typography>
                            <Typography variant="h4" fontWeight={700}>
                                {data?.data?.leads?.filter(l => l.status === 'contacted').length || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={4}>
                    <Card>
                        <CardContent sx={{ py: 2 }}>
                            <Typography color="textSecondary" fontWeight={600}>
                                Total Leads
                            </Typography>
                            <Typography variant="h4" fontWeight={700}>
                                {data?.data?.pagination?.total || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            <Paper sx={{ p: 0 }}>
                <DataGrid
                    rows={data?.data?.leads || []}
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
                    rowHeight={72}
                    disableRowSelectionOnClick
                    sx={{
                        '& .MuiDataGrid-cell:focus': {
                            outline: 'none',
                        },
                        '& .MuiDataGrid-cell': {
                            display: 'flex',
                            alignItems: 'center',
                            overflow: 'hidden',
                        },
                        '& .MuiDataGrid-cellContent': {
                            overflow: 'hidden',
                            width: '100%',
                        },
                        '& .MuiDataGrid-row': {
                            minHeight: '65px !important',
                        },
                    }}
                />
            </Paper>

            {/* Lead Detail Dialog */}
            <Dialog
                open={detailDialogOpen}
                onClose={() => setDetailDialogOpen(false)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle sx={{ pb: 1 }}>
                    Lead Details
                </DialogTitle>
                <DialogContent>
                    {selectedLead && (
                        <Box sx={{ pt: 1 }}>
                            {/* Buyer Info */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                                <Avatar sx={{ width: 48, height: 48, bgcolor: 'primary.main' }}>
                                    <Person />
                                </Avatar>
                                <Box>
                                    <Typography fontWeight={600}>
                                        {selectedLead.buyerId?.profile?.name || 'Buyer'}
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                            <Phone fontSize="small" color="action" />
                                            <Typography variant="body2">
                                                {selectedLead.buyerId?.phone}
                                            </Typography>
                                        </Box>
                                        {selectedLead.buyerId?.email && (
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                <Email fontSize="small" color="action" />
                                                <Typography variant="body2">
                                                    {selectedLead.buyerId?.email}
                                                </Typography>
                                            </Box>
                                        )}
                                    </Box>
                                </Box>
                            </Box>

                            <Divider sx={{ my: 2 }} />

                            {/* Vehicle Info */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                                <Avatar sx={{ width: 48, height: 48, bgcolor: 'secondary.main' }}>
                                    <DirectionsCar />
                                </Avatar>
                                <Box>
                                    <Typography fontWeight={600}>
                                        {selectedLead.listingId?.vehicle?.brand} {selectedLead.listingId?.vehicle?.model}
                                    </Typography>
                                    <Typography variant="body2" color="textSecondary">
                                        {formatCurrency(selectedLead.listingId?.pricing?.askingPrice)} •{' '}
                                        {selectedLead.listingId?.vehicle?.year}
                                    </Typography>
                                </Box>
                            </Box>

                            <Divider sx={{ my: 2 }} />

                            {/* Status & Time */}
                            <Grid container spacing={2}>
                                <Grid item xs={6}>
                                    <Typography variant="caption" color="textSecondary">
                                        Status
                                    </Typography>
                                    <Box sx={{ mt: 0.5 }}>
                                        <Chip
                                            label={capitalize(selectedLead.status)}
                                            color={getStatusColor(selectedLead.status)}
                                            size="small"
                                        />
                                    </Box>
                                </Grid>
                                <Grid item xs={6}>
                                    <Typography variant="caption" color="textSecondary">
                                        Request Type
                                    </Typography>
                                    <Typography fontWeight={500} sx={{ mt: 0.5 }}>
                                        {capitalize(selectedLead.type?.replace('_', ' '))}
                                    </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                    <Typography variant="caption" color="textSecondary">
                                        Created
                                    </Typography>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                                        <AccessTime fontSize="small" color="action" />
                                        <Typography variant="body2">
                                            {formatDate(selectedLead.createdAt)}
                                        </Typography>
                                    </Box>
                                </Grid>
                                <Grid item xs={6}>
                                    <Typography variant="caption" color="textSecondary">
                                        Seller
                                    </Typography>
                                    <Typography fontWeight={500} sx={{ mt: 0.5 }}>
                                        {selectedLead.sellerId?.profile?.name || 'N/A'}
                                    </Typography>
                                    {selectedLead.sellerId?.phone && (
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                                            <Phone fontSize="small" color="action" />
                                            <Typography variant="body2">
                                                {selectedLead.sellerId.phone.startsWith('+')
                                                    ? selectedLead.sellerId.phone
                                                    : `+91 ${selectedLead.sellerId.phone}`}
                                            </Typography>
                                        </Box>
                                    )}
                                </Grid>
                            </Grid>

                            {/* PAN Verification Details */}
                            {selectedLead.panVerification && (
                                <>
                                    <Divider sx={{ my: 2 }} />
                                    <Typography variant="caption" color="textSecondary" fontWeight={600}>
                                        PAN Verification
                                    </Typography>
                                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                                        <Grid item xs={6}>
                                            <Typography variant="caption" color="textSecondary">
                                                Status
                                            </Typography>
                                            <Box sx={{ mt: 0.5 }}>
                                                {(() => {
                                                    const props = getPanStatusProps(selectedLead.panVerification?.status)
                                                    return (
                                                        <Chip
                                                            label={props.label}
                                                            color={props.color}
                                                            size="small"
                                                            icon={props.icon}
                                                        />
                                                    )
                                                })()}
                                            </Box>
                                        </Grid>
                                        {selectedLead.panVerification?.holderName && (
                                            <Grid item xs={6}>
                                                <Typography variant="caption" color="textSecondary">
                                                    PAN Holder
                                                </Typography>
                                                <Typography fontWeight={500} sx={{ mt: 0.5 }}>
                                                    {selectedLead.panVerification.holderName}
                                                </Typography>
                                            </Grid>
                                        )}
                                        {selectedLead.panVerification?.panLast4 && (
                                            <Grid item xs={6}>
                                                <Typography variant="caption" color="textSecondary">
                                                    PAN (Last 4)
                                                </Typography>
                                                <Typography fontWeight={500} sx={{ mt: 0.5, fontFamily: 'monospace' }}>
                                                    XXXXXX{selectedLead.panVerification.panLast4}
                                                </Typography>
                                            </Grid>
                                        )}
                                        {selectedLead.panVerification?.verifiedAt && (
                                            <Grid item xs={6}>
                                                <Typography variant="caption" color="textSecondary">
                                                    Verified At
                                                </Typography>
                                                <Typography variant="body2" sx={{ mt: 0.5 }}>
                                                    {formatDate(selectedLead.panVerification.verifiedAt)}
                                                </Typography>
                                            </Grid>
                                        )}
                                    </Grid>
                                </>
                            )}

                            <Divider sx={{ my: 2 }} />
                            <Grid container spacing={2}>
                                {Object.entries(RESPONSE_PARTIES).map(([party, { label }]) => (
                                    <Grid item xs={12} sm={6} key={party}>
                                        <Typography variant="caption" color="textSecondary" fontWeight={600} display="block" sx={{ mb: 0.5 }}>
                                            {label} response
                                        </Typography>
                                        <LeadResponseChip
                                            lead={selectedLead}
                                            party={party}
                                            onChanged={(field, mark) => setSelectedLead((prev) => (prev ? { ...prev, [field]: mark } : prev))}
                                        />
                                        <LeadResponseHistory leadId={selectedLead._id} party={party} />
                                    </Grid>
                                ))}
                            </Grid>

                            <Divider sx={{ my: 2 }} />
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Typography variant="caption" color="textSecondary" fontWeight={600}>
                                    Remark
                                </Typography>
                                <Button size="small" startIcon={<EditNote />} onClick={() => setRemarkLead(selectedLead)}>
                                    {selectedLead.remark?.text ? 'Update' : 'Add'}
                                </Button>
                            </Box>
                            <Typography sx={{ mt: 0.5, p: 1.5, bgcolor: 'grey.50', borderRadius: 1, whiteSpace: 'pre-wrap' }} color={selectedLead.remark?.text ? 'textPrimary' : 'textSecondary'}>
                                {selectedLead.remark?.text || 'No remark yet'}
                            </Typography>

                            {selectedLead.message && (
                                <>
                                    <Divider sx={{ my: 2 }} />
                                    <Typography variant="caption" color="textSecondary">
                                        Message from Buyer
                                    </Typography>
                                    <Typography sx={{ mt: 0.5, p: 1.5, bgcolor: 'grey.50', borderRadius: 1 }}>
                                        {selectedLead.message}
                                    </Typography>
                                </>
                            )}

                            {/* Seller KYC Verification */}
                            <Divider sx={{ my: 2 }} />
                            <Typography variant="caption" color="textSecondary" fontWeight={600}>
                                Seller KYC Verification
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                                {(() => {
                                    const seller = selectedLead.sellerId
                                    const panDoc = seller?.sellerProfile?.kycDocuments?.pan
                                    const aadhaarDoc = seller?.sellerProfile?.kycDocuments?.aadhaar
                                    return (
                                        <>
                                            <Chip
                                                icon={panDoc?.verified ? <VerifiedUser sx={{ fontSize: 16 }} /> : <Warning sx={{ fontSize: 16 }} />}
                                                label={panDoc?.verified ? 'PAN Verified' : 'PAN Not Verified'}
                                                color={panDoc?.verified ? 'success' : 'warning'}
                                                variant="outlined"
                                                size="small"
                                            />
                                            <Chip
                                                icon={aadhaarDoc?.verified ? <VerifiedUser sx={{ fontSize: 16 }} /> : <Warning sx={{ fontSize: 16 }} />}
                                                label={aadhaarDoc?.verified ? 'Aadhaar Verified' : 'Aadhaar Not Verified'}
                                                color={aadhaarDoc?.verified ? 'success' : 'warning'}
                                                variant="outlined"
                                                size="small"
                                            />
                                        </>
                                    )
                                })()}
                            </Box>

                            {/* Buyer PAN from User Profile */}
                            {selectedLead.buyerId?.buyerProfile?.panVerification && (
                                <>
                                    <Divider sx={{ my: 2 }} />
                                    <Typography variant="caption" color="textSecondary" fontWeight={600}>
                                        Buyer PAN (User Profile)
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 1, mt: 1, alignItems: 'center' }}>
                                        <Chip
                                            icon={selectedLead.buyerId.buyerProfile.panVerification.verified ? <VerifiedUser sx={{ fontSize: 16 }} /> : <Warning sx={{ fontSize: 16 }} />}
                                            label={selectedLead.buyerId.buyerProfile.panVerification.verified ? 'PAN Verified' : 'PAN Not Verified'}
                                            color={selectedLead.buyerId.buyerProfile.panVerification.verified ? 'success' : 'warning'}
                                            variant="outlined"
                                            size="small"
                                        />
                                        {selectedLead.buyerId.buyerProfile.panVerification.holderName && (
                                            <Typography variant="body2" color="textSecondary">
                                                {selectedLead.buyerId.buyerProfile.panVerification.holderName}
                                            </Typography>
                                        )}
                                    </Box>
                                </>
                            )}

                            {/* CIBIL Score & Report */}
                            <Divider sx={{ my: 2 }} />
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <AssignmentInd sx={{ fontSize: 16, color: 'text.secondary' }} />
                                    <Typography variant="caption" color="textSecondary" fontWeight={600}>
                                        CIBIL Credit Report
                                    </Typography>
                                </Box>
                                {!cibilData?.data?.report && (
                                    <Button
                                        size="small"
                                        startIcon={<Assessment fontSize="small" />}
                                        onClick={() => handleFetchCibil(selectedLead.buyerId?._id, selectedLead.buyerId?.sellerProfile?.kycDocuments?.pan?.panNumber)}
                                        disabled={fetchCibilMutation.isLoading}
                                    >
                                        Check Now
                                    </Button>
                                )}
                            </Box>

                            {isCibilLoading ? (
                                <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                                    <CircularProgress size={24} />
                                </Box>
                            ) : cibilData?.data?.report ? (
                                <Box sx={{ bgcolor: 'rgba(255, 152, 0, 0.04)', p: 1.5, borderRadius: 1, border: '1px solid rgba(255, 152, 0, 0.1)' }}>
                                    <Grid container spacing={2}>
                                        <Grid item xs={4}>
                                            <Typography variant="caption" color="textSecondary">Score</Typography>
                                            <Typography variant="h6" color="warning.dark" fontWeight={700}>
                                                {cibilData.data.report.creditScore}
                                            </Typography>
                                        </Grid>
                                        <Grid item xs={8}>
                                            <Typography variant="caption" color="textSecondary">Fetched On</Typography>
                                            <Typography variant="body2" fontWeight={500}>
                                                {formatDate(cibilData.data.report.fetchedAt)}
                                            </Typography>
                                        </Grid>
                                    </Grid>

                                    <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                                        <Button
                                            variant="outlined"
                                            size="small"
                                            color="info"
                                            startIcon={<PictureAsPdf fontSize="small" />}
                                            onClick={() => {
                                                const pan = selectedLead.buyerId?.sellerProfile?.kycDocuments?.pan?.panNumber
                                                generateCibilPdfMutation.mutate({ userId: selectedLead.buyerId?._id, pan })
                                            }}
                                            disabled={generateCibilPdfMutation.isLoading}
                                        >
                                            {generateCibilPdfMutation.isLoading ? 'Generating...' : 'Generate/Download PDF'}
                                        </Button>
                                        {cibilData.data.report.pdfUrl && (
                                            <Button
                                                variant="text"
                                                size="small"
                                                color="primary"
                                                onClick={() => window.open(cibilData.data.report.pdfUrl, '_blank')}
                                            >
                                                View Saved PDF
                                            </Button>
                                        )}
                                    </Box>

                                    <Divider sx={{ my: 1.5, borderStyle: 'dashed' }} />

                                    <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block' }}>
                                        Report Summary
                                    </Typography>

                                    <Grid container spacing={1}>
                                        <Grid item xs={6}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <ReceiptLong sx={{ fontSize: 16, color: 'text.secondary' }} />
                                                <Typography variant="body2">
                                                    {cibilData.data.report.reportData?.[0]?.accounts?.length || 0} Accounts
                                                </Typography>
                                            </Box>
                                        </Grid>
                                        <Grid item xs={6}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <AccessTime sx={{ fontSize: 16, color: 'text.secondary' }} />
                                                <Typography variant="body2">
                                                    {cibilData.data.report.reportData?.[0]?.enquiries?.length || 0} Enquiries
                                                </Typography>
                                            </Box>
                                        </Grid>
                                    </Grid>

                                    {cibilData.data.report.reportData?.[0]?.accounts?.length > 0 && (
                                        <Box sx={{ mt: 1.5 }}>
                                            <Typography variant="caption" color="textSecondary">Latest Account</Typography>
                                            <Typography variant="body2" noWrap>
                                                {cibilData.data.report.reportData[0].accounts[0].memberShortName} - {formatCurrency(cibilData.data.report.reportData[0].accounts[0].currentBalance)} bal
                                            </Typography>
                                        </Box>
                                    )}
                                </Box>
                            ) : (
                                <Typography variant="body2" color="textSecondary" sx={{ fontStyle: 'italic', textAlign: 'center', py: 1 }}>
                                    No credit report available for this user.
                                </Typography>
                            )}
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDetailDialogOpen(false)}>
                        Close
                    </Button>
                    <Button
                        variant="contained"
                        onClick={() => {
                            setDetailDialogOpen(false)
                            handleOpenStatusDialog(selectedLead)
                        }}
                    >
                        Update Status
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Update Status Dialog */}
            <Dialog
                open={statusDialogOpen}
                onClose={() => setStatusDialogOpen(false)}
            >
                <DialogTitle>Update Lead Status</DialogTitle>
                <DialogContent sx={{ minWidth: 400 }}>
                    <FormControl fullWidth sx={{ mt: 2, mb: 2 }}>
                        <InputLabel>Status</InputLabel>
                        <Select
                            value={newStatus}
                            label="Status"
                            onChange={(e) => setNewStatus(e.target.value)}
                        >
                            <MenuItem value="new">New</MenuItem>
                            <MenuItem value="contacted">Contacted</MenuItem>
                            <MenuItem value="closed">Closed</MenuItem>
                        </Select>
                    </FormControl>
                    <TextField
                        fullWidth
                        multiline
                        rows={3}
                        label="Remark (optional)"
                        value={statusNotes}
                        onChange={(e) => setStatusNotes(e.target.value)}
                        placeholder="Saved as this lead's remark (the previous remark stays in history)"
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setStatusDialogOpen(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleUpdateStatus}
                        disabled={updateStatusMutation.isLoading || !newStatus}
                    >
                        {updateStatusMutation.isLoading ? (
                            <CircularProgress size={20} />
                        ) : (
                            'Update'
                        )}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Manual PAN Input Dialog */}
            <Dialog
                open={panDialogOpen}
                onClose={() => setPanDialogOpen(false)}
            >
                <DialogTitle>Enter PAN Number</DialogTitle>
                <DialogContent sx={{ minWidth: 350 }}>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 2, mt: 1 }}>
                        The full PAN number is not available in the user's profile. Please enter it manually to fetch the CIBIL report.
                    </Typography>
                    <TextField
                        fullWidth
                        label="PAN Card Number"
                        value={manualPan}
                        onChange={(e) => setManualPan(e.target.value.toUpperCase())}
                        placeholder="ABCDE1234F"
                        inputProps={{ maxLength: 10, style: { textTransform: 'uppercase' } }}
                        autoFocus
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setPanDialogOpen(false)}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={handleConfirmManualPan}
                        disabled={fetchCibilMutation.isLoading || manualPan.length !== 10}
                    >
                        {fetchCibilMutation.isLoading ? <CircularProgress size={20} /> : 'Fetch Report'}
                    </Button>
                </DialogActions>
            </Dialog>
            <LeadRemarkDialog
                open={!!remarkLead}
                lead={remarkLead}
                onClose={() => setRemarkLead(null)}
                onSaved={({ remark }) => setSelectedLead((prev) => (prev && prev._id === remarkLead?._id ? { ...prev, remark } : prev))}
            />
        </Box>
    )
}
