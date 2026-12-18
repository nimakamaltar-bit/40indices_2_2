import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Building2, ChevronDown, LoaderCircle, MapPin, Search, type LucideIcon } from 'lucide-react'
import { getDistrict, listCities, listDistricts } from '../lib/atlas.functions'
import { initial } from '../lib/initial'
import { normalize, type Area } from '../lib/indicators'

type Option = {name:string; id?:number; detail?:string}
type SelectorProps = { label:string; value:string; icon:LucideIcon; options:Option[]; busy?:boolean; onChange:(text:string, id?:number)=>void }

function Selector({label,value,icon:Icon,options,busy,onChange}:SelectorProps) {
  const [open,setOpen] = useState(false)
  const [typed,setTyped] = useState(false)
  const [highlight,setHighlight] = useState(-1)
  const query=typed?normalize(value):''
  const choices=options.filter(option=>normalize(option.name).includes(query)).sort((first,second)=>Number(normalize(second.name).startsWith(query))-Number(normalize(first.name).startsWith(query))).slice(0,80)
  const input=useRef<HTMLInputElement>(null)
  const list=useRef<HTMLDivElement>(null)
  function choose(option:Option){
    onChange(option.name,option.id)
    setOpen(false)
    input.current?.blur()
  }
  function key(event:KeyboardEvent<HTMLInputElement>){
    if(event.key==='Escape')setOpen(false)
    if(event.key==='Enter' && open && choices[highlight]){
      event.preventDefault()
      choose(choices[highlight])
    }
    if(['ArrowDown','ArrowUp'].includes(event.key)){
      event.preventDefault()
      setOpen(true)
      const next=Math.min(choices.length-1,Math.max(0,highlight+(event.key==='ArrowUp'?-1:1)))
      setHighlight(next)
      list.current?.children[next]?.scrollIntoView({block:'nearest'})
    }
  }
  return <div className="selector" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false)}}>
    <Icon size={20}/>
    <input ref={input} maxLength={85} required aria-label={label} placeholder={label} value={value} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={label.replaceAll(' ','-')} autoComplete="off" onFocus={event=>{setTyped(false);setOpen(true);setHighlight(-1);event.target.select()}} onClick={()=>setOpen(true)} onKeyDown={key} onChange={event=>{setOpen(true);setTyped(true);setHighlight(-1);onChange(event.target.value)}}/>
    <button type="button" aria-label={`فهرست ${label}`} onMouseDown={event=>event.preventDefault()} onClick={()=>{if(open){setOpen(false);input.current?.blur()}else input.current?.focus()}}><ChevronDown size={17}/></button>
    {open && <div role="listbox" className="choices" ref={list} id={label.replaceAll(' ','-')}>
      {busy ? <p>در حال دریافت فهرست…</p> : choices.length? choices.map((entry,index)=><button type="button" key={`${entry.id??entry.name}-${index}`} role="option" aria-selected={highlight===index} onMouseDown={event=>event.preventDefault()} onClick={()=>choose(entry)}>{entry.name}{entry.detail&&<small>{entry.detail}</small>}</button>) : <p>در فهرست نیست؛ با دکمهٔ تحلیل، وب را جست‌وجو کنید.</p>}
    </div>}
  </div>
}

