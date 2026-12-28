import type { Property } from './properties';
// Activated on the owner's decision that seekers pay nothing; usage runs on the workspace's AI allowance.
export const homeMatchingEnabled: boolean = true;
export type MatchHome = Pick<Property, 'id'|'name'|'city'|'locality'|'type'|'purpose'|'price'|'beds'|'area'|'ready'|'description'|'sample'>;
export function homeText(home: MatchHome) {
  return `${home.name}. ${home.type} in ${home.locality}, ${home.city}. ${home.purpose}. Price INR ${home.price}${home.purpose === 'Rent' ? ' per month' : ''}. ${home.beds} bedrooms. ${home.area} square feet. ${home.ready ? 'Ready to move' : 'Not ready to move'}. ${(home.description ?? '').slice(0, 1500)}`;
}
export function cosineSimilarity(a: number[], b: number[]) {
  if (!a.length || a.length !== b.length) throw new Error('Invalid matching vectors.');
  let dot = 0, aa = 0, bb = 0;
  for (let i=0;i<a.length;i++) { const x=a[i]??0,y=b[i]??0; if(!Number.isFinite(x)||!Number.isFinite(y))throw new Error('Invalid matching vectors.'); dot+=x*y;aa+=x*x;bb+=y*y; }
  return aa && bb ? dot / Math.sqrt(aa*bb) : 0;
}
export function rankHomes(homes: MatchHome[], query: number[], vectors: number[][]) {
  if(homes.length!==vectors.length)throw new Error('Incomplete matching response.');
  return homes.map((home,i)=>({id:home.id,similarity:cosineSimilarity(query,vectors[i]??[]),details:`${home.type} · ${home.city} · ${home.beds ? `${home.beds} bedrooms · ` : ''}${home.ready ? 'Ready to move' : 'Not ready to move'}`}))
    .sort((a,b)=>b.similarity-a.similarity || a.id.localeCompare(b.id)).slice(0,3);
}
