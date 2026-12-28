import { generateEmbeddings, GatewayError } from '@lovable.dev/ai-gateway';
import { homeText, rankHomes, type MatchHome } from './home-matching';
export async function matchHomes(preferences: string, homes: MatchHome[]) {
  if (!homes.length) return { matches: [], error: 'No published or sample properties remain on this results page.' };
  try {
    const response = await generateEmbeddings({model:'google/gemini-embedding-2',input:[preferences,...homes.map(homeText)],encoding_format:'float'});
    const entries=[...response.data].sort((a,b)=>a.index-b.index);
    if(entries.length!==homes.length+1 || entries.some((item,i)=>item.index!==i || typeof item.embedding==='string'))throw new Error('Invalid embedding response.');
    const vectors=entries.map(item=>typeof item.embedding==='string'?[]:item.embedding);
    return {matches:rankHomes(homes,vectors[0]??[],vectors.slice(1)),error:''};
  } catch (error) {
    console.error('Home matching failed',error instanceof GatewayError ? {code:error.code,ids:error.ids} : error);
    return {matches:[],error:'AI matching is unavailable right now. Your preferences are kept here; use the usual filters or try again later.'};
  }
}
