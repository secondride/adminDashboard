import { useRef, useState } from 'react'
import axios from 'axios'
import { Box, Button, Chip, CircularProgress, IconButton, Tooltip, Typography, Divider } from '@mui/material'
import { Delete, Star, StarBorder, CloudUpload } from '@mui/icons-material'
import { listingsAPI } from '../../api/endpoints'
import { useUIStore } from '../../store'
import PhotoZoomViewer from './PhotoZoomViewer'

export default function ListingPhotoManager({ listing, onChanged }) {
    const { showSnackbar } = useUIStore()
    const fileRef = useRef(null)
    const [busy, setBusy] = useState(false)
    const [zoomIndex, setZoomIndex] = useState(null)
    const images = (listing.media?.images || []).map((i) => i.url || i)
    const primary = listing.media?.primaryImage

    const run = async (fn, okMsg) => {
        setBusy(true)
        try {
            const res = await fn()
            onChanged(res.data.listing)
            showSnackbar(okMsg, 'success')
        } catch (e) {
            showSnackbar(e?.message || 'Photo update failed', 'error')
        } finally {
            setBusy(false)
        }
    }

    const upload = (files) =>
        run(async () => {
            const urls = []
            for (const file of files) {
                const { data } = await listingsAPI.presignImage(listing._id, { fileName: file.name, fileType: file.type })
                // Plain axios: S3 must not receive our Authorization header
                await axios.put(data.uploadUrl, file, { headers: { 'Content-Type': file.type } })
                urls.push(data.fileUrl)
            }
            return listingsAPI.addImages(listing._id, urls)
        }, 'Photos uploaded')

    return (
        <>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="subtitle2" color="textSecondary">Photos ({images.length})</Typography>
                <Button size="small" startIcon={busy ? <CircularProgress size={14} /> : <CloudUpload />} disabled={busy} onClick={() => fileRef.current.click()}>
                    Upload photos
                </Button>
                <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={(e) => {
                        const files = Array.from(e.target.files || [])
                        e.target.value = ''
                        if (files.length) upload(files)
                    }}
                />
            </Box>
            <Divider sx={{ my: 1 }} />
            {images.length === 0 && <Typography color="textSecondary">No photos</Typography>}
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                {images.map((url, i) => (
                    <Box key={url} sx={{ width: 120 }}>
                        <Tooltip title="Click to zoom">
                            <Box
                                component="img"
                                src={url}
                                alt=""
                                onClick={() => setZoomIndex(i)}
                                sx={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 1, cursor: 'zoom-in', border: url === primary ? '2px solid #1976d2' : '1px solid #e0e0e0', transition: 'transform 0.15s', '&:hover': { transform: 'scale(1.04)' } }}
                            />
                        </Tooltip>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            {url === primary ? (
                                <Chip label="Primary" size="small" color="primary" />
                            ) : (
                                <Tooltip title="Make primary">
                                    <span>
                                        <IconButton size="small" disabled={busy} onClick={() => run(() => listingsAPI.setPrimaryImage(listing._id, url), 'Primary photo updated')}>
                                            <StarBorder fontSize="small" />
                                        </IconButton>
                                    </span>
                                </Tooltip>
                            )}
                            <Tooltip title="Delete photo">
                                <span>
                                    <IconButton
                                        size="small"
                                        color="error"
                                        disabled={busy}
                                        onClick={() => window.confirm('Remove this photo from the listing? (The previous version stays in history.)') && run(() => listingsAPI.removeImage(listing._id, url), 'Photo removed')}
                                    >
                                        <Delete fontSize="small" />
                                    </IconButton>
                                </span>
                            </Tooltip>
                        </Box>
                    </Box>
                ))}
            </Box>
            <PhotoZoomViewer images={images} index={zoomIndex} onClose={() => setZoomIndex(null)} onIndexChange={setZoomIndex} />
        </>
    )
}
