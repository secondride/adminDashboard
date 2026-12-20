import {
    Accordion, AccordionSummary, AccordionDetails, Box, Chip, Grid, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Typography,
} from '@mui/material'
import { ExpandMore } from '@mui/icons-material'
import { compactText, formatScalar, humanizeKey, isEmpty, isScalar, statusColor, tableColumns } from '../utils/reportFormat'

// Renders any JSON object as readable sections: fields as label/value, lists of records as tables.

function Field({ k, v }) {
    const color = statusColor(k, v)
    return (
        <Grid item xs={12} sm={6} md={4}>
            <Typography variant="caption" color="textSecondary" display="block">{humanizeKey(k)}</Typography>
            {color ? (
                <Chip size="small" color={color} label={formatScalar(k, v)} />
            ) : (
                <Typography sx={{ wordBreak: 'break-word', fontWeight: 500 }}>{formatScalar(k, v)}</Typography>
            )}
        </Grid>
    )
}

function RecordsTable({ rows }) {
    const cols = tableColumns(rows)
    return (
        <TableContainer sx={{ border: '1px solid #e5e7eb', borderRadius: 1, mb: 2, maxHeight: 420 }}>
            <Table size="small" stickyHeader>
                <TableHead>
                    <TableRow>
                        <TableCell sx={{ fontWeight: 700, bgcolor: '#f8fafc' }}>#</TableCell>
                        {cols.map((c) => <TableCell key={c} sx={{ fontWeight: 700, bgcolor: '#f8fafc', whiteSpace: 'nowrap' }}>{humanizeKey(c)}</TableCell>)}
                    </TableRow>
                </TableHead>
                <TableBody>
                    {rows.map((r, i) => (
                        <TableRow key={i} hover>
                            <TableCell>{i + 1}</TableCell>
                            {cols.map((c) => {
                                const v = r?.[c]
                                const color = isScalar(v) ? statusColor(c, v) : null
                                return (
                                    <TableCell key={c} sx={{ verticalAlign: 'top' }}>
                                        {color ? <Chip size="small" color={color} label={formatScalar(c, v)} /> : isEmpty(v) ? '—' : compactText(c, v)}
                                    </TableCell>
                                )
                            })}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    )
}

// Body of one object/array value (no heading)
function Body({ value, depth }) {
    if (isScalar(value)) return <Typography>{formatScalar('', value)}</Typography>

    if (Array.isArray(value)) {
        const items = value.filter((x) => !isEmpty(x))
        if (items.every(isScalar)) {
            return <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 2 }}>{items.map((x, i) => <Chip key={i} size="small" label={formatScalar('', x)} />)}</Box>
        }
        if (items.every((x) => x && typeof x === 'object' && !Array.isArray(x))) return <RecordsTable rows={items} />
        return items.map((x, i) => <Body key={i} value={x} depth={depth + 1} />)
    }

    const entries = Object.entries(value).filter(([, v]) => !isEmpty(v))
    const scalars = entries.filter(([, v]) => isScalar(v))
    const nested = entries.filter(([, v]) => !isScalar(v))
    return (
        <>
            {scalars.length > 0 && (
                <Grid container spacing={2} sx={{ mb: nested.length ? 2 : 0 }}>
                    {scalars.map(([k, v]) => <Field key={k} k={k} v={v} />)}
                </Grid>
            )}
            {nested.map(([k, v]) => <Section key={k} title={humanizeKey(k)} value={v} depth={depth + 1} count={Array.isArray(v) ? v.length : null} />)}
        </>
    )
}

function Section({ title, value, depth, count }) {
    if (depth <= 1) {
        return (
            <Accordion defaultExpanded disableGutters variant="outlined" sx={{ mb: 1.5, '&:before': { display: 'none' } }}>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography fontWeight={700}>{title}{count != null ? ` (${count})` : ''}</Typography>
                </AccordionSummary>
                <AccordionDetails><Body value={value} depth={depth} /></AccordionDetails>
            </Accordion>
        )
    }
    return (
        <Box sx={{ mb: 1.5 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>{title}{count != null ? ` (${count})` : ''}</Typography>
            <Body value={value} depth={depth} />
        </Box>
    )
}

/** `skip`: top-level keys already shown elsewhere (e.g. the score). */
export default function ReportView({ data, skip = [] }) {
    if (isEmpty(data)) return <Typography color="textSecondary">The provider returned no report details.</Typography>
    if (isScalar(data) || Array.isArray(data)) return <Body value={data} depth={0} />

    const entries = Object.entries(data).filter(([k, v]) => !skip.includes(k) && !isEmpty(v))
    const scalars = entries.filter(([, v]) => isScalar(v))
    const nested = entries.filter(([, v]) => !isScalar(v))
    return (
        <Box>
            {scalars.length > 0 && (
                <Grid container spacing={2} sx={{ mb: 2 }}>
                    {scalars.map(([k, v]) => <Field key={k} k={k} v={v} />)}
                </Grid>
            )}
            {nested.map(([k, v]) => <Section key={k} title={humanizeKey(k)} value={v} depth={1} count={Array.isArray(v) ? v.length : null} />)}
        </Box>
    )
}
