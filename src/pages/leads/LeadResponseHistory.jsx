import { useQuery } from 'react-query'
import { Accordion, AccordionDetails, AccordionSummary, Box, Chip, CircularProgress, Stack, Typography } from '@mui/material'
import { ExpandMore } from '@mui/icons-material'
import { leadsAPI } from '../../api/endpoints'
import { formatDateTime } from '../../utils/helpers'
import { RESPONSE_PARTIES, partyResponseMeta } from './responseStatus'

const who = (u) => u?.profile?.name || u?.email || 'admin'

// Earlier marks of one party (buyer / seller) on a lead, newest first. The list rows do not carry the history,
// so it is read from the lead detail (shared react-query key with the remark dialog).
export default function LeadResponseHistory({ leadId, party }) {
    const { field, label } = RESPONSE_PARTIES[party]
    const { data, isLoading } = useQuery(['lead-detail', leadId], () => leadsAPI.getDetail(leadId), { enabled: !!leadId })
    if (isLoading) return <CircularProgress size={18} />
    const history = [...(data?.data?.lead?.[`${field}History`] || [])].reverse()

    return (
        <Accordion disableGutters variant="outlined" disabled={history.length === 0} sx={{ mt: 1 }}>
            <AccordionSummary expandIcon={<ExpandMore />}>
                <Typography variant="body2" fontWeight={600}>{label} response history ({history.length})</Typography>
            </AccordionSummary>
            <AccordionDetails>
                <Stack spacing={1}>
                    {history.map((h, i) => {
                        const m = partyResponseMeta(h.value)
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
