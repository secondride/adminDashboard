import { useState, useEffect, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import {
    Box,
    Typography,
    Paper,
    Tabs,
    Tab,
    TableContainer,
    Table,
    TableHead,
    TableBody,
    TableRow,
    TableCell,
    Button,
    IconButton,
    Tooltip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    CircularProgress,
    Chip,
    Alert,
    InputAdornment,
} from '@mui/material'
import { Edit, Delete, Add, Search } from '@mui/icons-material'
import { publicAPI, masterDataAPI } from '../api/endpoints'
import { useUIStore } from '../store'
import { usePermissions } from '../hooks/usePermissions'

function TabPanel({ children, value, index }) {
    return value === index ? <Box sx={{ py: 3 }}>{children}</Box> : null
}

// ============ Category Form Dialog ============
function CategoryDialog({ open, onClose, editData, onSave, loading }) {
    const [form, setForm] = useState({ code: '', name: '', displayName: '' })

    useEffect(() => {
        if (editData) {
            setForm({ code: editData.code || '', name: editData.name || '', displayName: editData.displayName || '' })
        } else {
            setForm({ code: '', name: '', displayName: '' })
        }
    }, [editData, open])

    const handleSubmit = () => {
        onSave(form)
    }

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>{editData ? 'Edit Category' : 'Add Category'}</DialogTitle>
            <DialogContent>
                <TextField
                    fullWidth
                    label="Code"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    required
                    sx={{ mt: 2, mb: 2 }}
                    placeholder="e.g. cars, bikes"
                    disabled={!!editData}
                />
                <TextField
                    fullWidth
                    label="Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    sx={{ mb: 2 }}
                    placeholder="e.g. Cars"
                />
                <TextField
                    fullWidth
                    label="Display Name"
                    value={form.displayName}
                    onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                    required
                    placeholder="e.g. Cars & SUVs"
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={loading}>Cancel</Button>
                <Button
                    variant="contained"
                    onClick={handleSubmit}
                    disabled={!form.code || !form.name || loading}
                >
                    {loading ? <CircularProgress size={20} /> : editData ? 'Update' : 'Create'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

// ============ Brand Form Dialog ============
function BrandDialog({ open, onClose, editData, onSave, loading, categories }) {
    const [form, setForm] = useState({ name: '', category: '' })

    useEffect(() => {
        if (editData) {
            setForm({ name: editData.name || '', category: editData.category || '' })
        } else {
            setForm({ name: '', category: categories?.[0]?.code || '' })
        }
    }, [editData, open])

    const handleSubmit = () => {
        onSave(form)
    }

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>{editData ? 'Edit Brand' : 'Add Brand'}</DialogTitle>
            <DialogContent>
                <TextField
                    fullWidth
                    label="Brand Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    sx={{ mt: 2, mb: 2 }}
                    placeholder="e.g. Maruti Suzuki, Honda"
                />
                <FormControl fullWidth>
                    <InputLabel>Category</InputLabel>
                    <Select
                        value={form.category}
                        label="Category"
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                        {categories?.map((cat) => (
                            <MenuItem key={cat._id} value={cat.code}>{cat.displayName || cat.name}</MenuItem>
                        ))}
                    </Select>
                </FormControl>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={loading}>Cancel</Button>
                <Button
                    variant="contained"
                    onClick={handleSubmit}
                    disabled={!form.name || !form.category || loading}
                >
                    {loading ? <CircularProgress size={20} /> : editData ? 'Update' : 'Create'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

// ============ Model Form Dialog ============
function ModelDialog({ open, onClose, editData, onSave, loading, brands, categories }) {
    const [form, setForm] = useState({ name: '', brand: '', categoryCode: '' })

    const brandNameByCode = useMemo(() => {
        const map = {}
        brands?.forEach((b) => {
            if (b.code) map[b.code] = b.name || ''
        })
        return map
    }, [brands])

    const categoryLabelByCode = useMemo(() => {
        const map = {}
        categories?.forEach((c) => {
            if (c.code) map[c.code] = c.displayName || c.name || c.code
        })
        return map
    }, [categories])

    const selectedBrand = useMemo(() => {
        if (!form.brand) return null
        return brands?.find(
            (b) => b.name === form.brand || b.code === form.brand
        ) || null
    }, [brands, form.brand])

    const brandCategories = selectedBrand?.categories || []

    useEffect(() => {
        if (editData) {
            const brandName =
                editData.brand ||
                brandNameByCode[editData.brandCode] ||
                editData.brandCode ||
                ''
            setForm({
                name: editData.name || '',
                brand: brandName,
                categoryCode: editData.categoryCode || '',
            })
        } else {
            setForm({ name: '', brand: '', categoryCode: '' })
        }
    }, [editData, open, brandNameByCode])

    const handleBrandChange = (brandName) => {
        const brand = brands?.find((b) => b.name === brandName)
        const nextCategories = brand?.categories || []
        setForm({
            ...form,
            brand: brandName,
            categoryCode: nextCategories.includes(form.categoryCode)
                ? form.categoryCode
                : (nextCategories[0] || ''),
        })
    }

    const handleSubmit = () => {
        onSave(form)
    }

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>{editData ? 'Edit Model' : 'Add Model'}</DialogTitle>
            <DialogContent>
                <FormControl fullWidth sx={{ mt: 2, mb: 2 }}>
                    <InputLabel>Brand</InputLabel>
                    <Select
                        value={form.brand}
                        label="Brand"
                        onChange={(e) => handleBrandChange(e.target.value)}
                    >
                        {brands?.map((brand) => (
                            <MenuItem key={brand._id} value={brand.name}>{brand.name}</MenuItem>
                        ))}
                    </Select>
                </FormControl>
                <FormControl fullWidth sx={{ mb: 2 }} disabled={!form.brand || brandCategories.length === 0}>
                    <InputLabel>Category</InputLabel>
                    <Select
                        value={form.categoryCode}
                        label="Category"
                        onChange={(e) => setForm({ ...form, categoryCode: e.target.value })}
                    >
                        {brandCategories.map((code) => (
                            <MenuItem key={code} value={code}>
                                {categoryLabelByCode[code] || code}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
                <TextField
                    fullWidth
                    label="Model Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    placeholder="e.g. Swift, City, Pulsar"
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={loading}>Cancel</Button>
                <Button
                    variant="contained"
                    onClick={handleSubmit}
                    disabled={!form.name || !form.brand || !form.categoryCode || loading}
                >
                    {loading ? <CircularProgress size={20} /> : editData ? 'Update' : 'Create'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

// ============ City Form Dialog ============
function CityDialog({ open, onClose, editData, onSave, loading }) {
    const [form, setForm] = useState({ name: '', state: '' })

    useEffect(() => {
        if (editData) {
            setForm({ name: editData.name || '', state: editData.state || '' })
        } else {
            setForm({ name: '', state: '' })
        }
    }, [editData, open])

    const handleSubmit = () => {
        onSave(form)
    }

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>{editData ? 'Edit City' : 'Add City'}</DialogTitle>
            <DialogContent>
                <TextField
                    fullWidth
                    label="City Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    sx={{ mt: 2, mb: 2 }}
                    placeholder="e.g. Mumbai, Delhi"
                />
                <TextField
                    fullWidth
                    label="State"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    required
                    placeholder="e.g. Maharashtra, Delhi"
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={loading}>Cancel</Button>
                <Button
                    variant="contained"
                    onClick={handleSubmit}
                    disabled={!form.name || !form.state || loading}
                >
                    {loading ? <CircularProgress size={20} /> : editData ? 'Update' : 'Create'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

// ============ Delete Confirmation Dialog ============
function DeleteDialog({ open, onClose, onConfirm, itemName, loading }) {
    return (
        <Dialog open={open} onClose={onClose}>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogContent>
                <Alert severity="warning" sx={{ mb: 2 }}>
                    This action cannot be undone.
                </Alert>
                <Typography>
                    Are you sure you want to delete <strong>{itemName}</strong>?
                </Typography>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={loading}>Cancel</Button>
                <Button
                    variant="contained"
                    color="error"
                    onClick={onConfirm}
                    disabled={loading}
                >
                    {loading ? <CircularProgress size={20} /> : 'Delete'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

// ============ Main Component ============
export default function MasterData() {
    const queryClient = useQueryClient()
    const { showSnackbar } = useUIStore()
    const permissions = usePermissions()
    const [tab, setTab] = useState(0)

    // Dialog state
    const [categoryDialog, setCategoryDialog] = useState({ open: false, editData: null })
    const [brandDialog, setBrandDialog] = useState({ open: false, editData: null })
    const [modelDialog, setModelDialog] = useState({ open: false, editData: null })
    const [cityDialog, setCityDialog] = useState({ open: false, editData: null })
    const [deleteDialog, setDeleteDialog] = useState({ open: false, type: '', id: '', name: '' })

    // Search state (preserved while navigating within each tab)
    const [brandSearch, setBrandSearch] = useState('')
    const [modelSearch, setModelSearch] = useState('')
    const [modelCategoryFilter, setModelCategoryFilter] = useState('')
    const [citySearch, setCitySearch] = useState('')

    // Data queries
    const { data: categories } = useQuery('categories', publicAPI.getCategories)
    const { data: brands } = useQuery('brands', () => publicAPI.getBrands(''))
    const { data: models } = useQuery('models', () => publicAPI.getModels(''))
    const { data: cities } = useQuery('cities', publicAPI.getCities)

    const categoryList = categories?.data?.categories || []
    const brandList = brands?.data?.brands || []
    const modelList = models?.data?.models || []
    const cityList = cities?.data?.cities || []

    const brandNameByCode = useMemo(() => {
        const map = {}
        brandList.forEach((b) => {
            if (b.code) map[b.code] = b.name || ''
        })
        return map
    }, [brandList])

    const categoryLabelByCode = useMemo(() => {
        const map = {}
        categoryList.forEach((c) => {
            if (c.code) map[c.code] = c.displayName || c.name || c.code
        })
        return map
    }, [categoryList])

    const filteredBrandList = useMemo(() => {
        const q = brandSearch.trim().toLowerCase()
        if (!q) return brandList
        return brandList.filter((brand) => (brand.name || '').toLowerCase().includes(q))
    }, [brandList, brandSearch])

    const filteredModelList = useMemo(() => {
        const q = modelSearch.trim().toLowerCase()
        return modelList.filter((model) => {
            if (modelCategoryFilter && model.categoryCode !== modelCategoryFilter) {
                return false
            }
            if (!q) return true
            const nameMatch = (model.name || '').toLowerCase().includes(q)
            const brandCode = model.brandCode || model.brand || ''
            const brandCodeMatch = brandCode.toLowerCase().includes(q)
            const brandName = brandNameByCode[brandCode] || ''
            const brandNameMatch = brandName.toLowerCase().includes(q)
            const categoryLabel = categoryLabelByCode[model.categoryCode] || model.categoryCode || ''
            const categoryMatch = categoryLabel.toLowerCase().includes(q)
            return nameMatch || brandCodeMatch || brandNameMatch || categoryMatch
        })
    }, [modelList, modelSearch, modelCategoryFilter, brandNameByCode, categoryLabelByCode])

    const filteredCityList = useMemo(() => {
        const q = citySearch.trim().toLowerCase()
        if (!q) return cityList
        return cityList.filter((city) => (city.name || '').toLowerCase().includes(q))
    }, [cityList, citySearch])

    // ---- Category Mutations ----
    const createCategoryMutation = useMutation(
        (data) => masterDataAPI.createCategory(data),
        {
            onSuccess: () => {
                showSnackbar('Category created successfully', 'success')
                queryClient.invalidateQueries('categories')
                setCategoryDialog({ open: false, editData: null })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to create category', 'error'),
        }
    )
    const updateCategoryMutation = useMutation(
        ({ id, data }) => masterDataAPI.updateCategory(id, data),
        {
            onSuccess: () => {
                showSnackbar('Category updated successfully', 'success')
                queryClient.invalidateQueries('categories')
                setCategoryDialog({ open: false, editData: null })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to update category', 'error'),
        }
    )
    const deleteCategoryMutation = useMutation(
        (id) => masterDataAPI.deleteCategory(id),
        {
            onSuccess: () => {
                showSnackbar('Category deleted successfully', 'success')
                queryClient.invalidateQueries('categories')
                setDeleteDialog({ open: false, type: '', id: '', name: '' })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to delete category', 'error'),
        }
    )

    // ---- Brand Mutations ----
    const createBrandMutation = useMutation(
        (data) => masterDataAPI.createBrand(data),
        {
            onSuccess: () => {
                showSnackbar('Brand created successfully', 'success')
                queryClient.invalidateQueries('brands')
                setBrandDialog({ open: false, editData: null })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to create brand', 'error'),
        }
    )
    const updateBrandMutation = useMutation(
        ({ id, data }) => masterDataAPI.updateBrand(id, data),
        {
            onSuccess: () => {
                showSnackbar('Brand updated successfully', 'success')
                queryClient.invalidateQueries('brands')
                setBrandDialog({ open: false, editData: null })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to update brand', 'error'),
        }
    )
    const deleteBrandMutation = useMutation(
        (id) => masterDataAPI.deleteBrand(id),
        {
            onSuccess: () => {
                showSnackbar('Brand deleted successfully', 'success')
                queryClient.invalidateQueries('brands')
                setDeleteDialog({ open: false, type: '', id: '', name: '' })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to delete brand', 'error'),
        }
    )

    // ---- Model Mutations ----
    const createModelMutation = useMutation(
        (data) => masterDataAPI.createModel(data),
        {
            onSuccess: () => {
                showSnackbar('Model created successfully', 'success')
                queryClient.invalidateQueries('models')
                setModelDialog({ open: false, editData: null })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to create model', 'error'),
        }
    )
    const updateModelMutation = useMutation(
        ({ id, data }) => masterDataAPI.updateModel(id, data),
        {
            onSuccess: () => {
                showSnackbar('Model updated successfully', 'success')
                queryClient.invalidateQueries('models')
                setModelDialog({ open: false, editData: null })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to update model', 'error'),
        }
    )
    const deleteModelMutation = useMutation(
        (id) => masterDataAPI.deleteModel(id),
        {
            onSuccess: () => {
                showSnackbar('Model deleted successfully', 'success')
                queryClient.invalidateQueries('models')
                setDeleteDialog({ open: false, type: '', id: '', name: '' })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to delete model', 'error'),
        }
    )

    // ---- City Mutations ----
    const createCityMutation = useMutation(
        (data) => masterDataAPI.createCity(data),
        {
            onSuccess: () => {
                showSnackbar('City created successfully', 'success')
                queryClient.invalidateQueries('cities')
                setCityDialog({ open: false, editData: null })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to create city', 'error'),
        }
    )
    const updateCityMutation = useMutation(
        ({ id, data }) => masterDataAPI.updateCity(id, data),
        {
            onSuccess: () => {
                showSnackbar('City updated successfully', 'success')
                queryClient.invalidateQueries('cities')
                setCityDialog({ open: false, editData: null })
            },
            onError: (err) => showSnackbar(err.message || 'Failed to update city', 'error'),
        }
    )

    // ---- Handlers ----
    const handleSaveCategory = (form) => {
        if (categoryDialog.editData) {
            updateCategoryMutation.mutate({ id: categoryDialog.editData._id, data: form })
        } else {
            createCategoryMutation.mutate(form)
        }
    }

    const handleSaveBrand = (form) => {
        if (brandDialog.editData) {
            updateBrandMutation.mutate({ id: brandDialog.editData._id, data: form })
        } else {
            createBrandMutation.mutate(form)
        }
    }

    const handleSaveModel = (form) => {
        if (modelDialog.editData) {
            updateModelMutation.mutate({ id: modelDialog.editData._id, data: form })
        } else {
            createModelMutation.mutate(form)
        }
    }

    const handleSaveCity = (form) => {
        if (cityDialog.editData) {
            updateCityMutation.mutate({ id: cityDialog.editData._id, data: form })
        } else {
            createCityMutation.mutate(form)
        }
    }

    const handleDelete = () => {
        const { type, id } = deleteDialog
        if (type === 'category') deleteCategoryMutation.mutate(id)
        else if (type === 'brand') deleteBrandMutation.mutate(id)
        else if (type === 'model') deleteModelMutation.mutate(id)
    }

    const isDeleting = deleteCategoryMutation.isLoading || deleteBrandMutation.isLoading || deleteModelMutation.isLoading

    return (
        <Box>
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" fontWeight={700} gutterBottom>
                    Master Data Management
                </Typography>
                <Typography color="textSecondary">
                    Manage categories, brands, models, and cities
                </Typography>
            </Box>

            <Paper>
                <Tabs value={tab} onChange={(e, newValue) => setTab(newValue)}>
                    <Tab label={`Categories (${categoryList.length})`} />
                    <Tab label={`Brands (${brandList.length})`} />
                    <Tab label={`Models (${modelList.length})`} />
                    <Tab label={`Cities (${cityList.length})`} />
                </Tabs>

                {/* ========== CATEGORIES TAB ========== */}
                <TabPanel value={tab} index={0}>
                    <Box sx={{ p: 2 }}>
                        <Button
                            variant="contained"
                            startIcon={<Add />}
                            sx={{ mb: 2 }}
                            onClick={() => setCategoryDialog({ open: true, editData: null })}
                        >
                            Add Category
                        </Button>
                        <TableContainer>
                            <Table>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Code</TableCell>
                                        <TableCell>Name</TableCell>
                                        <TableCell>Display Name</TableCell>
                                        <TableCell>Active</TableCell>
                                        <TableCell align="right">Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {categoryList.map((cat) => (
                                        <TableRow key={cat._id} hover>
                                            <TableCell>
                                                <Chip label={cat.code} size="small" variant="outlined" />
                                            </TableCell>
                                            <TableCell>{cat.name}</TableCell>
                                            <TableCell>{cat.displayName}</TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={cat.isActive ? 'Active' : 'Inactive'}
                                                    size="small"
                                                    color={cat.isActive ? 'success' : 'default'}
                                                />
                                            </TableCell>
                                            <TableCell align="right">
                                                <Tooltip title="Edit">
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => setCategoryDialog({ open: true, editData: cat })}
                                                    >
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                {permissions.canDeleteMasterData && (
                                                    <Tooltip title="Delete">
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            onClick={() => setDeleteDialog({
                                                                open: true,
                                                                type: 'category',
                                                                id: cat._id,
                                                                name: cat.name,
                                                            })}
                                                        >
                                                            <Delete fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {categoryList.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                                                <Typography color="textSecondary">No categories found. Add your first category.</Typography>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Box>
                </TabPanel>

                {/* ========== BRANDS TAB ========== */}
                <TabPanel value={tab} index={1}>
                    <Box sx={{ p: 2 }}>
                        <Box
                            sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                mb: 2,
                                gap: 2,
                                flexWrap: 'wrap',
                            }}
                        >
                            <TextField
                                size="small"
                                placeholder="Search brands..."
                                value={brandSearch}
                                onChange={(e) => setBrandSearch(e.target.value)}
                                sx={{ flex: 1, maxWidth: 360, minWidth: 200 }}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <Search fontSize="small" color="action" />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                            <Button
                                variant="contained"
                                startIcon={<Add />}
                                onClick={() => setBrandDialog({ open: true, editData: null })}
                            >
                                Add Brand
                            </Button>
                        </Box>
                        <TableContainer>
                            <Table>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Name</TableCell>
                                        <TableCell>Category</TableCell>
                                        <TableCell>Active</TableCell>
                                        <TableCell align="right">Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {filteredBrandList.map((brand) => (
                                        <TableRow key={brand._id} hover>
                                            <TableCell fontWeight={600}>{brand.name}</TableCell>
                                            <TableCell>
                                                <Chip label={brand.category} size="small" variant="outlined" />
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={brand.isActive ? 'Active' : 'Inactive'}
                                                    size="small"
                                                    color={brand.isActive ? 'success' : 'default'}
                                                />
                                            </TableCell>
                                            <TableCell align="right">
                                                <Tooltip title="Edit">
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => setBrandDialog({ open: true, editData: brand })}
                                                    >
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                {permissions.canDeleteMasterData && (
                                                    <Tooltip title="Delete">
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            onClick={() => setDeleteDialog({
                                                                open: true,
                                                                type: 'brand',
                                                                id: brand._id,
                                                                name: brand.name,
                                                            })}
                                                        >
                                                            <Delete fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {filteredBrandList.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                                                <Typography color="textSecondary">
                                                    {brandSearch.trim()
                                                        ? 'No brands found'
                                                        : 'No brands found. Add your first brand.'}
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Box>
                </TabPanel>

                {/* ========== MODELS TAB ========== */}
                <TabPanel value={tab} index={2}>
                    <Box sx={{ p: 2 }}>
                        <Box
                            sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                mb: 2,
                                gap: 2,
                                flexWrap: 'wrap',
                            }}
                        >
                            <TextField
                                size="small"
                                placeholder="Search models..."
                                value={modelSearch}
                                onChange={(e) => setModelSearch(e.target.value)}
                                sx={{ flex: 1, maxWidth: 360, minWidth: 200 }}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <Search fontSize="small" color="action" />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                            <Button
                                variant="contained"
                                startIcon={<Add />}
                                onClick={() => setModelDialog({ open: true, editData: null })}
                            >
                                Add Model
                            </Button>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                            <Chip
                                label="All"
                                size="small"
                                color={!modelCategoryFilter ? 'primary' : 'default'}
                                variant={!modelCategoryFilter ? 'filled' : 'outlined'}
                                onClick={() => setModelCategoryFilter('')}
                            />
                            {categoryList.map((cat) => (
                                <Chip
                                    key={cat.code}
                                    label={cat.displayName || cat.name}
                                    size="small"
                                    color={modelCategoryFilter === cat.code ? 'primary' : 'default'}
                                    variant={modelCategoryFilter === cat.code ? 'filled' : 'outlined'}
                                    onClick={() => setModelCategoryFilter(cat.code)}
                                />
                            ))}
                        </Box>
                        <TableContainer>
                            <Table>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Name</TableCell>
                                        <TableCell>Brand</TableCell>
                                        <TableCell>Category</TableCell>
                                        <TableCell>Active</TableCell>
                                        <TableCell align="right">Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {filteredModelList.map((model) => {
                                        const brandCode = model.brandCode || model.brand || ''
                                        const brandLabel = brandNameByCode[brandCode] || brandCode
                                        const categoryLabel =
                                            categoryLabelByCode[model.categoryCode] || model.categoryCode || '—'
                                        return (
                                        <TableRow key={model._id} hover>
                                            <TableCell>{model.name}</TableCell>
                                            <TableCell>
                                                <Chip label={brandLabel} size="small" variant="outlined" />
                                            </TableCell>
                                            <TableCell>
                                                <Chip label={categoryLabel} size="small" variant="outlined" />
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={model.isActive ? 'Active' : 'Inactive'}
                                                    size="small"
                                                    color={model.isActive ? 'success' : 'default'}
                                                />
                                            </TableCell>
                                            <TableCell align="right">
                                                <Tooltip title="Edit">
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => setModelDialog({ open: true, editData: model })}
                                                    >
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                {permissions.canDeleteMasterData && (
                                                    <Tooltip title="Delete">
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            onClick={() => setDeleteDialog({
                                                                open: true,
                                                                type: 'model',
                                                                id: model._id,
                                                                name: model.name,
                                                            })}
                                                        >
                                                            <Delete fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                        )
                                    })}
                                    {filteredModelList.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                                                <Typography color="textSecondary">
                                                    {modelSearch.trim() || modelCategoryFilter
                                                        ? 'No models found'
                                                        : 'No models found. Add your first model.'}
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Box>
                </TabPanel>

                {/* ========== CITIES TAB ========== */}
                <TabPanel value={tab} index={3}>
                    <Box sx={{ p: 2 }}>
                        <Box
                            sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                mb: 2,
                                gap: 2,
                                flexWrap: 'wrap',
                            }}
                        >
                            <TextField
                                size="small"
                                placeholder="Search cities..."
                                value={citySearch}
                                onChange={(e) => setCitySearch(e.target.value)}
                                sx={{ flex: 1, maxWidth: 360, minWidth: 200 }}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <Search fontSize="small" color="action" />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                            <Button
                                variant="contained"
                                startIcon={<Add />}
                                onClick={() => setCityDialog({ open: true, editData: null })}
                            >
                                Add City
                            </Button>
                        </Box>
                        <TableContainer>
                            <Table>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Name</TableCell>
                                        <TableCell>State</TableCell>
                                        <TableCell>Active</TableCell>
                                        <TableCell align="right">Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {filteredCityList.map((city) => (
                                        <TableRow key={city._id} hover>
                                            <TableCell>{city.name}</TableCell>
                                            <TableCell>{city.state}</TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={city.isActive ? 'Active' : 'Inactive'}
                                                    size="small"
                                                    color={city.isActive ? 'success' : 'default'}
                                                />
                                            </TableCell>
                                            <TableCell align="right">
                                                <Tooltip title="Edit">
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => setCityDialog({ open: true, editData: city })}
                                                    >
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {filteredCityList.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                                                <Typography color="textSecondary">
                                                    {citySearch.trim()
                                                        ? 'No cities found'
                                                        : 'No cities found. Add your first city.'}
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Box>
                </TabPanel>
            </Paper>

            {/* ========== DIALOGS ========== */}
            <CategoryDialog
                open={categoryDialog.open}
                onClose={() => setCategoryDialog({ open: false, editData: null })}
                editData={categoryDialog.editData}
                onSave={handleSaveCategory}
                loading={createCategoryMutation.isLoading || updateCategoryMutation.isLoading}
            />
            <BrandDialog
                open={brandDialog.open}
                onClose={() => setBrandDialog({ open: false, editData: null })}
                editData={brandDialog.editData}
                onSave={handleSaveBrand}
                loading={createBrandMutation.isLoading || updateBrandMutation.isLoading}
                categories={categoryList}
            />
            <ModelDialog
                open={modelDialog.open}
                onClose={() => setModelDialog({ open: false, editData: null })}
                editData={modelDialog.editData}
                onSave={handleSaveModel}
                loading={createModelMutation.isLoading || updateModelMutation.isLoading}
                brands={brandList}
                categories={categoryList}
            />
            <CityDialog
                open={cityDialog.open}
                onClose={() => setCityDialog({ open: false, editData: null })}
                editData={cityDialog.editData}
                onSave={handleSaveCity}
                loading={createCityMutation.isLoading || updateCityMutation.isLoading}
            />
            <DeleteDialog
                open={deleteDialog.open}
                onClose={() => setDeleteDialog({ open: false, type: '', id: '', name: '' })}
                onConfirm={handleDelete}
                itemName={deleteDialog.name}
                loading={isDeleting}
            />
        </Box>
    )
}