const popular=['تهران','مشهد','اصفهان','شیراز','تبریز','کرج','اهواز','قم','رشت','یزد']
const rank=(name:string)=>popular.includes(name)?popular.indexOf(name):100
type Entry=Awaited<ReturnType<typeof listDistricts>>[number]
export function SearchPanel({select}:{select:(area:Area)=>void}) {
  const [city,setCity]=useState(initial.city)
  const [name,setName]=useState(initial.name)
  const [cities,setCities]=useState(popular)
  const [places,setPlaces]=useState<Entry[]>([])
  const [selected,setSelected]=useState<number|undefined>(initial.id)
  const [pending,setPending]=useState(false)
  const [loading,setLoading]=useState(true)
  const [problem,setProblem]=useState('')
  const [retry,setRetry]=useState(0)
  const [failure,setFailure]=useState(false)
  const exactCity=cities.find(option=>normalize(option)===normalize(city))
  useEffect(()=>{
    let active=true
    listCities().then(data=>{
      if(active && data.length)setCities(data.sort((first,second)=>rank(first)-rank(second)||first.localeCompare(second,'fa')))
    }).catch(()=>{if(active)setFailure(true)})
    return ()=>{active=false}
  },[retry])
  useEffect(()=>{
    let active=true
    setPlaces([])
    setLoading(Boolean(exactCity))
    if(!exactCity)return
    const timer=setTimeout(()=>{
      listDistricts({data:exactCity}).then(data=>{
        if(active)setPlaces(data)
      }).catch(()=>{if(active)setFailure(true)}).finally(()=>{if(active)setLoading(false)})
    },130)
    return ()=>{active=false;clearTimeout(timer)}
  },[exactCity,retry])
  const names = new Map<string,number>()
  for(const place of places)names.set(place.name,(names.get(place.name)||0)+1)
  const options=places.map(place=>({name:place.name,id:place.id,detail:(names.get(place.name)??0)>1?`${place.approximate?'تقریبی':'مرز نقشه'} · ${place.point}`:place.approximate?'تقریبی':''}))
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(pending)return
    if(!city.trim()||!name.trim()||![city,name].every(text=>/[آ-ی]/.test(text))){setProblem('نام شهر و محله را به فارسی وارد کنید.');return}
    setProblem('')
    setPending(true)
    try {
      const list=loading && exactCity ? await listDistricts({data:exactCity}) : places
      const matches=list.filter(place=>normalize(place.name)===normalize(name))
      if(!selected && matches.length>1 && matches.filter(place=>!place.approximate).length!==1){setProblem('چند محدوده با این نام وجود دارد. یکی را از فهرست محله انتخاب کنید.');return}
      const id=selected??matches.find(place=>!place.approximate)?.id??matches[0]?.id
      const area=id===initial.id?initial:id?await getDistrict({data:id}):null
      if(id && !area)throw Error('Missing record')
      select(area??{id:0,name:name.trim(),city:exactCity||city.trim(),geography:null})
      if(area){setName(area.name);setCity(area.city);setSelected(area.id)}
    } catch {setProblem('دریافت داده‌های محله ناموفق بود. دوباره تلاش کنید.')} finally {setPending(false)}
  }
  return <section className="hero">
    <div className="landscape"><img src="/.netlify/images?url=/img/tehran.webp&w=1493&fm=webp" onError={event=>{event.currentTarget.src='/img/tehran.webp'}} alt="" fetchPriority="high"/></div>
    <div className="hero-content">
      <h1>تحلیل شاخص‌های محله</h1>
      <p>وضعیت محله‌های ایران را با ۴۰ شاخص در ۸ سرمایه بررسی کنید.</p>
      <form onSubmit={submit}>
        <Selector icon={Building2} label="نام شهر" value={city} options={cities.map(item=>({name:item}))} onChange={text=>{if(normalize(text)!==normalize(city)){setName('');setSelected(undefined)}setCity(text);setProblem('')}}/>
        <Selector icon={MapPin} label="نام محله" value={name} options={options} busy={loading} onChange={(text,id)=>{setName(text);setSelected(id);setProblem('')}}/>
        <button className="analyze" disabled={pending}>{pending?<LoaderCircle className="spin"/>:<Search/>}تحلیل محله</button>
      </form>
      {(problem||failure)&&<div className="form-message" role="alert">{problem||'دریافت فهرست مکانی ممکن نشد.'} {failure&&<button onClick={()=>{setFailure(false);setRetry(retry+1)}}>تلاش مجدد</button>}</div>}
    </div>
  </section>
}
