import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
export const getAISubscription=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {currentSubscription}=await import('./subscriptions.server');return currentSubscription(context.supabase,context.userId);
});
export const prepareAISubscription=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {aiPaymentEnvironment,currentSubscription,resolveAIPrice}=await import('./subscriptions.server');
 const state=await currentSubscription(context.supabase,context.userId);if(state.active)throw new Error('You already have an active subscription.');
 const {gatewayFetch}=await import('./paddle.server');const environment=aiPaymentEnvironment();
 const price=await resolveAIPrice(environment);
 const response=await gatewayFetch(environment,'/transactions',{method:'POST',body:JSON.stringify({items:[{price_id:price,quantity:1}],currency_code:'INR',collection_mode:'automatic',custom_data:{userId:context.userId}})});
 const result=await response.json() as {data?:{id:string}};if(!result.data?.id)throw new Error('Checkout could not be prepared.');return {transactionId:result.data.id};
});
export const refreshAISubscription=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {currentSubscription,syncAISubscription}=await import('./subscriptions.server');
 const state=await currentSubscription(context.supabase,context.userId);
 if(state.subscription)await syncAISubscription(String(state.subscription.paddle_subscription_id),state.environment,context.userId);
 return currentSubscription(context.supabase,context.userId);
});
export const cancelAISubscription=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {currentSubscription,syncAISubscription}=await import('./subscriptions.server');const state=await currentSubscription(context.supabase,context.userId);
 if(!state.subscription)throw new Error('No subscription found.');
 const id=String(state.subscription.paddle_subscription_id);
 if(state.subscription.cancel_at_period_end || state.subscription.status==='canceled')return {scheduled:true};
 const {gatewayFetch}=await import('./paddle.server');await gatewayFetch(state.environment,`/subscriptions/${id}/cancel`,{method:'POST',body:JSON.stringify({effective_from:'next_billing_period'})});
 await syncAISubscription(id,state.environment,context.userId);return {scheduled:true};
});
