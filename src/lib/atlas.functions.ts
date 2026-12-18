import { createServerFn } from '@tanstack/react-start'
import { cities, districts } from '../../db/schema'
import { eq, sql } from 'drizzle-orm'

export const listCities = createServerFn({method:'GET'}).handler(async()=>{
  const {db} = await import('../../db')
  const results = await db.select({city:cities.name}).from(cities).groupBy(cities.name)
  return results.map(record=>record.city)
})

export const listDistricts = createServerFn({method:'GET'})
  .validator((city: string)=>{
    if(typeof city!=='string' || !city.trim() || city.length>120) throw Error('Invalid city')
    return city
  }).handler(async({data})=>{
    const {db} = await import('../../db')
    return db.select({id:districts.id, name:districts.name, approximate:sql<boolean>`jsonb_array_length(${districts.geography}->'outline') = 0`, point:sql<string>`${districts.geography}->>'point'`}).from(districts).where(eq(districts.city,data)).orderBy(districts.id)
  })

export const getDistrict = createServerFn({method:'GET'})
  .validator((id:number)=>{
    if(!Number.isSafeInteger(id)||id<1) throw Error('Invalid district')
    return id
  }).handler(async({data})=>{
    const {db} = await import('../../db')
    const [result] = await db.select().from(districts).where(eq(districts.id,data)).limit(1)
    return result ?? null
  })
