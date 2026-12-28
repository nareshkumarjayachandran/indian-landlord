import { z } from 'zod';
export const AI_PRODUCT_ID = 'property_ai_agent';
export const AI_PRICE_ID = 'property_ai_agent_monthly';
export const AI_MONTHLY_RUPEES = 299;
export const AI_HOURLY_REQUESTS = 20;
export const subscriptionRowSchema = z.object({status:z.string(),price_id:z.string(),product_id:z.string(),environment:z.enum(['sandbox','live']),current_period_end:z.string().nullable()});
export function subscriptionAccess(row: z.infer<typeof subscriptionRowSchema> | null, environment: 'sandbox'|'live', now=Date.now()) {
  if (!row || row.environment!==environment || row.price_id!==AI_PRICE_ID || row.product_id!==AI_PRODUCT_ID) return false;
  if (row.current_period_end && Date.parse(row.current_period_end)<=now) return false;
  return ['active','trialing','past_due'].includes(row.status) || (row.status==='canceled' && !!row.current_period_end && Date.parse(row.current_period_end)>now);
}
export function aiRateAllowed(recentCount:number) {return recentCount<AI_HOURLY_REQUESTS;}
export const providerSubscriptionSchema=z.object({id:z.string().regex(/^sub_[a-z0-9]+$/),customer_id:z.string(),status:z.enum(['active','trialing','past_due','paused','canceled']),custom_data:z.object({userId:z.string().uuid()}).nullable(),items:z.array(z.object({price:z.object({id:z.string()})})).min(1),current_billing_period:z.object({starts_at:z.string(),ends_at:z.string()}).nullable(),scheduled_change:z.object({action:z.string()}).nullable().optional()});
