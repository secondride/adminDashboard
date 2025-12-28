import { useAuthStore } from '../store'
import { USER_ROLES } from '../constants'

// Hook to check user permissions
export const usePermissions = () => {
    const { user } = useAuthStore()

    const isSuperAdmin = user?.role === USER_ROLES.SUPERADMIN
    const isAdmin = user?.role === USER_ROLES.ADMIN || isSuperAdmin

    return {
        isSuperAdmin,
        isAdmin,
        canManageUsers: isSuperAdmin,
        canCreateAdmin: isSuperAdmin,
        canDeleteMasterData: isSuperAdmin,
        canUpdateUserRoles: isSuperAdmin,
        canBanUsers: isSuperAdmin,
        canApproveListings: isAdmin,
        canApproveKYC: isAdmin,
        canViewReports: isAdmin,
        canManageMasterData: isAdmin,
    }
}

// Component to wrap features requiring specific permissions
export const ProtectedFeature = ({ children, requiredPermission }) => {
    const permissions = usePermissions()

    if (!permissions[requiredPermission]) {
        return null
    }

    return children
}
