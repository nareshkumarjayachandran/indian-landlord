import { completedBoostSchema, BOOST_PRICE_ID, type PaymentEnvironment } from './boost-rules';
import { gatewayFetch } from './paddle.server';
export async function resolveBoostPrice(environment:PaymentEnvironment){const response=await gatewayFetch(environment,`/prices?external_id=${BOOST_PRICE_ID}`);const result=await response.json() as {data?:{id:string,unit_price:{amount:string,currency_code:string}}[]};const price=result.data?.[0];if(!price||price.unit_price.amount!=='99900'||price.unit_price.currency_code!=='INR')throw new Error('Boost price is not available.');return price.id;}
export async function confirmBoost(raw:unknown,environment:PaymentEnvironment,expectedUser?:string){
 const parsed=completedBoostSchema.safeParse(raw);if(!parsed.success)return {active:false};const payment=parsed.data;
 if(expectedUser&&payment.custom_data.userId!==expectedUser)throw new Error('This payment does not belong to your account.');
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const {data:purchase,error}=await supabaseAdmin.from('boost_purchases').select('id,user_id,transaction_id,status,ends_at').eq('id',payment.custom_data.purchaseId).eq('environment',environment).maybeSingle();
 if(error)throw error;if(!purchase||purchase.user_id!==payment.custom_data.userId||purchase.transaction_id!==payment.id)throw new Error('Payment does not match the boost purchase.');
 if(payment.items[0]?.price.id!==await resolveBoostPrice(environment))throw new Error('Incorrect boost product.');
 const result=await supabaseAdmin.rpc('activate_boost',{purchase_uuid:purchase.id,payment_transaction:payment.id,payment_environment:environment});if(result.error)throw result.error;
 return {active:true};
}
