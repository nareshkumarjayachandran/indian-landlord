import { describe,it,expect } from 'vitest';
import { completedBoostSchema,isFeatured,boostEnd } from '@/lib/boost-rules';
import { validSignature } from '@/lib/paddle.server';
const payment={id:'txn_abc123',status:'completed',currency_code:'INR',custom_data:{userId:'11111111-1111-4111-8111-111111111111',purchaseId:'22222222-2222-4222-8222-222222222222'},items:[{quantity:1,price:{id:'pri_test',unit_price:{amount:'99900',currency_code:'INR'},billing_cycle:null}}],details:{totals:{total:'99900',discount:'0'}}};
describe('Featured boost payment rules',()=>{
 it('accepts one-time INR 999 completed payments',()=>expect(completedBoostSchema.safeParse(payment).success).toBe(true));
 it('rejects an incomplete payment',()=>expect(completedBoostSchema.safeParse({...payment,status:'paid'}).success).toBe(false));
 it('rejects the wrong amount',()=>expect(completedBoostSchema.safeParse({...payment,details:{totals:{total:'9900',discount:'0'}}}).success).toBe(false));
 it('rejects discounted boosts',()=>expect(completedBoostSchema.safeParse({...payment,details:{totals:{total:'99900',discount:'99900'}}}).success).toBe(false));
 it('rejects multiple boost quantities',()=>expect(completedBoostSchema.safeParse({...payment,items:[{...payment.items[0],quantity:2}]}).success).toBe(false));
 it('requires a purchase attribution',()=>expect(completedBoostSchema.safeParse({...payment,custom_data:{userId:payment.custom_data.userId}}).success).toBe(false));
 it('gives exactly 30 days from activation',()=>expect(boostEnd('2026-12-27T16:00:00.000Z')).toBe('2027-01-26T16:00:00.000Z'));
 it('expires featured placement at its end',()=>{const now=Date.parse('2027-01-26T16:00:00Z');expect(isFeatured('2027-01-26T16:00:01Z',now)).toBe(true);expect(isFeatured('2027-01-26T16:00:00Z',now)).toBe(false);expect(isFeatured(null,now)).toBe(false);});
 it('verifies signatures and rejects tampering and replay',async()=>{const now=Date.parse('2026-12-27T16:00:00Z');const ts=String(now/1000);const body='{"event_type":"transaction.completed"}';const secret='test-signature-key-only';const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${ts}:${body}`)));const signature=`ts=${ts};h1=${Array.from(bytes).map(b=>b.toString(16).padStart(2,'0')).join('')}`;expect(await validSignature(body,signature,secret,now)).toBe(true);expect(await validSignature(body+'x',signature,secret,now)).toBe(false);expect(await validSignature(body,signature,secret,now+301000)).toBe(false);expect(await validSignature(body,'',secret,now)).toBe(false);});
});
