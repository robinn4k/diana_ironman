import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import type { Gap, LatLon } from '../domain/gps'
import { t } from '../i18n/es'

/** Mapa de OpenStreetMap. Se carga aparte: quien no use el GPS no lo descarga al abrir la app. */
export default function RouteMap({ segments, gaps, live, className = 'h-72' }: { segments: LatLon[][]; gaps: Gap[]; live?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map>(null)
  const layer = useRef<L.LayerGroup>(null)
  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: !live, scrollWheelZoom: false, dragging: !L.Browser.mobile || !!live, zoomSnap: 0.5 })
    m.attributionControl.setPrefix(false)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(m)
    m.setView([0, 0], 2)
    layer.current = L.layerGroup().addTo(m)
    map.current = m
    return () => { m.remove(); map.current = null }
  }, [live])
  const count = segments.reduce((s, x) => s + x.length, 0)
  useEffect(() => {
    const m = map.current
    const g = layer.current
    if (!m || !g || !count) return
    g.clearLayers()
    for (const s of segments) {
      L.polyline(s, { color: '#ffffff', weight: 9, opacity: 0.9, interactive: false }).addTo(g)
      L.polyline(s, { color: '#ae5369', weight: 5, interactive: false }).addTo(g)
    }
    for (const x of gaps) L.polyline([x.from, x.to], { color: '#503429', weight: 4, dashArray: '2 9', interactive: false }).addTo(g)
    const dot = (p: LatLon, color: string) => L.circleMarker(p, { radius: 8, color: '#ffffff', weight: 3, fillColor: color, fillOpacity: 1, interactive: false }).addTo(g)
    const end = segments.at(-1)!.at(-1)!
    dot(segments[0][0], '#515335')
    dot(end, '#503429')
    if (live) m.setView(end, Math.max(m.getZoom(), 16), { animate: false })
    else m.fitBounds(L.latLngBounds(segments.flat()), { padding: [28, 28], maxZoom: 17, animate: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, live])
  return <div ref={box} role="img" aria-label={t.gps.map} className={`relative z-0 overflow-hidden rounded-3xl bg-sunk ${className}`} />
}
