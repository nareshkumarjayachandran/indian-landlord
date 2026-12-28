import { describe,it,expect } from 'vitest';
import { homeMatchingEnabled,cosineSimilarity,rankHomes,homeText,type MatchHome } from '@/lib/home-matching';
const homes:MatchHome[]=[{id:'a',name:'City apartment',city:'Chennai',locality:'OMR',type:'Apartment',purpose:'Rent',price:25000,beds:2,area:900,ready:true},{id:'b',name:'Garden villa',city:'Bangalore',locality:'Whitefield',type:'Villa',purpose:'Buy',price:9000000,beds:3,area:1500,ready:false}];
describe('AI home matching',()=>{
 it('keeps Gateway usage paused for the free-only requirement',()=>{expect(homeMatchingEnabled).toBe(false);});
 it('ranks by seeker preference similarity rather than catalogue order',()=>{expect(rankHomes(homes,[0,1],[[1,0],[0,1]]).map(x=>x.id)).toEqual(['b','a']);});
 it('keeps only the best three provided homes',()=>{expect(rankHomes([...homes,...homes],[1,0],[[1,0],[0,1],[1,1],[0,1]])).toHaveLength(3);});
 it('does not invent commute, verification or availability details',()=>{expect(rankHomes(homes,[1,0],[[1,0],[0,1]])[0]?.details).toBe('Apartment · Chennai · 2 bedrooms · Ready to move');});
 it('distinguishes rent and buying prices in property meaning',()=>{expect(homeText(homes[0]!)).toContain('INR 25000 per month');expect(homeText(homes[1]!)).not.toContain('per month');});
 it('rejects partial or invalid AI vectors instead of fake scores',()=>{expect(()=>rankHomes(homes,[1,0],[[1,0]])).toThrow();expect(()=>cosineSimilarity([1],[1,2])).toThrow();expect(()=>cosineSimilarity([NaN],[1])).toThrow();});
});
