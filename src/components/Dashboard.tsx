import { useState, useRef } from 'react'
import { Download, MapPin, BookOpen } from 'lucide-react'
import { SearchPanel } from './SearchPanel'
import { Overview } from './Overview'
import { AtlasMap } from './AtlasMap'
import { initial } from '../lib/initial'
import { research } from '../lib/research.functions'
import { download, formatted, labels, locationMethods, number, reportFor, sources, type Area, type Findings } from '../lib/indicators'

export function Dashboard(){
  const [area,setArea]=useState<Area>(initial)
  const [findings,setFindings]=useState<Findings>({})
  const [status,setStatus]=useState(-1)
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const version=useRef(0)
  const rows=reportFor(area,findings)
  async function search(){
    const request=++version.current
    setBusy(true);setMessage('در حال بررسی منابع آنلاین…')
    try{
      const result=await research({data:{city:area.city,name:area.name,codes:rows.filter(row=>row.value===null).map(row=>row.code)}})
      if(request!==version.current)return
      setFindings(previous=>({...previous,...result}));setStatus(-1)
      setMessage(Object.keys(result).length?'منابع پیشنهادی را در ردیف‌های «نیازمند بررسی» بررسی کنید.':'در این جست‌وجو دادهٔ مستند و منطبق پیدا نشد.')
    }catch{if(request===version.current)setMessage('جست‌وجو انجام نشد. دوباره تلاش کنید.')}
    finally{if(request===version.current)setBusy(false)}
  }
  return <><header><div><strong><img src="/favicon.svg" alt=""/>محله‌نما</strong><a href="#guide"><BookOpen size={18}/>راهنمای شاخص‌ها</a></div></header><main>
    <SearchPanel select={next=>{version.current++;setArea(next);setFindings({});setStatus(-1);setMessage('');setBusy(false)}}/>
    <div className="heading"><h2><MapPin/>{area.name} <small>، {area.city}</small></h2><button className="action" onClick={()=>download(area,rows)}><Download size={18}/>دانلود گزارش</button></div>
    <div className="overview"><AtlasMap key={area.id} area={area}/><Overview rows={rows} filter={value=>{setStatus(value);document.getElementById('rows')?.scrollIntoView()}} details={()=>document.getElementById('guide')?.scrollIntoView()}/></div>
    <section className="panel report" id="rows"><div className="line-header"><h3>شاخص‌های محله</h3><select aria-label="وضعیت داده" value={status} onChange={event=>setStatus(Number(event.target.value))}><option value={-1}>همهٔ وضعیت‌ها</option>{labels.map((label,index)=><option key={label} value={index}>{label}</option>)}</select></div>
    <p>مقادیر مکانی شامل برآورد هستند. برای مشاهدهٔ روش و منبع، عنوان شاخص را باز کنید.</p>
    <button className="action" disabled={busy||rows.every(row=>row.value!==null)} onClick={search}>جست‌وجوی آنلاین داده‌های ناقص</button> <span role="status">{message}</span>
    {rows.filter(row=>status===-1||row.status===status).sort((first,second)=>Number(Boolean(second.finding))-Number(Boolean(first.finding))||first.status-second.status).map(row=><details key={row.code}><summary><bdi>{row.code}</bdi><strong>{row.title}</strong><small>{row.group}</small><b>{row.value!==null?formatted(row.code,row.value):row.finding?'نیازمند بررسی':labels[row.status]}</b></summary>
    <p>{row.formula} · {row.role}</p><p>منبع مورد نیاز: {row.source}</p>
    {row.inputs&&<p>{row.estimate?'برآورد مکانی':'محاسبه از نقشه'}: {locationMethods[row.code]} ورودی‌ها: {row.inputs.map(value=>number(value,3)).join(' و ')} · <a href="#guide">منابع مکانی</a></p>}
    {row.finding&&<p>{row.finding.evidence} · {row.finding.year} · <a href={row.finding.url} target="_blank" rel="noreferrer">بررسی سند اصلی</a> · {formatted(row.code,row.finding.value)} <button className="action" onClick={()=>setFindings({...findings,[row.code]:{...findings[row.code],confirmed:!findings[row.code].confirmed}})}>{row.finding.confirmed?'لغو تأیید':'سند را بررسی کردم؛ افزودن به گزارش'}</button></p>}
    </details>)}</section>
    <section className="panel report" id="guide"><h3>راهنما و منابع</h3><p>محاسبات مکانی بر اساس <a href={sources.osm}>OpenStreetMap، ۱۷ دسامبر ۲۰۲۶</a> و برای شاخص‌های جمعیتی، شبکهٔ صد متری <a href={sources.world}>WorldPop ۲۰۲۵</a> است. در نبود مرز، شعاع ۶۰۰ متر جایگزین شده است. این برآوردها آمار رسمی نیستند. پوشش نقشه و انتساب نقاط به شهرها ممکن است ناقص باشد.</p><p>دادهٔ ناموجود صفر نیست. هر سرمایه حداقل به سه شاخص از پنج شاخص نیاز دارد. یافته‌های جست‌وجوی هوشمند تنها پس از بررسی منبع و تأیید شما در گزارش این صفحه وارد می‌شوند.</p></section>
    <p>منابع تکمیلی: <a href={sources.admin}>فهرست شهرها</a> · <a href={sources.polygons}>مرزهای IGD</a> · <a href={sources.licence}>© مشارکت‌کنندگان OpenStreetMap</a> · GeoNames (CC BY 4.0)</p>
  </main></>
}
