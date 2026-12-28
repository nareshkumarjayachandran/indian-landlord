import { describe, it, expect, vi } from 'vitest';
import { readPreferences, exactMatches, guideReply } from '@/lib/property-guide';
import { matchHomes } from '@/lib/home-matching.server';
import { runAgentTurn } from '@/lib/agent.server';
import { properties } from '@/lib/properties';
import type { SupabaseClient } from '@supabase/supabase-js';

describe('built-in property guide',()=>{
 it('understands crore and bedrooms without paid models',()=>{expect(readPreferences('buy a 2 BHK apartment in Bangalore under 1 crore')).toEqual({purpose:'Buy',type:'Apartment',city:'Bangalore',beds:2,maxPrice:10000000});});
 it('understands lakhs, lakh decimals and thousands',()=>{expect(readPreferences('under 50 lakhs').maxPrice).toBe(5000000);expect(readPreferences('under 1.5 lakh').maxPrice).toBe(150000);expect(readPreferences('rent under 30k').maxPrice).toBe(30000);});
 it('recalls preferences and only replaces the fields in a follow-up',()=>{const saved=readPreferences('buy 2 BHK in Bengaluru under 1 crore');expect(readPreferences('only villas',saved)).toEqual({...saved,type:'Villa'});expect(readPreferences('make it 3 BHK',saved).beds).toBe(3);});
 it('never weakens exact requirements for a near match',()=>{const p=readPreferences('ready-to-move 2 bedroom apartment in Bangalore under 1 crore');expect(exactMatches(properties,p)).toEqual([]);expect(guideReply(p,[],'find homes')).toContain('No exact matches');});
 it('supports explicitly relaxing and resetting memory',()=>{const p=readPreferences('villa in Bangalore under 50 lakh');expect(readPreferences('any budget',p).maxPrice).toBeUndefined();expect(readPreferences('reset',p)).toEqual({});});
 it('handles not-ready, new city and land without stale bedroom constraint',()=>{expect(readPreferences('under construction in Salem').ready).toBe(false);expect(readPreferences('in Salem').city).toBe('Salem');expect(readPreferences('only land',{beds:3}).beds).toBeUndefined();});
 it('keeps boundaries inclusive and rent separate from buy',()=>{expect(exactMatches(properties,readPreferences('rent in Pune under 32000')).map(h=>h.id)).toEqual(['8']);expect(exactMatches(properties,readPreferences('buy in Pune under 32000'))).toEqual([]);});
 it('labels samples and never invents automatic contact',()=>{const reply=guideReply({city:'Pune'},[{...properties[7]!,sample:true}],'please phone or email');expect(reply).toContain('Sample listing');expect(reply).toContain('cannot place calls or send emails automatically');});
 it('uses no model calls for results page matching',async()=>{expect((await matchHomes('2 bhk in Bangalore under 1 crore',properties)).matches.map(h=>h.id)).toEqual(['3']);});
 it('refreshes listing prices on every question instead of caching old data',async()=>{
   let price=25000;
   const q={select:()=>q,eq:()=>q,ilike:()=>q,lte:()=>q,gte:()=>q,order:()=>q,limit:async()=>({data:[{id:'live-home',name:'Live apartment',city:'Chennai',locality:'OMR',property_type:'Apartment',purpose:'Rent',price,beds:2,area:900,ready:true}],error:null})};
   const client={from:(table:string)=>table==='property_listings'?q:table==='guide_preferences'?{select:()=>({eq:()=>({maybeSingle:async()=>({data:{preferences:{city:'Chennai',purpose:'Rent'}},error:null})})}),upsert:async()=>({error:null})}:{insert:async()=>({error:null})}} as unknown as SupabaseClient;
   const turn=()=>runAgentTurn({supabase:client,userId:'seeker',message:'show my matches',onDelta:()=>{}});
   expect((await turn()).reply).toContain('₹25,000/mo');
   price=30000;
   const latest=await turn();expect(latest.reply).toContain('₹30,000/mo');expect(latest.reply).not.toContain('₹25,000/mo');
 });
 it('reads current published rows every turn and persists merged preference memory',async()=>{
   const calls:string[]=[];const insert=vi.fn().mockResolvedValue({error:null});const upsert=vi.fn().mockResolvedValue({error:null});
   const query={select:vi.fn().mockReturnThis(),eq:vi.fn().mockImplementation(function(this:unknown,k:string,v:unknown){calls.push(`${k}:${v}`);return query;}),ilike:vi.fn().mockReturnThis(),lte:vi.fn().mockReturnThis(),gte:vi.fn().mockReturnThis(),order:vi.fn().mockReturnThis(),limit:vi.fn().mockResolvedValue({data:[],error:null})};
   const client={from:vi.fn((table:string)=>table==='property_listings'?query:table==='guide_preferences'?{select:()=>({eq:()=>({maybeSingle:async()=>({data:{preferences:{city:'Chennai',maxPrice:5000000}},error:null})})}),upsert}:{insert})} as unknown as SupabaseClient;
   const reply=await runAgentTurn({supabase:client,userId:'seeker',message:'only villas',onDelta:vi.fn()});
   expect(calls).toContain('status:published');expect(calls).toContain('property_type:Villa');expect(upsert.mock.calls[0]?.[0].preferences).toEqual({city:'Chennai',maxPrice:5000000,type:'Villa'});expect(reply.saved).toBe(true);expect(insert).toHaveBeenCalledOnce();
 });
});
