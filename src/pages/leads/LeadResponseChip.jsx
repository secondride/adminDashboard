import { useState } from 'react'
import { useMutation, useQueryClient } from 'react-query'
import { Chip, CircularProgress, Divider, ListItemText, Menu, MenuItem, Tooltip } from '@mui/material'
import { ArrowDropDown, Check } from '@mui/icons-material'
import { leadsAPI } from '../../api/endpoints'
import { useUIStore } from '../../store'
import { formatDateTime } from '../../utils/helpers'
import { RESPONSE_STATUSES, responseStatusMeta } from './responseStatus'

// Chip showing the current mark; click to pick another value or clear it.
export default function LeadResponseChip({ lead, onChanged }) {
    const queryClient = useQueryClient()
    const { showSnackbar } = useUIStore()
    const [anchor, setAnchor] = useState(null)

    const current = lead.responseStatus?.value || null
    const meta = responseStatusMeta(current)

    const mutation = useMutation((value) => leadsAPI.updateResponseStatus(lead._id, value), {
        onSuccess: (res) => {
            showSnackbar('Response status saved', 'success')
            queryClient.invalidateQueries('leads')
            queryClient.invalidateQueries(['lead-detail', lead._id])
            onChanged?.(res.data.responseStatus)
        },
        onError: (e) => showSnackbar(e?.message || 'Could not save response status', 'error'),
    })

    const pick = (value) => {
        setAnchor(null)
        if (value !== current) mutation.mutate(value)
    }

    const who = lead.responseStatus?.updatedBy
    const tip = meta && lead.responseStatus?.updatedAt
        ? `Set by ${who?.profile?.name || who?.email || 'admin'} on ${formatDateTime(lead.responseStatus.updatedAt)}`
        : 'Click to mark who is responding'

    return (
        <>
            <Tooltip title={tip}>
                <Chip
                    size="small"
                    label={meta ? meta.label : 'Not marked'}
                    color={meta ? meta.color : 'default'}
                    variant={meta ? 'filled' : 'outlined'}
                    icon={mutation.isLoading ? <CircularProgress size={12} color="inherit" /> : undefined}
                    deleteIcon={<ArrowDropDown />}
                    onDelete={(e) => setAnchor(e.currentTarget.parentElement)}
                    onClick={(e) => setAnchor(e.currentTarget)}
                    disabled={mutation.isLoading}
                    sx={{ fontWeight: 600, cursor: 'pointer' }}
                />
            </Tooltip>
            <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
                {RESPONSE_STATUSES.map((s) => (
                    <MenuItem key={s.value} selected={s.value === current} onClick={() => pick(s.value)}>
                        <ListItemText>{s.label}</ListItemText>
                        {s.value === current && <Check fontSize="small" sx={{ ml: 2 }} />}
                    </MenuItem>
                ))}
                <Divider />
                <MenuItem disabled={!current} onClick={() => pick(null)}>
                    <ListItemText>Clear mark</ListItemText>
                </MenuItem>
            </Menu>
        </>
    )
}
