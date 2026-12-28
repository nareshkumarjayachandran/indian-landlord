import { readFileSync } from 'node:fs';
import { createClient,type SupabaseClient } from '@supabase/supabase-js';
import { beforeAll,afterAll,describe,it,expect } from 'vitest';
import type { Database } from '@/integrations/supabase/types';
// Opt-in live RLS checks against a temporary test account. Never run as a real customer.
const statePath=process.env['MARKETPLACE_TEST_STORAGE_STATE'];
describe.skipIf(!statePath)('Marketplace access and first-listing rules',()=>{
 let client:SupabaseClient<Database>;let anon:SupabaseClient<Database>;let uid='';let listingId='';let videoPath='';
 beforeAll(async()=>{
  const state=JSON.parse(readFileSync(statePath!,'utf8'));
  const entry=state.origins.flatMap((o:{localStorage:{name:string;value:string}[]})=>o.localStorage).find((e:{name:string})=>e.name.endsWith('auth-token'));
  if(!entry)throw new Error('Temporary test session required');
  const session=JSON.parse(entry.value);uid=session.user.id;
  const env=readFileSync('.env','utf8');const value=(key:string)=>env.match(new RegExp(`^${key}=["']?([^"'\\n]+)`, 'm'))?.[1]??'';
  const url=value('VITE_SUPABASE_URL');const key=value('VITE_SUPABASE_PUBLISHABLE_KEY');
  client=createClient<Database>(url,key,{global:{headers:{Authorization:`Bearer ${session.access_token}`}},auth:{persistSession:false,autoRefreshToken:false}});
  anon=createClient<Database>(url,key,{auth:{persistSession:false}});
  const {data,error}=await client.from('property_listings').insert({owner_id:uid,name:'Temporary access rule check',city:'Bangalore',locality:'Test locality',property_type:'Apartment',purpose:'Buy',price:1000000,area:1000,status:'published'}).select('id').single();
  if(error)throw error;listingId=data.id;
 });
 afterAll(async()=>{if(videoPath){const {error}=await client.storage.from('property-videos').remove([videoPath]);if(error)throw error;}if(listingId){const {error}=await client.from('property_listings').delete().eq('id',listingId);if(error)throw error;}});
 it('rejects unsafe video links even outside the form',async()=>{const {error}=await client.from('property_listings').update({video_url:'javascript:alert(1)'}).eq('id',listingId);expect(error).not.toBeNull()});
 it('rejects another owners video path',async()=>{const {error}=await client.from('property_listings').update({video_path:`11111111-1111-4111-8111-111111111111/${listingId}/video.mp4`}).eq('id',listingId);expect(error).not.toBeNull()});
 it('keeps an uploaded pending video private',async()=>{
  videoPath=`${uid}/${listingId}/access-check.mp4`;
  const upload=await client.storage.from('property-videos').upload(videoPath,new Uint8Array([0,0,0,1]),{contentType:'video/mp4'});expect(upload.error).toBeNull();
  const update=await client.from('property_listings').update({video_path:videoPath}).eq('id',listingId);expect(update.error).toBeNull();
  const owner=await client.storage.from('property-videos').createSignedUrl(videoPath,60);expect(owner.error).toBeNull();
  const guest=await anon.storage.from('property-videos').createSignedUrl(videoPath,60);expect(guest.error).not.toBeNull();
 });
 it('keeps an untrusted account first listing pending',async()=>{const {data,error}=await client.from('property_listings').select('status').eq('id',listingId).single();expect(error).toBeNull();expect(data?.status).toBe('pending')});
 it('hides pending listings from signed-out visitors',async()=>{const {data,error}=await anon.from('property_listings').select('id').eq('id',listingId);expect(error).toBeNull();expect(data).toEqual([])});
 it('does not let an owner bypass pending review',async()=>{const {data,error}=await client.from('property_listings').update({status:'published'}).eq('id',listingId).select('status').single();expect(error).toBeNull();expect(data?.status).toBe('pending')});
 it('prevents customers granting themselves trusted publishing',async()=>{const {error}=await client.from('advertiser_checks').upsert({user_id:uid,trusted:true});expect(error).not.toBeNull()});
 it('requires administrator authority to approve listings',async()=>{const {error}=await client.rpc('review_listing',{listing_id:listingId,approve:true});expect(error).not.toBeNull()});
 it('does not reveal contact details for a hidden listing',async()=>{const {data,error}=await client.rpc('contact_advertiser',{listing_id:listingId,reveal:true});expect(error).not.toBeNull();expect(data).toBeNull()});
 it('does not allow self-awarded featured dates',async()=>{const {error}=await client.from('property_listings').update({test_featured_until:'2030-01-01T00:00:00Z'}).eq('id',listingId);expect(error).not.toBeNull()});
 it('does not allow buying a boost on a pending listing',async()=>{const {error}=await client.rpc('begin_boost',{listing_uuid:listingId,payment_environment:'sandbox'});expect(error).not.toBeNull()});
 it('does not allow direct paid boost insertion',async()=>{const {error}=await client.from('boost_purchases').insert({user_id:uid,listing_id:listingId,environment:'sandbox',status:'active'});expect(error).not.toBeNull()});
 it('does not allow self-confirming payment',async()=>{const {error}=await client.rpc('activate_boost',{purchase_uuid:'11111111-1111-4111-8111-111111111111',payment_transaction:'txn_fake',payment_environment:'sandbox'});expect(error).not.toBeNull()});
 it('does not allow enquiry recipients to be impersonated directly',async()=>{const {error}=await client.from('enquiries').insert({listing_id:listingId,owner_id:uid,buyer_id:uid,buyer_name:'Fake lead',buyer_email:'test@example.com',message:'Bypass contact validation'});expect(error).not.toBeNull()});
});
