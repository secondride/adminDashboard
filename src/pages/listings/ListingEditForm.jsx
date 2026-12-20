import { useState } from 'react'
import { Grid, TextField, MenuItem, Button, Stack, FormControlLabel, Switch, CircularProgress } from '@mui/material'

const CATEGORIES = ['car', 'tractor', 'cv', 'ce']
const FUELS = ['petrol', 'diesel', 'electric', 'cng', 'hybrid']
const TRANSMISSIONS = ['manual', 'automatic']

// path: dotted path on the listing; type: text | number | select | bool | list
const FIELDS = [
    { path: 'vehicle.category', label: 'Category', type: 'select', options: CATEGORIES },
    { path: 'vehicle.subcategory', label: 'Subcategory' },
    { path: 'vehicle.brand', label: 'Brand' },
    { path: 'vehicle.model', label: 'Model' },
    { path: 'vehicle.variant', label: 'Variant' },
    { path: 'vehicle.year', label: 'Year', type: 'number' },
    { path: 'vehicle.registrationNumber', label: 'Registration No' },
    { path: 'vehicle.registrationState', label: 'Registration State' },
    { path: 'vehicle.kmDriven', label: 'KM Driven', type: 'number' },
    { path: 'vehicle.fuelType', label: 'Fuel Type', type: 'select', options: FUELS },
    { path: 'vehicle.transmission', label: 'Transmission', type: 'select', options: TRANSMISSIONS },
    { path: 'vehicle.owners', label: 'Owners (1-5)', type: 'number' },
    { path: 'vehicle.color', label: 'Color' },
    { path: 'vehicle.bodyType', label: 'Body Type' },
    { path: 'pricing.askingPrice', label: 'Asking Price', type: 'number' },
    { path: 'pricing.approximatePrice', label: 'Approximate Price', type: 'number' },
    { path: 'pricing.negotiable', label: 'Negotiable', type: 'bool' },
    { path: 'location.city', label: 'City' },
    { path: 'location.state', label: 'State' },
    { path: 'location.pincode', label: 'Pincode' },
    { path: 'address.presentAddress', label: 'Present Address' },
    { path: 'address.city', label: 'Address City' },
    { path: 'address.fullAddress', label: 'Full Address', wide: true },
    { path: 'description', label: 'Description', wide: true, multiline: true },
    { path: 'features', label: 'Features (comma separated)', type: 'list', wide: true },
]

const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj)

const toForm = (listing) =>
    Object.fromEntries(
        FIELDS.map((f) => {
            const v = get(listing, f.path)
            if (f.type === 'bool') return [f.path, v !== false]
            if (f.type === 'list') return [f.path, (v || []).join(', ')]
            return [f.path, v ?? '']
        })
    )

const fromForm = (f, raw) => {
    if (f.type === 'number') return raw === '' ? undefined : Number(raw)
    if (f.type === 'list') return raw.split(',').map((x) => x.trim()).filter(Boolean)
    return raw
}

const same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '')

export default function ListingEditForm({ listing, onSave, onCancel, saving }) {
    const [form, setForm] = useState(() => toForm(listing))

    const handleSave = () => {
        // Send only the fields that actually changed
        const updateData = {}
        FIELDS.forEach((f) => {
            const next = fromForm(f, form[f.path])
            if (next === undefined) return
            if (!same(next, get(listing, f.path))) updateData[f.path] = next
        })
        onSave(updateData)
    }

    return (
        <>
            <Grid container spacing={2}>
                {FIELDS.map((f) => (
                    <Grid item xs={12} sm={f.wide ? 12 : 6} key={f.path}>
                        {f.type === 'bool' ? (
                            <FormControlLabel
                                control={<Switch checked={!!form[f.path]} onChange={(e) => setForm({ ...form, [f.path]: e.target.checked })} />}
                                label={f.label}
                            />
                        ) : (
                            <TextField
                                fullWidth
                                size="small"
                                label={f.label}
                                select={f.type === 'select'}
                                type={f.type === 'number' ? 'number' : 'text'}
                                multiline={f.multiline}
                                minRows={f.multiline ? 3 : undefined}
                                value={form[f.path]}
                                onChange={(e) => setForm({ ...form, [f.path]: e.target.value })}
                            >
                                {f.type === 'select' && f.options.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                            </TextField>
                        )}
                    </Grid>
                ))}
            </Grid>
            <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 2 }}>
                <Button onClick={onCancel} disabled={saving}>Cancel</Button>
                <Button variant="contained" onClick={handleSave} disabled={saving}>
                    {saving ? <CircularProgress size={20} /> : 'Save changes'}
                </Button>
            </Stack>
        </>
    )
}
