import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { paymentEnvironment } from './boost-rules';
export const prepareBoost=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({listingId:z.string().uuid(),environment:paymentEnvironment})).handler(async({data,context})=>{
 const {data:purchaseId,error}=await context.supabase.rpc('begin_boost',{listing_uuid:data.listingId,payment_environment:data.environment});if(error)throw new Error(error.message);
 const {gatewayFetch}=await import('./paddle.server');const {resolveBoostPrice}=await import('./boosts.server');const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 try{const priceId=await resolveBoostPrice(data.environment);const response=await gatewayFetch(data.environment,'/transactions',{method:'POST',body:JSON.stringify({items:[{price_id:priceId,quantity:1}],currency_code:'INR',custom_data:{userId:context.userId,purchaseId},collection_mode:'automatic'})});const result=await response.json() as {data?:{id:string}};if(!result.data?.id)throw new Error('Checkout could not be prepared.');const {error:saveError}=await supabaseAdmin.from('boost_purchases').update({transaction_id:result.data.id}).eq('id',purchaseId);if(saveError)throw saveError;return {transactionId:result.data.id,purchaseId};}
 catch(error){await supabaseAdmin.from('boost_purchases').update({status:'failed'}).eq('id',purchaseId);throw error;}
});
export const checkBoostPayment=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({purchaseId:z.string().uuid(),environment:paymentEnvironment})).handler(async({data,context})=>{
 const {data:purchase,error}=await context.supabase.from('boost_purchases').select('transaction_id,status').eq('id',data.purchaseId).eq('user_id',context.userId).eq('environment',data.environment).maybeSingle();if(error||!purchase)throw new Error('Boost purchase not found.');if(purchase.status==='active')return {active:true};if(!purchase.transaction_id)return {active:false};const {gatewayFetch}=await import('./paddle.server');const response=await gatewayFetch(data.environment,`/transactions/${purchase.transaction_id}`);const payment=await response.json() as {data:unknown};const {confirmBoost}=await import('./boosts.server');return confirmBoost(payment.data,data.environment,context.userId);
});
