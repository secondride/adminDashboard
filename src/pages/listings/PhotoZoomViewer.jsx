import { useEffect, useRef, useState } from 'react'
import { Box, Dialog, IconButton, Tooltip, Typography } from '@mui/material'
import { Close, ZoomIn, ZoomOut, RestartAlt, ChevronLeft, ChevronRight, OpenInNew } from '@mui/icons-material'

const MIN = 1
const MAX = 5
const STEP = 0.5
const clamp = (z) => Math.min(MAX, Math.max(MIN, z))

// Full-screen photo viewer: zoom with buttons, mouse wheel, double-click (zoom in / reset) or +/- keys; drag to pan when
// zoomed; arrows / ← → to move between photos; Esc closes.
export default function PhotoZoomViewer({ images, index, onClose, onIndexChange }) {
    const open = index !== null && index >= 0 && index < images.length
    const [zoom, setZoom] = useState(1)
    const [pan, setPan] = useState({ x: 0, y: 0 })
    const drag = useRef(null)

    const reset = () => { setZoom(1); setPan({ x: 0, y: 0 }) }
    useEffect(reset, [index])

    const setZoomKeepPan = (z) => {
        const next = clamp(z)
        setZoom(next)
        if (next === 1) setPan({ x: 0, y: 0 })
    }
    const go = (d) => images.length > 1 && onIndexChange((index + d + images.length) % images.length)

    useEffect(() => {
        if (!open) return
        const onKey = (e) => {
            if (e.key === 'ArrowLeft') go(-1)
            else if (e.key === 'ArrowRight') go(1)
            else if (e.key === '+' || e.key === '=') setZoomKeepPan(zoom + STEP)
            else if (e.key === '-') setZoomKeepPan(zoom - STEP)
            else if (e.key === '0') reset()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    })

    if (!open) return null
    const url = images[index]

    const btn = { color: '#fff', bgcolor: 'rgba(255,255,255,0.12)', '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' } }

    return (
        <Dialog open fullScreen onClose={onClose} PaperProps={{ sx: { bgcolor: 'rgba(0,0,0,0.94)' } }}>
            {/* Toolbar */}
            <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2, display: 'flex', alignItems: 'center', gap: 1, p: 1.5 }}>
                <Typography sx={{ color: '#fff', flex: 1, pl: 1 }}>
                    {index + 1} / {images.length} · {Math.round(zoom * 100)}%
                </Typography>
                <Tooltip title="Zoom out (-)"><span><IconButton sx={btn} disabled={zoom <= MIN} onClick={() => setZoomKeepPan(zoom - STEP)}><ZoomOut /></IconButton></span></Tooltip>
                <Tooltip title="Zoom in (+)"><span><IconButton sx={btn} disabled={zoom >= MAX} onClick={() => setZoomKeepPan(zoom + STEP)}><ZoomIn /></IconButton></span></Tooltip>
                <Tooltip title="Reset (0)"><IconButton sx={btn} onClick={reset}><RestartAlt /></IconButton></Tooltip>
                <Tooltip title="Open original in new tab"><IconButton sx={btn} component="a" href={url} target="_blank" rel="noopener noreferrer"><OpenInNew /></IconButton></Tooltip>
                <Tooltip title="Close (Esc)"><IconButton sx={btn} onClick={onClose}><Close /></IconButton></Tooltip>
            </Box>

            {/* Image stage */}
            <Box
                sx={{ position: 'absolute', inset: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: zoom > 1 ? (drag.current ? 'grabbing' : 'grab') : 'zoom-in', userSelect: 'none' }}
                onWheel={(e) => setZoomKeepPan(zoom + (e.deltaY < 0 ? STEP / 2 : -STEP / 2))}
                onDoubleClick={() => (zoom > 1 ? reset() : setZoom(2.5))}
                onPointerDown={(e) => {
                    if (zoom === 1) return
                    e.currentTarget.setPointerCapture(e.pointerId)
                    drag.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
                }}
                onPointerMove={(e) => drag.current && setPan({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y })}
                onPointerUp={() => { drag.current = null }}
            >
                <Box
                    component="img"
                    src={url}
                    alt=""
                    draggable={false}
                    sx={{
                        maxWidth: '92vw',
                        maxHeight: '86vh',
                        objectFit: 'contain',
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                        transition: drag.current ? 'none' : 'transform 0.15s ease-out',
                    }}
                />
            </Box>

            {images.length > 1 && (
                <>
                    <IconButton sx={{ ...btn, position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', zIndex: 2 }} onClick={() => go(-1)}>
                        <ChevronLeft fontSize="large" />
                    </IconButton>
                    <IconButton sx={{ ...btn, position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', zIndex: 2 }} onClick={() => go(1)}>
                        <ChevronRight fontSize="large" />
                    </IconButton>
                </>
            )}
        </Dialog>
    )
}
