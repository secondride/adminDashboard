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
