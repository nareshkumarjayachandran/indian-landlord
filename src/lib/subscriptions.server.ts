import type { SupabaseClient } from '@supabase/supabase-js';
import { gatewayFetch } from './paddle.server';
import { getPaddleEnvironment } from './paddle';
import { AI_PRICE_ID, AI_PRODUCT_ID, providerSubscriptionSchema, subscriptionAccess, subscriptionRowSchema } from './subscription-rules';
import type { PaymentEnvironment } from './boost-rules';
export function aiPaymentEnvironment(){return getPaddleEnvironment();}
export async function currentSubscription(client:SupabaseClient,userId:string) {
 const environment=aiPaymentEnvironment();
 const {data,error}=await client.from('subscriptions').select('*').eq('user_id',userId).eq('environment',environment).eq('price_id',AI_PRICE_ID).order('created_at',{ascending:false}).limit(1).maybeSingle();
 if(error)throw new Error('Your subscription could not be checked.');
 const parsed=subscriptionRowSchema.safeParse(data);
 return {subscription:data,active:subscriptionAccess(parsed.success?parsed.data:null,environment),environment};
}
export async function resolveAIPrice(env:PaymentEnvironment){
 const response=await gatewayFetch(env,`/prices?external_id=${AI_PRICE_ID}`);
 const parsed=(await response.json()) as {data?:{id:string,unit_price:{amount:string,currency_code:string},billing_cycle:{interval:string,frequency:number}|null}[]};
 const price=parsed.data?.[0];
 if(!price || price.unit_price.amount!=='29900' || price.unit_price.currency_code!=='INR' || price.billing_cycle?.interval!=='month' || price.billing_cycle.frequency!==1)throw new Error('Monthly subscription price is not available.');
 return price.id;
}
/** Re-read provider state: delayed or replayed notifications cannot restore an old status. */
export async function syncAISubscription(id:string,env:PaymentEnvironment,expectedUser?:string){
 if(!/^sub_[a-z0-9]+$/.test(id))throw new Error('Invalid subscription.');
 const response=await gatewayFetch(env,`/subscriptions/${id}`);
 const json=await response.json() as {data:unknown};
 const data=providerSubscriptionSchema.parse(json.data);
 if(data.items.length!==1 || data.items[0]?.price.id!==await resolveAIPrice(env))return {synced:false};
 if(!data.custom_data?.userId || (expectedUser && expectedUser!==data.custom_data.userId))throw new Error('Subscription account does not match.');
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const {data:previous,error:readError}=await supabaseAdmin.from('subscriptions').select('user_id,current_period_start,current_period_end').eq('paddle_subscription_id',id).eq('environment',env).maybeSingle();
 if(readError)throw readError;
 if(previous && previous.user_id!==data.custom_data.userId)throw new Error('Subscription ownership cannot change.');
 const {error}=await supabaseAdmin.from('subscriptions').upsert({user_id:data.custom_data.userId,paddle_subscription_id:id,paddle_customer_id:data.customer_id,product_id:AI_PRODUCT_ID,price_id:AI_PRICE_ID,status:data.status,current_period_start:data.current_billing_period?.starts_at??previous?.current_period_start??null,current_period_end:data.current_billing_period?.ends_at??previous?.current_period_end??null,cancel_at_period_end:data.scheduled_change?.action==='cancel',environment:env,event_at:new Date().toISOString()},{onConflict:'paddle_subscription_id'});
 if(error)throw error;
 return {synced:true};
}
