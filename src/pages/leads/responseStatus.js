// Who is / is not responding on a lead (admin-marked). Values match the backend.
export const RESPONSE_STATUSES = [
    { value: 'buyer_not_responding', label: 'Buyer not responding', color: 'error' },
    { value: 'seller_not_responding', label: 'Seller not responding', color: 'error' },
    { value: 'buyer_responded', label: 'Buyer responded', color: 'success' },
    { value: 'seller_responded', label: 'Seller responded', color: 'success' },
]

export const responseStatusMeta = (value) => RESPONSE_STATUSES.find((s) => s.value === value) || null
