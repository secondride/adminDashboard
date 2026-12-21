import { useQuery } from 'react-query'
import { Accordion, AccordionDetails, AccordionSummary, Box, Chip, CircularProgress, Stack, Typography } from '@mui/material'
import { ExpandMore } from '@mui/icons-material'
import { leadsAPI } from '../../api/endpoints'
import { formatDateTime } from '../../utils/helpers'
import { responseStatusMeta } from './responseStatus'

const who = (u) => u?.profile?.name || u?.email || 'admin'

// Earlier response-status marks of a lead, newest first. The list rows do not carry the history,
// so it is read from the lead detail (shared react-query key with the remark dialog).
export default function LeadResponseHistory({ leadId }) {
    const { data, isLoading } = useQuery(['lead-detail', leadId], () => leadsAPI.getDetail(leadId), { enabled: !!leadId })
    if (isLoading) return <CircularProgress size={18} />
    const history = [...(data?.data?.lead?.responseStatusHistory || [])].reverse()

    return (
        <Accordion disableGutters variant="outlined" disabled={history.length === 0} sx={{ mt: 1 }}>
            <AccordionSummary expandIcon={<ExpandMore />}>
                <Typography variant="body2" fontWeight={600}>Response history ({history.length})</Typography>
            </AccordionSummary>
            <AccordionDetails>
                <Stack spacing={1}>
                    {history.map((h, i) => {
                        const m = responseStatusMeta(h.value)
                        return (
                            <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Chip size="small" label={m?.label || h.value} color={m?.color || 'default'} />
                                <Typography variant="caption" color="textSecondary">
                                    {who(h.updatedBy)} · {formatDateTime(h.updatedAt)}
                                </Typography>
                            </Box>
                        )
                    })}
                </Stack>
            </AccordionDetails>
        </Accordion>
    )
}
