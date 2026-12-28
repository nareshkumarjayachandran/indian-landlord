import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { guidePreferencesSchema } from './property-guide';
import { visiblePropertyAlert } from './property-alerts';
export const getPropertyAlerts=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data:memory,error}=await context.supabase.from('guide_preferences').select('preferences,alert_enabled').eq('user_id',context.userId).maybeSingle();if(error)throw new Error('Your saved search could not be loaded.');
 const parsed=guidePreferencesSchema.safeParse(memory?.preferences??{});const preferences=parsed.success?parsed.data:{};
 const {data:rows,error:noticeError}=await context.supabase.from('property_notifications').select('id,listing_id,created_at,read_at,property_listings(id,name,city,locality,property_type,purpose,price,beds,area,ready,status)').eq('user_id',context.userId).order('created_at',{ascending:false}).order('id').limit(50);
 if(noticeError)throw new Error('Your property alerts could not be loaded.');
 const notifications=(rows??[]).flatMap(row=>{const h=row.property_listings;if(!h)return [];const home={...h,type:h.property_type,price:Number(h.price),sample:false};return visiblePropertyAlert(home,preferences)?[{id:row.id,created_at:row.created_at,read_at:row.read_at,home}]:[];});
 return {preferences,enabled:memory?.alert_enabled??false,notifications,email:context.claims['email'] as string|undefined,checkedAt:new Date().toISOString()};
});
export const savePropertyAlert=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({query:z.string().trim().min(3).max(1200),enabled:z.boolean()})).handler(async({data,context})=>{
 const {readPreferences}=await import('./property-guide');const preferences=readPreferences(data.query);
 if(!Object.keys(preferences).length)throw new Error('Include a city, budget or property type for your alert.');
 const {error}=await context.supabase.from('guide_preferences').upsert({user_id:context.userId,preferences,alert_enabled:data.enabled,updated_at:new Date().toISOString()});if(error)throw new Error('Your alert preferences could not be saved.');
 if(data.enabled){const {currentGuideHomes}=await import('./agent.server');const homes=await currentGuideHomes(context.supabase,preferences);const live=homes.filter(h=>h.sample===false);if(live.length){const {supabaseAdmin}=await import('@/integrations/supabase/client.server');const {error:insertError}=await supabaseAdmin.from('property_notifications').upsert(live.map(h=>({user_id:context.userId,listing_id:h.id})),{onConflict:'user_id,listing_id',ignoreDuplicates:true});if(insertError)throw new Error('Search saved, but current alerts could not be added. Refresh to try again.');}}
 return {saved:true};
});
export const togglePropertyAlerts=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({enabled:z.boolean()})).handler(async({data,context})=>{
 const {error}=await context.supabase.from('guide_preferences').update({alert_enabled:data.enabled}).eq('user_id',context.userId);if(error)throw new Error('Alert setting could not be changed.');return {saved:true};
});
export const markPropertyAlertRead=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async({data,context})=>{
 const {error}=await context.supabase.from('property_notifications').update({read_at:new Date().toISOString()}).eq('id',data.id).eq('user_id',context.userId);if(error)throw new Error('This alert could not be marked read.');return {saved:true};
});
