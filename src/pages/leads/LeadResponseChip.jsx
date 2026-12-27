import { useState } from 'react'
import { useMutation, useQueryClient } from 'react-query'
import { Chip, CircularProgress, Divider, ListItemText, Menu, MenuItem, Tooltip } from '@mui/material'
import { ArrowDropDown, Check } from '@mui/icons-material'
import { leadsAPI } from '../../api/endpoints'
import { useUIStore } from '../../store'
import { formatDateTime } from '../../utils/helpers'
import { PARTY_RESPONSES, RESPONSE_PARTIES, partyResponseMeta } from './responseStatus'

// Chip showing one party's (buyer / seller) current mark; click to pick another value or clear it.
export default function LeadResponseChip({ lead, party, onChanged }) {
    const queryClient = useQueryClient()
    const { showSnackbar } = useUIStore()
    const [anchor, setAnchor] = useState(null)

    const { field, label } = RESPONSE_PARTIES[party]
    const mark = lead[field]
    const current = mark?.value || null
    const meta = partyResponseMeta(current)

    const mutation = useMutation((value) => leadsAPI.updateResponseStatus(lead._id, party, value), {
        onSuccess: (res) => {
            showSnackbar(`${label} response saved`, 'success')
            queryClient.invalidateQueries('leads')
            queryClient.invalidateQueries(['lead-detail', lead._id])
            onChanged?.(field, res.data[field])
        },
        onError: (e) => showSnackbar(e?.message || 'Could not save response status', 'error'),
    })

    const pick = (value) => {
        setAnchor(null)
        if (value !== current) mutation.mutate(value)
    }

    const who = mark?.updatedBy
    const tip = meta && mark?.updatedAt
        ? `Set by ${who?.profile?.name || who?.email || 'admin'} on ${formatDateTime(mark.updatedAt)}`
        : `Click to mark whether the ${label.toLowerCase()} is responding`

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
                {PARTY_RESPONSES.map((s) => (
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
