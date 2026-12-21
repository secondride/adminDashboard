import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import {
    Box, Typography, Paper, Grid, TextField, MenuItem, Button, Checkbox, FormControlLabel,
    Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress, Alert, Chip, Stack, Divider, Tabs, Tab,
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import { CreditScore, PictureAsPdf, ContentCopy, Download } from '@mui/icons-material'
import { cibilAPI } from '../api/endpoints'
import { useUIStore } from '../store'
import { formatDateTime } from '../utils/helpers'
import ReportView from './ReportView'

const EMPTY = { name: '', mobile: '', pan: '', gender: 'male', consent: false }
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/
const NAME_RE = /^[A-Za-z][A-Za-z .'-]{1,99}$/

const normMobile = (m) => {
    let v = (m || '').replace(/[\s-]/g, '')
    if (v.startsWith('+91')) v = v.slice(3)
    else if (v.length === 12 && v.startsWith('91')) v = v.slice(2)
    return v
}

const validate = (f) => ({
    name: !NAME_RE.test(f.name.trim()) ? 'Enter the full name (letters only)' : '',
    mobile: !/^[6-9]\d{9}$/.test(normMobile(f.mobile)) ? 'Enter a 10-digit mobile number' : '',
    pan: !PAN_RE.test(f.pan.trim().toUpperCase()) ? 'PAN format: ABCDE1234F' : '',
})

// Standard CIBIL bands: 750+ excellent, 700-749 good, 650-699 fair, below 650 poor
const scoreBand = (s) => {
    const n = Number(s)
    if (!n) return { label: 'No score', color: 'default' }
    if (n >= 750) return { label: 'Excellent', color: 'success' }
    if (n >= 700) return { label: 'Good', color: 'success' }
    if (n >= 650) return { label: 'Fair', color: 'warning' }
    return { label: 'Poor', color: 'error' }
}

const download = (filename, text) => {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
}

export default function Cibil() {
    const queryClient = useQueryClient()
    const { showSnackbar } = useUIStore()

    const [form, setForm] = useState(EMPTY)
    const [touched, setTouched] = useState(false)
    const [result, setResult] = useState(null) // { id, score, fetchedAt, response, pdfUrl, subject }
    const [confirm, setConfirm] = useState(null) // 'run' | 'pdf'
    const [view, setView] = useState('readable') // 'readable' | 'json'
    const [page, setPage] = useState(0)
    const [pageSize, setPageSize] = useState(10)

    const errors = validate(form)
    const formValid = !errors.name && !errors.mobile && !errors.pan && form.consent
    const payload = () => ({
        name: form.name.trim(),
        mobile: normMobile(form.mobile),
        pan: form.pan.trim().toUpperCase(),
        gender: form.gender,
        consent: form.consent,
    })

    const { data: list, isLoading: listLoading } = useQuery(
        ['cibil-checks', page + 1, pageSize],
        () => cibilAPI.list({ page: page + 1, limit: pageSize }),
        { keepPreviousData: true }
    )

    const runMutation = useMutation(() => cibilAPI.run(payload()), {
        onSuccess: (res) => {
            const d = res.data
            setResult({
                id: d.id,
                score: d.score,
                fetchedAt: d.fetchedAt,
                response: d.response,
                pdfUrl: null,
                subject: { name: form.name.trim(), panMasked: null, mobileMasked: null },
            })
            showSnackbar(`CIBIL check complete. Score: ${d.score}`, 'success')
            queryClient.invalidateQueries('cibil-checks')
        },
        onError: (e) => showSnackbar(e?.message || 'CIBIL check failed', 'error'),
    })

    const pdfMutation = useMutation(() => cibilAPI.getPdf(result.id, payload()), {
        onSuccess: (res) => {
            const pdfUrl = res.data.pdfUrl
            setResult((r) => ({ ...r, pdfUrl }))
            queryClient.invalidateQueries('cibil-checks')
            window.open(pdfUrl, '_blank', 'noopener')
        },
        onError: (e) => showSnackbar(e?.message || 'Could not generate PDF', 'error'),
    })

    const openSaved = async (id) => {
        try {
            const res = await cibilAPI.get(id)
            const c = res.data.check
            setResult({ id: c._id, score: c.creditScore, fetchedAt: c.fetchedAt, response: c.reportData, pdfUrl: c.pdfUrl || null, subject: c.subject })
            window.scrollTo({ top: 0, behavior: 'smooth' })
        } catch (e) {
            showSnackbar(e?.message || 'Could not open this check', 'error')
        }
    }

    const set = (k) => (e) => setForm({ ...form, [k]: k === 'consent' ? e.target.checked : e.target.value })
    const onRun = () => {
        setTouched(true)
        if (formValid) setConfirm('run')
    }
    const onPdf = () => {
        if (result.pdfUrl) return window.open(result.pdfUrl, '_blank', 'noopener')
        setTouched(true)
        if (!formValid) return showSnackbar('Enter the same details and tick consent to download the PDF', 'warning')
        setConfirm('pdf')
    }

    const json = result ? JSON.stringify(result.response, null, 2) : ''
    const show = (k) => (touched && errors[k]) || ''

    const columns = [
        { field: 'fetchedAt', headerName: 'Date', width: 170, valueFormatter: (value) => formatDateTime(value) },
        { field: 'name', headerName: 'Name', flex: 1, minWidth: 150, valueGetter: (value, row) => row.subject?.name },
        { field: 'pan', headerName: 'PAN', width: 120, valueGetter: (value, row) => row.subject?.panMasked },
        { field: 'mobile', headerName: 'Mobile', width: 130, valueGetter: (value, row) => row.subject?.mobileMasked },
        { field: 'creditScore', headerName: 'Score', width: 90 },
        { field: 'by', headerName: 'Run by', flex: 1, minWidth: 160, valueGetter: (value, row) => row.fetchedBy?.email },
        { field: 'pdf', headerName: 'PDF', width: 80, valueGetter: (value, row) => (row.pdfUrl ? 'Yes' : '—') },
    ]

    return (
        <Box>
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" fontWeight={700}>CIBIL Check</Typography>
                <Typography color="textSecondary">Enter a person's details to fetch their CIBIL credit report. Each check is a paid call.</Typography>
            </Box>

            <Paper sx={{ p: 3, mb: 3 }}>
                <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                        <TextField fullWidth label="Full name (as on PAN)" value={form.name} onChange={set('name')} error={!!show('name')} helperText={show('name')} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                        <TextField fullWidth label="Mobile number" value={form.mobile} onChange={set('mobile')} error={!!show('mobile')} helperText={show('mobile') || '10 digits, +91 optional'} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                        <TextField
                            fullWidth label="PAN" value={form.pan}
                            onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase().slice(0, 10) })}
                            error={!!show('pan')} helperText={show('pan')} inputProps={{ style: { letterSpacing: 2 } }}
                        />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                        <TextField fullWidth select label="Gender" value={form.gender} onChange={set('gender')}>
                            <MenuItem value="male">Male</MenuItem>
                            <MenuItem value="female">Female</MenuItem>
                        </TextField>
                    </Grid>
                    <Grid item xs={12}>
                        <FormControlLabel
                            control={<Checkbox checked={form.consent} onChange={set('consent')} />}
                            label="I have this person's consent to run a credit check"
                        />
                        {touched && !form.consent && <Typography variant="caption" color="error" display="block">Consent is required</Typography>}
                    </Grid>
                    <Grid item xs={12}>
                        <Button variant="contained" startIcon={runMutation.isLoading ? <CircularProgress size={18} color="inherit" /> : <CreditScore />} disabled={runMutation.isLoading} onClick={onRun}>
                            Run CIBIL check
                        </Button>
                    </Grid>
                </Grid>
            </Paper>

            {runMutation.isError && <Alert severity="error" sx={{ mb: 3 }}>{runMutation.error?.message || 'CIBIL check failed'}</Alert>}

            {result && (
                <Paper sx={{ p: 3, mb: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
                        <Box>
                            <Typography variant="subtitle2" color="textSecondary">CIBIL score</Typography>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                                <Typography variant="h3" fontWeight={800}>{result.score}</Typography>
                                <Chip size="small" color={scoreBand(result.score).color} label={scoreBand(result.score).label} />
                            </Stack>
                            <Typography variant="body2" color="textSecondary">
                                {result.subject?.name ? `${result.subject.name} · ` : ''}
                                {result.subject?.panMasked ? `${result.subject.panMasked} · ` : ''}
                                {formatDateTime(result.fetchedAt)}
                            </Typography>
                        </Box>
                        <Button
                            variant="outlined"
                            startIcon={pdfMutation.isLoading ? <CircularProgress size={18} /> : <PictureAsPdf />}
                            disabled={pdfMutation.isLoading}
                            onClick={onPdf}
                        >
                            {result.pdfUrl ? 'Open PDF report' : 'Download PDF report'}
                        </Button>
                    </Box>
                    <Divider sx={{ my: 2 }} />
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', mb: 1 }}>
                        <Tabs value={view} onChange={(_, v) => setView(v)}>
                            <Tab value="readable" label="Report" />
                            <Tab value="json" label="Raw JSON" />
                        </Tabs>
                        <Stack direction="row" spacing={1}>
                            <Button size="small" startIcon={<ContentCopy />} onClick={() => navigator.clipboard.writeText(json).then(() => showSnackbar('Copied', 'success'))}>Copy JSON</Button>
                            <Button size="small" startIcon={<Download />} onClick={() => download(`cibil-${result.id}.json`, json)}>Download JSON</Button>
                        </Stack>
                    </Box>
                    {view === 'readable' ? (
                        <Box sx={{ mt: 2 }}>
                            <ReportView data={result.response} skip={['credit_score', 'client_id']} />
                        </Box>
                    ) : (
                        <Box component="pre" sx={{ m: 0, mt: 2, p: 2, bgcolor: '#0f172a', color: '#e2e8f0', borderRadius: 1, maxHeight: 420, overflow: 'auto', fontSize: 13 }}>{json}</Box>
                    )}
                </Paper>
            )}

            <Paper sx={{ p: 2 }}>
                <Typography variant="h6" fontWeight={600} sx={{ mb: 1 }}>Recent checks</Typography>
                <DataGrid
                    autoHeight
                    rows={list?.data?.checks || []}
                    columns={columns}
                    getRowId={(r) => r._id}
                    loading={listLoading}
                    paginationMode="server"
                    rowCount={list?.data?.pagination?.total || 0}
                    paginationModel={{ page, pageSize }}
                    onPaginationModelChange={(m) => { setPage(m.pageSize !== pageSize ? 0 : m.page); setPageSize(m.pageSize) }}
                    pageSizeOptions={[10, 25, 50, 100]}
                    onRowClick={(p) => openSaved(p.row._id)}
                    disableRowSelectionOnClick
                    sx={{ border: 'none', '& .MuiDataGrid-row': { cursor: 'pointer' } }}
                />
            </Paper>

            <Dialog open={!!confirm} onClose={() => setConfirm(null)}>
                <DialogTitle>{confirm === 'pdf' ? 'Get PDF report?' : 'Run CIBIL check?'}</DialogTitle>
                <DialogContent>
                    <Typography>
                        {confirm === 'pdf'
                            ? 'Generating the PDF is a separate paid call to the CIBIL provider.'
                            : 'This is a paid call to the CIBIL provider, and the person must have given consent.'}
                    </Typography>
                    <Typography sx={{ mt: 1 }}><strong>{form.name.trim()}</strong> · {form.pan}</Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setConfirm(null)}>Cancel</Button>
                    <Button variant="contained" onClick={() => { const c = confirm; setConfirm(null); c === 'pdf' ? pdfMutation.mutate() : runMutation.mutate() }}>
                        Continue
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    )
}
