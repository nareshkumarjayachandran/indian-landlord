import { describe,it,expect } from 'vitest';
import { AI_PRICE_ID,AI_PRODUCT_ID,AI_MONTHLY_RUPEES,subscriptionAccess,aiRateAllowed } from '../lib/subscription-rules';
const now=Date.parse('2026-12-28T12:00:00Z');
const row={product_id:AI_PRODUCT_ID,price_id:AI_PRICE_ID,environment:'sandbox' as const,status:'active',current_period_end:'2027-01-28T12:00:00Z'};
describe('monthly AI access',()=>{
 it('charges the owner-selected INR 299 monthly price',()=>expect(AI_MONTHLY_RUPEES).toBe(299));
 it('requires a subscription',()=>expect(subscriptionAccess(null,'sandbox',now)).toBe(false));
 it('allows paid active access',()=>expect(subscriptionAccess(row,'sandbox',now)).toBe(true));
 it('never uses a test subscription for live access',()=>expect(subscriptionAccess(row,'live',now)).toBe(false));
 it('requires this exact product',()=>expect(subscriptionAccess({...row,price_id:'featured_listing_boost'},'sandbox',now)).toBe(false));
 it('retains canceled access until the paid month ends',()=>expect(subscriptionAccess({...row,status:'canceled'},'sandbox',now)).toBe(true));
 it('ends canceled access at the paid period boundary',()=>expect(subscriptionAccess({...row,status:'canceled',current_period_end:new Date(now).toISOString()},'sandbox',now)).toBe(false));
 it('does not invent a canceled paid period',()=>expect(subscriptionAccess({...row,status:'canceled',current_period_end:null},'sandbox',now)).toBe(false));
 it('keeps access during provider payment retries',()=>expect(subscriptionAccess({...row,status:'past_due'},'sandbox',now)).toBe(true));
 it('blocks paused subscriptions',()=>expect(subscriptionAccess({...row,status:'paused'},'sandbox',now)).toBe(false));
 it('limits AI calls to 20 questions per hour',()=>{expect(aiRateAllowed(19)).toBe(true);expect(aiRateAllowed(20)).toBe(false)});
});
