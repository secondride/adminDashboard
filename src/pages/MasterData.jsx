import { useState } from 'react'
import { useQuery } from 'react-query'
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
} from '@mui/material'
import { Edit, Delete, Add } from '@mui/icons-material'
import { publicAPI } from '../api/endpoints'

function TabPanel({ children, value, index }) {
    return value === index ? <Box sx={{ py: 3 }}>{children}</Box> : null
}

export default function MasterData() {
    const [tab, setTab] = useState(0)

    const { data: categories } = useQuery('categories', publicAPI.getCategories)
    const { data: brands } = useQuery('brands', () => publicAPI.getBrands(''))
    const { data: cities } = useQuery('cities', publicAPI.getCities)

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
                    <Tab label="Categories" />
                    <Tab label="Brands" />
                    <Tab label="Models" />
                    <Tab label="Cities" />
                </Tabs>

                <TabPanel value={tab} index={0}>
                    <Box sx={{ p: 2 }}>
                        <Button variant="contained" startIcon={<Add />} sx={{ mb: 2 }}>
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
                                    {categories?.data?.categories?.map((cat) => (
                                        <TableRow key={cat._id}>
                                            <TableCell>{cat.code}</TableCell>
                                            <TableCell>{cat.name}</TableCell>
                                            <TableCell>{cat.displayName}</TableCell>
                                            <TableCell>{cat.isActive ? 'Yes' : 'No'}</TableCell>
                                            <TableCell align="right">
                                                <Tooltip title="Edit">
                                                    <IconButton size="small">
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Delete">
                                                    <IconButton size="small" color="error">
                                                        <Delete fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Box>
                </TabPanel>

                <TabPanel value={tab} index={1}>
                    <Box sx={{ p: 2 }}>
                        <Button variant="contained" startIcon={<Add />} sx={{ mb: 2 }}>
                            Add Brand
                        </Button>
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
                                    {brands?.data?.brands?.map((brand) => (
                                        <TableRow key={brand._id}>
                                            <TableCell>{brand.name}</TableCell>
                                            <TableCell>{brand.category}</TableCell>
                                            <TableCell>{brand.isActive ? 'Yes' : 'No'}</TableCell>
                                            <TableCell align="right">
                                                <Tooltip title="Edit">
                                                    <IconButton size="small">
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Delete">
                                                    <IconButton size="small" color="error">
                                                        <Delete fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Box>
                </TabPanel>

                <TabPanel value={tab} index={2}>
                    <Box sx={{ p: 2 }}>
                        <Typography variant="body1" color="textSecondary">
                            Model management coming soon...
                        </Typography>
                    </Box>
                </TabPanel>

                <TabPanel value={tab} index={3}>
                    <Box sx={{ p: 2 }}>
                        <Button variant="contained" startIcon={<Add />} sx={{ mb: 2 }}>
                            Add City
                        </Button>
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
                                    {cities?.data?.cities?.map((city) => (
                                        <TableRow key={city._id}>
                                            <TableCell>{city.name}</TableCell>
                                            <TableCell>{city.state}</TableCell>
                                            <TableCell>{city.isActive ? 'Yes' : 'No'}</TableCell>
                                            <TableCell align="right">
                                                <Tooltip title="Edit">
                                                    <IconButton size="small">
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Box>
                </TabPanel>
            </Paper>
        </Box>
    )
}
