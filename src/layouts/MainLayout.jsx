import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import {
    Box,
    AppBar,
    Toolbar,
    IconButton,
    Typography,
    Drawer,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Avatar,
    Menu,
    MenuItem,
    Divider,
    useTheme,
    useMediaQuery,
} from '@mui/material'
import {
    Menu as MenuIcon,
    Dashboard as DashboardIcon,
    ListAlt as ListAltIcon,
    People as PeopleIcon,
    VerifiedUser as VerifiedUserIcon,
    Category as CategoryIcon,
    Assessment as AssessmentIcon,
    Logout as LogoutIcon,
    AccountCircle as AccountCircleIcon,
    PhoneCallback as PhoneCallbackIcon,
    CreditScore as CreditScoreIcon,
} from '@mui/icons-material'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore, useUIStore } from '../store'
import { usePermissions } from '../hooks/usePermissions'

const drawerWidth = 260

const allMenuItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/', permission: 'isAdmin' },
    { text: 'Listings', icon: <ListAltIcon />, path: '/listings', permission: 'canApproveListings' },
    { text: 'Leads', icon: <PhoneCallbackIcon />, path: '/leads', permission: 'isAdmin' },
    { text: 'CIBIL', icon: <CreditScoreIcon />, path: '/cibil', permission: 'isAdmin' },
    { text: 'Users', icon: <PeopleIcon />, path: '/users', permission: 'canManageUsers' },
    { text: 'KYC Verification', icon: <VerifiedUserIcon />, path: '/kyc', permission: 'canApproveKYC' },
    { text: 'Master Data', icon: <CategoryIcon />, path: '/master-data', permission: 'canManageMasterData' },
    { text: 'Reports', icon: <AssessmentIcon />, path: '/reports', permission: 'canViewReports' },
]

export default function MainLayout() {
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('md'))
    const navigate = useNavigate()
    const location = useLocation()
    const { user, logout } = useAuthStore()
    const { sidebarOpen, toggleSidebar, setSidebarOpen } = useUIStore()
    const permissions = usePermissions()

    const [anchorEl, setAnchorEl] = useState(null)

    // Filter menu items based on permissions
    const menuItems = allMenuItems.filter(item => permissions[item.permission])

    const handleUserMenuClick = (event) => {
        setAnchorEl(event.currentTarget)
    }

    const handleUserMenuClose = () => {
        setAnchorEl(null)
    }

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    const handleDrawerToggle = () => {
        if (isMobile) {
            setSidebarOpen(!sidebarOpen)
        } else {
            toggleSidebar()
        }
    }

    const drawer = (
        <>
            <Toolbar sx={{ background: 'linear-gradient(135deg, #FF6B35 0%, #FF8C5A 100%)' }}>
                <Typography variant="h6" noWrap component="div" sx={{ fontWeight: 700, color: '#fff' }}>
                    SecondRide
                </Typography>
            </Toolbar>
            <Divider />
            <List>
                {menuItems.map((item) => (
                    <ListItem key={item.text} disablePadding>
                        <ListItemButton
                            selected={location.pathname === item.path}
                            onClick={() => {
                                navigate(item.path)
                                if (isMobile) setSidebarOpen(false)
                            }}
                            sx={{
                                '&.Mui-selected': {
                                    backgroundColor: theme.palette.primary.main + '15',
                                    '&:hover': {
                                        backgroundColor: theme.palette.primary.main + '25',
                                    },
                                },
                            }}
                        >
                            <ListItemIcon sx={{ color: location.pathname === item.path ? theme.palette.primary.main : 'inherit' }}>
                                {item.icon}
                            </ListItemIcon>
                            <ListItemText primary={item.text} />
                        </ListItemButton>
                    </ListItem>
                ))}
            </List>
        </>
    )

    return (
        <Box sx={{ display: 'flex' }}>
            <AppBar
                position="fixed"
                sx={{
                    width: { md: sidebarOpen ? `calc(100% - ${drawerWidth}px)` : '100%' },
                    ml: { md: sidebarOpen ? `${drawerWidth}px` : 0 },
                    transition: theme.transitions.create(['margin', 'width'], {
                        easing: theme.transitions.easing.sharp,
                        duration: theme.transitions.duration.leavingScreen,
                    }),
                }}
            >
                <Toolbar>
                    <IconButton
                        color="inherit"
                        edge="start"
                        onClick={handleDrawerToggle}
                        sx={{ mr: 2 }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
                        Admin Dashboard
                    </Typography>
                    <IconButton
                        onClick={handleUserMenuClick}
                        sx={{ p: 0 }}
                    >
                        <Avatar sx={{ width: 36, height: 36, bgcolor: theme.palette.secondary.main }}>
                            {user?.profile?.name?.charAt(0) || 'A'}
                        </Avatar>
                    </IconButton>
                    <Menu
                        anchorEl={anchorEl}
                        open={Boolean(anchorEl)}
                        onClose={handleUserMenuClose}
                    >
                        <MenuItem disabled>
                            <AccountCircleIcon sx={{ mr: 1 }} />
                            {user?.profile?.name || user?.email}
                        </MenuItem>
                        <Divider />
                        <MenuItem onClick={handleLogout}>
                            <LogoutIcon sx={{ mr: 1 }} />
                            Logout
                        </MenuItem>
                    </Menu>
                </Toolbar>
            </AppBar>

            <Drawer
                variant={isMobile ? 'temporary' : 'persistent'}
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                sx={{
                    width: drawerWidth,
                    flexShrink: 0,
                    '& .MuiDrawer-paper': {
                        width: drawerWidth,
                        boxSizing: 'border-box',
                    },
                }}
            >
                {drawer}
            </Drawer>

            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    p: 3,
                    width: { md: sidebarOpen ? `calc(100% - ${drawerWidth}px)` : '100%' },
                    ml: { md: sidebarOpen ? 0 : `-${drawerWidth}px` },
                    transition: theme.transitions.create(['margin', 'width'], {
                        easing: theme.transitions.easing.sharp,
                        duration: theme.transitions.duration.leavingScreen,
                    }),
                }}
            >
                <Toolbar />
                <Outlet />
            </Box>
        </Box>
    )
}
