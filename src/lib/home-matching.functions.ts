import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { homeMatchingEnabled } from './home-matching';
import { properties } from './properties';
export const getHomeMatches=createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
 .inputValidator(z.object({preferences:z.string().trim().min(3).max(1200),ids:z.array(z.string().max(40)).min(1).max(32)}))
 .handler(async({data,context})=>{
  const {setResponseHeader}=await import('@tanstack/react-start/server');
  setResponseHeader('Cache-Control','private, no-store');
  if(!homeMatchingEnabled)return {matches:[],error:'AI matching is paused until the owner approves AI usage costs.'};
  const ids=[...new Set(data.ids)];
  const liveIds=ids.filter(id=>z.uuid().safeParse(id).success);
  const homes=properties.filter(home=>ids.includes(home.id)).map(home=>({...home,sample:true}));
  if(liveIds.length){
   const {data:rows,error}=await context.supabase.from('property_listings').select('id,name,city,locality,property_type,purpose,price,beds,area,ready,description').eq('status','published').in('id',liveIds);
   if(error)throw new Error('Properties could not be checked. Please try again.');
   for(const row of rows??[])homes.push({id:row.id,name:row.name,city:row.city,locality:row.locality,type:row.property_type,purpose:row.purpose,price:Number(row.price),beds:row.beds,area:row.area,ready:row.ready,description:row.description,sample:false,baths:0,image:'',tag:''});
  }
  const {matchHomes}=await import('./home-matching.server');
  return matchHomes(data.preferences,homes);
 });
