import { ChartPie, Info } from 'lucide-react'
import { labels, number, type Row } from '../lib/indicators'

export function Overview({rows,filter,details}:{rows:Row[];filter:(status:number)=>void;details:()=>void}) {
  const counts=labels.map((_,index)=>rows.filter(item=>item.status===index).length)
  const segments=counts.map((count,index)=>({count, start:counts.slice(0,index).reduce((prev,next)=>prev+next,0)*2.5}))
  return <section className="summary panel">
    <div className="line-header"><h3><ChartPie/>وضعیت داده‌ها</h3><button className="info" onClick={details} aria-label="توضیح وضعیت شاخص‌ها"><Info/></button></div>
    <div className="chart-content">
      <div className="ring" aria-label="توزیع وضعیت چهل شاخص">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {segments.map(({count,start},index)=>count>0 && <circle key={index} className={`color-${index}`} cx="60" cy="60" r="52" pathLength="100" stroke="currentColor" strokeWidth="14" strokeDasharray={`${count===40?100:count*2.5-0.95} 100`} strokeDashoffset={-start} fill="none"/>)}
        </svg>
        <div><strong>۴۰</strong><span>شاخص</span></div>
      </div>
      <div className="legend">{labels.map((label,index)=><button key={label} onClick={()=>filter(index)}><i className={`color-${index}`}/><span>{label}</span><b>{number(counts[index])}</b></button>)}</div>
    </div>
  </section>
}
