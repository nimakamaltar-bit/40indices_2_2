import { useEffect, useRef, useState } from 'react'
import { Expand, LocateFixed, MapPinned, Minus, Plus, X } from 'lucide-react'
import 'leaflet/dist/leaflet.css'
import type { Map as LeafletMap } from 'leaflet'
import type { Area } from '../lib/indicators'
import { number } from '../lib/indicators'

export function AtlasMap({area}:{area:Area}) {
  const ref = useRef<HTMLDivElement>(null)
  const api = useRef<LeafletMap|null>(null)
  const [open,setOpen]=useState(false)
  const [failed,setFailed]=useState(false)
  const geo=area.geography
  useEffect(()=>{
    if(!ref.current || !geo) return
    let active=true
    let resize:ResizeObserver|undefined
    const container=ref.current
    import('leaflet').then(leaflet=>{
      if(!active) return
      const [lon,lat]=geo.point
      const center: [number,number] = [lat,lon]
      const map=leaflet.map(container,{attributionControl:false,zoomControl:false,zoomSnap:0.1,scrollWheelZoom:false,minZoom:5,maxZoom:18})
      api.current=map
      const style={color:'#008e83',weight:2.5,fillColor:'#15bfaf',fillOpacity:.2,dashArray:geo.outline.length?'7 5':'4 6'}
      const layer = geo.outline.length ? leaflet.polygon(geo.outline.map(ring=>ring.map(([lng,latitude]):[number,number]=>[latitude,lng])),style) : leaflet.circle(center,{...style,radius:600})
      const base=leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19, className:'street-tiles'})
      base.on('tileerror',()=>{if(active)setFailed(true)})
      base.on('tileload',()=>{if(active)setFailed(false)})
      if(area.id===1 && area.name==='نارمک' && area.city==='تهران'){
        const extent = leaflet.latLngBounds([lat-.014459,lon-.0285],[lat+.014459,lon+.0285])
        const photo=leaflet.imageOverlay('/img/narmak.webp',extent,{pane:'tilePane',zIndex:5}).addTo(map)
        function showTiles(){
          if(!extent.contains(map.getBounds()) || map.getZoom()>15.4){
            base.addTo(map)
            base.once('load',()=>{if(active && !extent.contains(map.getBounds()))photo.remove()})
          }
        }
        map.on('moveend',showTiles)
      }else base.addTo(map)
      layer.addTo(map)
      const marker=leaflet.marker(center,{icon:leaflet.divIcon({className:'pin',html:'<span></span>',iconSize:[34,42],iconAnchor:[17,40]}),title:area.name}).addTo(map)
      const label=document.createElement('span')
      label.textContent=area.name
      marker.bindTooltip(label,{permanent:true,direction:'bottom',offset:[0,6],className:'pin-label'})
      const fit=()=>{
        map.invalidateSize({pan:false})
        map.fitBounds(layer.getBounds(), {padding:[Math.min(container.clientWidth*.17,102),Math.min(52,container.clientHeight*.2)],animate:false,maxZoom:16})
      }
      resize=new ResizeObserver(fit)
      resize.observe(container)
      fit()
    }).catch(()=>{if(active)setFailed(true)})
    return ()=>{active=false;resize?.disconnect();api.current?.remove();api.current=null}
  },[geo,area])
  useEffect(()=>{
    if(!open) return
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false)}
    document.body.classList.add('map-open')
    window.addEventListener('keydown',close)
    return ()=>{window.removeEventListener('keydown',close);document.body.classList.remove('map-open')}
  },[open])
  if(!geo) return <div className="no-map"><MapPinned/><strong>محدوده‌ای در اطلس پیدا نشد</strong><p>نام شهر و محله را بررسی کنید یا یکی از پیشنهادها را برگزینید. جست‌وجوی اسناد آنلاین به مرز نقشه وابسته نیست.</p></div>
  return <div className="map-holder">
    <section className={`map-box ${open?'enlarged':''}`} aria-label={`نقشه محله ${area.name}`}>
      <div className="map-canvas" ref={ref}/>
      <button className="map-btn expand" aria-label={open?'بستن نقشه':'بزرگ‌نمایی نقشه'} onClick={()=>setOpen(!open)}>{open?<X/>:<Expand/>}</button>
      <div className="zoom"><button aria-label="نزدیک‌تر" onClick={()=>api.current?.zoomIn()}><Plus/></button><button aria-label="دورتر" onClick={()=>api.current?.zoomOut()}><Minus/></button></div>
      <button className="map-btn locate" aria-label="مرکز محله" onClick={()=>api.current?.panTo([geo.point[1],geo.point[0]])}><LocateFixed/></button>
      {failed && <a className="map-warning" href={`https://www.openstreetmap.org/#map=15/${geo.point[1]}/${geo.point[0]}`} target="_blank" rel="noreferrer">مشاهده در نقشهٔ اصلی</a>}
      <a className="attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" dir="ltr">© OpenStreetMap contributors</a>
      <span className="map-meta">{geo.outline.length?`مرز نقشه · ${geo.source}`:'شعاع تقریبی ۶۰۰ متر'} {geo.area!==null && ` · ${number(geo.area,2)} کیلومتر مربع`} {geo.population!==null && ` · جمعیت برآوردی ${number(geo.population)} نفر`}</span>
    </section>
  </div>
}
