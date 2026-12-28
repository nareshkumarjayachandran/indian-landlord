import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { AgentMessage } from './agent-rules';
export const getAIHistory=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data,error}=await context.supabase.from('ai_messages').select('id,role,content,created_at').eq('user_id',context.userId).order('created_at',{ascending:false}).limit(200);if(error)throw new Error('Your AI conversation could not be loaded.');return {messages:((data??[]) as AgentMessage[]).reverse()};
});
export const clearAIHistory=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {error}=await context.supabase.from('ai_messages').delete().eq('user_id',context.userId);if(error)throw new Error('Your AI conversation could not be cleared.');return {cleared:true};
});
