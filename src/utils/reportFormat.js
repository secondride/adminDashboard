// Helpers to show an arbitrary JSON credit report in a human-readable way.

const ACRONYMS = new Set(['PAN', 'ID', 'KYC', 'DOB', 'CIBIL', 'EMI', 'DPD', 'PDF', 'URL', 'UID', 'IFSC', 'GST', 'OTP', 'SMA', 'NPA', 'TU', 'API'])

/** "credit_score" / "creditScore" / "CreditScore" -> "Credit Score" */
export const humanizeKey = (key) => {
    const s = String(key)
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .replace(/([A-Za-z])(\d)/g, '$1 $2')
        .replace(/[_\-.]+/g, ' ')
        .trim()
    if (!s) return String(key)
    return s
        .split(/\s+/)
        .map((w) => (ACRONYMS.has(w.toUpperCase()) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
        .join(' ')
}

const MONEY_KEY = /(balance|amount|limit|emi|outstanding|overdue|sanction|income|price|high_?credit|installment|repay|exposure|loan_?value)/i
// Counts that merely mention a money word (e.g. "overdueAccounts", "totalAccounts", "enquiries")
const COUNT_KEY = /(accounts?|count|enquir|inquir|days|months|years|number|^no$|_no$)/i
const isMoneyKey = (k) => MONEY_KEY.test(k) && !COUNT_KEY.test(k)
const DATE_KEY = /(date|dob|_dt$|\bdt\b|opened|closed|reported|since|updated|on$)/i
const STATUS_KEY = /(status|state|standing|condition)/i

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmtDate = (d) => `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`

export const isScalar = (v) => v === null || ['string', 'number', 'boolean', 'undefined'].includes(typeof v)
export const isEmpty = (v) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0) || (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0)

/** Format a scalar for display, using the field name as a hint. */
export const formatScalar = (key, value) => {
    if (value === null || value === undefined || value === '') return '—'
    if (typeof value === 'boolean') return value ? 'Yes' : 'No'
    if (typeof value === 'number') {
        if (isMoneyKey(key)) return '₹' + value.toLocaleString('en-IN')
        return value.toLocaleString('en-IN')
    }
    const s = String(value)
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        // date-only: build a local date so it never shifts by timezone
        const d = new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)))
        if (!isNaN(d)) return fmtDate(d)
    }
    if (/^\d{4}-\d{2}-\d{2}[T ].*/.test(s)) {
        const d = new Date(s)
        if (!isNaN(d)) return fmtDate(d)
    }
    if (/^\d{8}$/.test(s) && DATE_KEY.test(key)) {
        // DDMMYYYY
        const d = new Date(Number(s.slice(4)), Number(s.slice(2, 4)) - 1, Number(s.slice(0, 2)))
        if (!isNaN(d) && d.getFullYear() > 1900) return fmtDate(d)
    }
    if (/^\d+(\.\d+)?$/.test(s) && isMoneyKey(key)) return '₹' + Number(s).toLocaleString('en-IN')
    return s
}

/** 'success' | 'warning' | 'error' | 'default' for status-like text values. */
export const statusColor = (key, value) => {
    if (typeof value !== 'string' || !STATUS_KEY.test(key)) return null
    const v = value.toLowerCase()
    if (/(active|open|current|regular|standard|live|ok|paid)/.test(v)) return 'success'
    if (/(overdue|default|written|settled|suit|npa|sma|delinquent|late|loss|doubtful)/.test(v)) return 'error'
    if (/(closed|inactive|pending)/.test(v)) return 'default'
    return 'default'
}

/** Union of keys across an array of objects, in first-seen order, skipping columns that are empty in every row. */
export const tableColumns = (rows) => {
    const keys = []
    rows.forEach((r) => Object.keys(r || {}).forEach((k) => !keys.includes(k) && keys.push(k)))
    return keys.filter((k) => rows.some((r) => !isEmpty(r?.[k])))
}

/** One-line text for a nested value placed in a table cell. */
export const compactText = (key, v) => {
    if (isScalar(v)) return formatScalar(key, v)
    if (Array.isArray(v)) return v.map((x) => (isScalar(x) ? formatScalar(key, x) : compactText(key, x))).join(', ')
    return Object.entries(v).filter(([, x]) => !isEmpty(x)).map(([k, x]) => `${humanizeKey(k)}: ${compactText(k, x)}`).join(' · ')
}
