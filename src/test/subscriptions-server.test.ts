import { describe,it,expect,vi,beforeEach } from 'vitest';
const {gatewayFetch,admin}=vi.hoisted(()=>({gatewayFetch:vi.fn(),admin:{from:vi.fn()}}));
vi.mock('../lib/paddle.server',()=>({gatewayFetch}));
vi.mock('@/integrations/supabase/client.server',()=>({supabaseAdmin:admin}));
import {resolveAIPrice,syncAISubscription} from '../lib/subscriptions.server';
const userId='00000000-0000-4000-8000-000000000001';
const price={id:'pri_test',unit_price:{amount:'29900',currency_code:'INR'},billing_cycle:{interval:'month',frequency:1}};
const sub={id:'sub_test',customer_id:'ctm_test',status:'active',custom_data:{userId},items:[{price:{id:'pri_test'}}],current_billing_period:{starts_at:'2026-12-28T12:00:00Z',ends_at:'2027-01-28T12:00:00Z'},scheduled_change:null};
beforeEach(()=>{vi.resetAllMocks();gatewayFetch.mockImplementation(async(_env:string,path:string)=>new Response(JSON.stringify({data:path.startsWith('/prices')?[price]:sub})));});
describe('provider-confirmed AI subscription',()=>{
 it('validates INR 299 and a monthly billing cycle',async()=>expect(await resolveAIPrice('sandbox')).toBe('pri_test'));
 it('rejects a mismatched checkout amount',async()=>{gatewayFetch.mockResolvedValue(new Response(JSON.stringify({data:[{...price,unit_price:{amount:'99900',currency_code:'INR'}}]})));await expect(resolveAIPrice('sandbox')).rejects.toThrow('price');});
 it('rejects yearly billing for monthly access',async()=>{gatewayFetch.mockResolvedValue(new Response(JSON.stringify({data:[{...price,billing_cycle:{interval:'year',frequency:1}}]})));await expect(resolveAIPrice('sandbox')).rejects.toThrow('price');});
 it('does not attribute another customer subscription to the caller',async()=>await expect(syncAISubscription('sub_test','sandbox','00000000-0000-4000-8000-000000000002')).rejects.toThrow('account'));
 it('upserts canonical provider state by subscription id and environment',async()=>{
  const upsert=vi.fn().mockResolvedValue({error:null});const chain={select:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis(),maybeSingle:vi.fn().mockResolvedValue({data:null,error:null}),upsert};admin.from.mockReturnValue(chain);
  expect(await syncAISubscription('sub_test','sandbox',userId)).toEqual({synced:true});
  expect(upsert).toHaveBeenCalledWith(expect.objectContaining({user_id:userId,status:'active',environment:'sandbox',price_id:'property_ai_agent_monthly'}),{onConflict:'paddle_subscription_id'});
 });
});
