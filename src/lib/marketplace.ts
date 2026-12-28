import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { properties, filterProperties, type Property, type Filters } from './properties';
import { getPaddleEnvironment } from './paddle';
import { isFeatured } from './boost-rules';
import type { Tables } from '@/integrations/supabase/types';
export async function listingToProperty(row:Omit<Tables<'property_listings'>,'featured_active'|'test_featured_active'>,includeVideo=false):Promise<Property>{
 const path=row.photo_paths[0];let image='';if(path){const {data,error}=await supabase.storage.from('property-photos').createSignedUrl(path,3600);if(error)throw new Error('The property photo could not load. Please try again.');image=data?.signedUrl??'';}
 let videoPlaybackUrl='';if(includeVideo&&row.video_path){const {data,error}=await supabase.storage.from('property-videos').createSignedUrl(row.video_path,3600);if(error)throw new Error('The property video could not load. Please try again.');videoPlaybackUrl=data?.signedUrl??'';}
 const {data:badges,error:badgeError}=await supabase.rpc('listing_badges',{listing_id:row.id});if(badgeError)throw new Error('Verification status could not load.');
 return {videoPlaybackUrl,videoUrl:row.video_url,featured:isFeatured(getPaddleEnvironment()==='sandbox'?row.test_featured_until:row.featured_until),contactVerified:badges?.[0]?.contact_verified??false,reraVerified:badges?.[0]?.rera_verified??false,id:row.id,name:row.name,city:row.city,locality:row.locality,type:row.property_type,purpose:row.purpose,price:Number(row.price),beds:row.beds,baths:row.baths,area:row.area,image,tag:'OWNER LISTING',ready:row.ready,description:row.description,sample:false};
}
export async function getProperty(id:string){const sample=properties.find(p=>p.id===id);if(sample)return sample;if(!/^[0-9a-f-]{36}$/i.test(id))return null;const {data,error}=await supabase.from('property_listings').select('*').eq('id',id).eq('status','published').maybeSingle();if(error)throw new Error('Unable to load this property. Please try again.');return data?listingToProperty(data,true):null;}
export const propertyOptions=(id:string)=>queryOptions({queryKey:['property',id],queryFn:()=>getProperty(id),staleTime:60000});
export const catalogOptions=(filters:Filters={},page=1)=>queryOptions({queryKey:['catalog',filters,page],queryFn:async()=>{
 let query=supabase.from('property_listings').select('*',{count:'exact'}).eq('status','published');
 const q=(filters.q??'').replace(/[^\p{L}\p{N}\s-]/gu,'').trim().slice(0,80);if(q)query=query.or(`name.ilike.%${q}%,city.ilike.%${q}%,locality.ilike.%${q}%`);
 if(filters.purpose)query=query.eq('purpose',filters.purpose==='New projects'?'Buy':filters.purpose);
 if(filters.type&&filters.type!=='All')query=query.eq('property_type',filters.type);
 if(filters.budget&&Number.isFinite(Number(filters.budget)))query=query.lte('price',Number(filters.budget));
 if(filters.purpose==='New projects')query=query.eq('ready',false);else if(filters.ready==='yes')query=query.eq('ready',true);
 query=filters.sort==='low'||filters.sort==='high'?query.order('price',{ascending:filters.sort==='low'}).order('id'):query.order(getPaddleEnvironment()==='sandbox'?'test_featured_active':'featured_active',{ascending:false}).order('created_at',{ascending:false}).order('id');
 const offset=(Math.max(1,page)-1)*24;const {data,error,count}=await query.range(offset,offset+23);if(error)throw new Error('Unable to load live listings. Please try again.');
 const live=await Promise.all((data??[]).map(row=>listingToProperty(row)));let sample=filterProperties(properties,{...filters,purpose:filters.purpose==='New projects'?'Buy':filters.purpose});if(filters.purpose==='New projects')sample=sample.filter(p=>!p.ready);
 const combined=page===1?[...live,...sample]:live;if(filters.sort==='low')combined.sort((a,b)=>a.price-b.price);if(filters.sort==='high')combined.sort((a,b)=>b.price-a.price);
 return {items:combined,more:offset+(data?.length??0)<(count??0),liveCount:count??0};
},staleTime:30000});
export function validatePhoto(file:Pick<File,'size'|'type'>){if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use a JPG, PNG or WebP photo.');if(file.size>5*1024*1024)throw new Error('Each photo must be 5 MB or smaller.');}
export function extension(file:File){return file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg'}
export function pageHead(title:string,description:string){return {meta:[{title:`${title} — Indian Landlord`},{name:'description',content:description},{property:'og:title',content:`${title} — Indian Landlord`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}}
