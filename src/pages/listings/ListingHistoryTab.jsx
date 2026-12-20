import { useState } from 'react'
import { useQuery } from 'react-query'
import { Box, CircularProgress, Pagination, Paper, Stack, Typography, Chip } from '@mui/material'
import { listingsAPI } from '../../api/endpoints'
import { formatDateTime } from '../../utils/helpers'

const ACTION_LABELS = { edit: 'Edited', image_added: 'Photos added', image_removed: 'Photo removed', primary_changed: 'Primary photo changed' }

const show = (v) => {
    if (v === undefined || v === null || v === '') return '—'
    if (Array.isArray(v)) return v.length ? v.map((x) => String(x).split('/').pop()).join(', ') : '—'
    if (typeof v === 'boolean') return v ? 'Yes' : 'No'
    return String(v).startsWith('http') ? String(v).split('/').pop() : String(v)
}

export default function ListingHistoryTab({ listingId }) {
    const [page, setPage] = useState(1)
    const { data, isLoading } = useQuery(['listing-history', listingId, page], () => listingsAPI.getHistory(listingId, { page, limit: 10 }), { keepPreviousData: true })

    if (isLoading) return <Box sx={{ p: 3, textAlign: 'center' }}><CircularProgress /></Box>
    const rows = data?.data?.history || []
    const totalPages = data?.data?.pagination?.totalPages || 1
    if (rows.length === 0) return <Typography color="textSecondary">No edits yet</Typography>

    return (
        <Stack spacing={1.5}>
            {rows.map((h) => (
                <Paper key={h._id} variant="outlined" sx={{ p: 1.5 }}>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 0.5 }}>
                        <Chip size="small" label={ACTION_LABELS[h.action] || h.action} />
                        <Typography variant="caption" color="textSecondary">{formatDateTime(h.createdAt)} · {h.adminEmail || 'admin'}</Typography>
                    </Box>
                    {h.changes.map((c) => (
                        <Typography variant="body2" key={c.field}>
                            <strong>{c.field}:</strong> {show(c.from)} → {show(c.to)}
                        </Typography>
                    ))}
                </Paper>
            ))}
            {totalPages > 1 && <Pagination count={totalPages} page={page} onChange={(_, p) => setPage(p)} />}
        </Stack>
    )
}
