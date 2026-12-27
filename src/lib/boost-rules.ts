import { z } from 'zod';
import { BOOST_PRICE_INR, BOOST_DURATION_DAYS } from './marketplace-rules';
export const BOOST_PRICE_ID='featured_listing_boost_30_days';
export const paymentEnvironment=z.enum(['sandbox','live']);
export type PaymentEnvironment=z.infer<typeof paymentEnvironment>;
export const completedBoostSchema=z.object({
 id:z.string().regex(/^txn_[a-z0-9]+$/),status:z.literal('completed'),currency_code:z.literal('INR'),
 custom_data:z.object({userId:z.string().uuid(),purchaseId:z.string().uuid()}),
 items:z.array(z.object({quantity:z.literal(1),price:z.object({id:z.string(),unit_price:z.object({amount:z.literal(String(BOOST_PRICE_INR*100)),currency_code:z.literal('INR')}),billing_cycle:z.null()})})).length(1),
 details:z.object({totals:z.object({total:z.string().regex(/^\d+$/).refine(v=>Number(v)>=BOOST_PRICE_INR*100,'Payment total is below the boost price'),discount:z.literal('0')})}),
});
export function isFeatured(until:string|null|undefined,now=Date.now()){return !!until&&Date.parse(until)>now;}
export function boostEnd(start:string){return new Date(Date.parse(start)+BOOST_DURATION_DAYS*86400000).toISOString();}
