import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import {
    Accordion, AccordionDetails, AccordionSummary, Box, Button, CircularProgress, Dialog, DialogActions,
    DialogContent, DialogTitle, Divider, Paper, Stack, TextField, Typography,
} from '@mui/material'
import { ExpandMore } from '@mui/icons-material'
import { leadsAPI } from '../../api/endpoints'
import { useUIStore } from '../../store'
import { formatDateTime } from '../../utils/helpers'

const MAX = 1000
const who = (u) => u?.profile?.name || u?.email || 'admin'

// Add / update / clear the single current remark of a lead; earlier versions are listed below.
export default function LeadRemarkDialog({ open, lead, onClose, onSaved }) {
    const queryClient = useQueryClient()
    const { showSnackbar } = useUIStore()
    const [text, setText] = useState('')

    // The list rows do not carry the history, so fetch the lead detail when the dialog opens
    const { data, isLoading } = useQuery(['lead-detail', lead?._id], () => leadsAPI.getDetail(lead._id), { enabled: open && !!lead?._id })
    const detail = data?.data?.lead
    const current = detail?.remark || lead?.remark
    const history = [...(detail?.remarkHistory || [])].reverse() // newest first

    useEffect(() => {
        if (open) setText(lead?.remark?.text || '')
    }, [open, lead?._id]) // eslint-disable-line react-hooks/exhaustive-deps

    // once the detail arrives, show the freshest text (another admin may have changed it)
    useEffect(() => {
        if (open && detail) setText(detail.remark?.text || '')
    }, [detail?.remark?.updatedAt]) // eslint-disable-line react-hooks/exhaustive-deps

    const mutation = useMutation((remark) => leadsAPI.updateRemark(lead._id, remark), {
        onSuccess: (res) => {
            showSnackbar('Remark saved', 'success')
            queryClient.invalidateQueries('leads')
            queryClient.invalidateQueries(['lead-detail', lead._id])
            onSaved?.(res.data)
            onClose()
        },
        onError: (e) => showSnackbar(e?.message || 'Could not save remark', 'error'),
    })

    const unchanged = text.trim() === (current?.text || '')

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>{current?.text ? 'Update remark' : 'Add remark'}</DialogTitle>
            <DialogContent>
                <TextField
                    autoFocus
                    fullWidth
                    multiline
                    minRows={4}
                    sx={{ mt: 1 }}
                    label="Remark"
                    placeholder="e.g. Called buyer, will visit on Sunday"
                    value={text}
                    onChange={(e) => setText(e.target.value.slice(0, MAX))}
                    helperText={`${text.length}/${MAX}${current?.text ? ' · Saving an empty remark clears it (the old one stays in history)' : ''}`}
                />
                {current?.updatedAt && (
                    <Typography variant="caption" color="textSecondary" display="block" sx={{ mt: 1 }}>
                        Last updated by {who(current.updatedBy)} on {formatDateTime(current.updatedAt)}
                    </Typography>
                )}

                <Divider sx={{ my: 2 }} />
                {isLoading ? (
                    <CircularProgress size={20} />
                ) : (
                    <Accordion disableGutters variant="outlined" disabled={history.length === 0}>
                        <AccordionSummary expandIcon={<ExpandMore />}>
                            <Typography fontWeight={600}>Previous remarks ({history.length})</Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                            <Stack spacing={1}>
                                {history.map((h, i) => (
                                    <Paper key={i} variant="outlined" sx={{ p: 1.5 }}>
                                        <Typography variant="caption" color="textSecondary">
                                            {who(h.updatedBy)} · {formatDateTime(h.updatedAt)}
                                        </Typography>
                                        <Box sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{h.text}</Box>
                                    </Paper>
                                ))}
                            </Stack>
                        </AccordionDetails>
                    </Accordion>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={mutation.isLoading}>Cancel</Button>
                <Button variant="contained" disabled={mutation.isLoading || unchanged} onClick={() => mutation.mutate(text)}>
                    {mutation.isLoading ? <CircularProgress size={20} /> : 'Save remark'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}
