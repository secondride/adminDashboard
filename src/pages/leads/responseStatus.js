// Whether the buyer / the seller is responding on a lead (admin-marked, one mark per party). Values match the backend.
export const PARTY_RESPONSES = [
    { value: 'responded', label: 'Responded', color: 'success' },
    { value: 'not_responding', label: 'Not responding', color: 'error' },
]

// party -> lead field holding its mark (history is `<field>History`) and display label
export const RESPONSE_PARTIES = {
    buyer: { field: 'buyerResponse', label: 'Buyer' },
    seller: { field: 'sellerResponse', label: 'Seller' },
}

export const partyResponseMeta = (value) => PARTY_RESPONSES.find((s) => s.value === value) || null
