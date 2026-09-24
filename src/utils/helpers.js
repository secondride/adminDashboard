import { format, formatDistanceToNow } from 'date-fns'

export const formatDate = (date) => {
    if (!date) return ''
    return format(new Date(date), 'MMM dd, yyyy')
}

export const formatDateTime = (date) => {
    if (!date) return ''
    return format(new Date(date), 'MMM dd, yyyy HH:mm')
}

export const formatTimeAgo = (date) => {
    if (!date) return ''
    return formatDistanceToNow(new Date(date), { addSuffix: true })
}

export const formatCurrency = (amount) => {
    if (!amount) return '₹0'
    return `₹${amount.toLocaleString('en-IN')}`
}

export const getStatusColor = (status) => {
    const colors = {
        draft: 'default',
        pending_approval: 'warning',
        approved: 'success',
        rejected: 'error',
        inactive: 'default',
        active: 'success',
        suspended: 'warning',
        banned: 'error',
        pending: 'warning',
        submitted: 'info',
        verified: 'success',
    }
    return colors[status] || 'default'
}

export const capitalize = (str) => {
    if (!str) return ''
    return str.charAt(0).toUpperCase() + str.slice(1).replace(/_/g, ' ')
}

/**
 * Best-effort display name for a user (admin UI).
 * Prefers profile.name, then KYC/PAN names, then email.
 */
export const getUserDisplayName = (user, fallback = '—') => {
    if (!user) return fallback
    const profileName = user.profile?.name?.trim()
    if (profileName && profileName !== 'User') return profileName

    const kycName =
        user.sellerProfile?.kycDocuments?.pan?.fullName?.trim() ||
        user.buyerProfile?.panVerification?.holderName?.trim() ||
        ''
    if (kycName) return kycName

    if (profileName) return profileName
    if (user.email && !String(user.email).includes('@temp.com')) return user.email
    return fallback
}

/**
 * Best-effort phone for a user (admin UI).
 */
export const getUserPhone = (user) => {
    if (!user) return ''
    return user.phone || ''
}

/**
 * Format phone for display (adds +91 when missing).
 */
export const formatPhone = (phone) => {
    if (!phone) return ''
    const raw = String(phone).trim()
    if (!raw) return ''
    if (raw.startsWith('+')) {
        return raw.replace(/^\+91\s?/, '+91 ').replace(/(\d{5})(\d{5})$/, '$1 $2')
    }
    return `+91 ${raw.replace(/^\+91\s?/, '').replace(/(\d{5})(\d{5})/, '$1 $2')}`
}

/**
 * Best-effort display name for a lead party (buyer/seller).
 * Also checks lead-level PAN / buyerContact when user profile is thin.
 */
export const getLeadPartyName = (party, lead = null, fallback = 'N/A') => {
    const fromUser = getUserDisplayName(party, '')
    if (fromUser) return fromUser

    const panName = lead?.panVerification?.holderName?.trim()
    if (panName) return panName

    return fallback
}

/**
 * Best-effort phone for a lead party.
 */
export const getLeadPartyPhone = (party, lead = null) => {
    return getUserPhone(party) || lead?.buyerContact?.phone || ''
}
