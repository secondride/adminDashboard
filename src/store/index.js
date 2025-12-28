import { create } from 'zustand'

export const useAuthStore = create((set) => ({
    user: null,
    isAuthenticated: false,
    setUser: (user) => set({ user, isAuthenticated: !!user }),
    logout: () => {
        localStorage.removeItem('adminToken')
        set({ user: null, isAuthenticated: false })
    },
}))

export const useUIStore = create((set) => ({
    sidebarOpen: true,
    toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
    setSidebarOpen: (open) => set({ sidebarOpen: open }),

    snackbar: {
        open: false,
        message: '',
        severity: 'info',
    },
    showSnackbar: (message, severity = 'info') =>
        set({ snackbar: { open: true, message, severity } }),
    hideSnackbar: () =>
        set((state) => ({ snackbar: { ...state.snackbar, open: false } })),
}))
