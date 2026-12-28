import type { SupabaseClient } from '@supabase/supabase-js';
import { properties } from './properties';
import { exactMatches, guidePreferencesSchema, guideReply, readPreferences, type GuidePreferences } from './property-guide';
export type AgentTurnResult = { reply: string; saved: boolean };

/** Current data is filtered in Cloud, never memorised as a stale catalogue. */
export async function currentGuideHomes(supabase: SupabaseClient, p: GuidePreferences) {
  let query = supabase.from('property_listings').select('id,name,city,locality,property_type,purpose,price,beds,area,ready').eq('status','published');
  if (p.city) query=query.ilike('city',p.city.replace(/[%_]/g,''));
  if (p.type) query=query.eq('property_type',p.type);
  if (p.purpose) query=query.eq('purpose',p.purpose);
  if (p.maxPrice!==undefined) query=query.lte('price',p.maxPrice);
  if (p.minPrice!==undefined) query=query.gte('price',p.minPrice);
  if (p.beds!==undefined) query=query.eq('beds',p.beds);
  if (p.ready!==undefined) query=query.eq('ready',p.ready);
  const {data:rows,error}=await query.order('price',{ascending:true}).order('id',{ascending:true}).limit(5);
  if (error) throw new Error('Current listings could not be checked. Please try again.');
  const live = (rows??[]).map(row=>({id:String(row.id), name:String(row.name), city:String(row.city), locality:String(row.locality), type:String(row.property_type), purpose:String(row.purpose), price:Number(row.price), beds:Number(row.beds), area:Number(row.area), ready:Boolean(row.ready), sample:false}));
  return exactMatches([...live,...properties.map(h=>({...h,sample:true}))],p,5);
}
export async function runAgentTurn({supabase,userId,message,onDelta}: {supabase:SupabaseClient;userId:string;message:string;onDelta:(text:string)=>void}): Promise<AgentTurnResult> {
  const {data:memory,error:memoryError}=await supabase.from('guide_preferences').select('preferences,alert_enabled').eq('user_id',userId).maybeSingle();
  if (memoryError) throw new Error('Your saved preferences could not be loaded.');
  const stored=guidePreferencesSchema.safeParse(memory?.preferences??{});
  const p=readPreferences(message,stored.success?stored.data:{});
  const homes=await currentGuideHomes(supabase,p);
  const {error:saveError}=await supabase.from('guide_preferences').upsert({user_id:userId,preferences:p,alert_enabled:memory?.alert_enabled??false,updated_at:new Date().toISOString()});
  if (saveError) throw new Error('Your preferences could not be saved.');
  const reply=guideReply(p,homes,message);
  const time = Date.now();
  const {error}=await supabase.from('agent_messages').insert([{user_id:userId,role:'user',content:message,created_at:new Date(time).toISOString()},{user_id:userId,role:'assistant',content:reply,created_at:new Date(time+1).toISOString()}]);
  onDelta(reply);
  return {reply,saved:!error};
}
