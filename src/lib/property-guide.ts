import { z } from 'zod';
import type { MatchHome } from './home-matching';
import { priceLabel } from './properties';

export const guidePreferencesSchema = z.object({
  city: z.string().max(80).optional(),
  type: z.enum(['Apartment', 'Villa', 'Office', 'Land / Plot']).optional(),
  purpose: z.enum(['Buy', 'Rent', 'Commercial']).optional(),
  maxPrice: z.number().nonnegative().optional(),
  minPrice: z.number().nonnegative().optional(),
  beds: z.number().int().min(0).max(30).optional(),
  ready: z.boolean().optional(),
});
export type GuidePreferences = z.infer<typeof guidePreferencesSchema>;
const aliases: Record<string, string> = { bangalore:'Bangalore', bengaluru:'Bangalore', mumbai:'Mumbai', bombay:'Mumbai', chennai:'Chennai', madras:'Chennai', hyderabad:'Hyderabad', pune:'Pune', 'delhi ncr':'Delhi NCR', delhi:'Delhi NCR', coimbatore:'Coimbatore', madurai:'Madurai', kochi:'Kochi', kolkata:'Kolkata' };

/** Merge only explicitly stated fields; follow-ups never silently relax a constraint. */
export function readPreferences(text: string, previous: GuidePreferences = {}): GuidePreferences {
  const p = /\b(reset|start over|forget my preferences)\b/i.test(text) ? {} : {...previous};
  const q = text.toLowerCase().replace(/,/g, '');
  const namedCity = Object.entries(aliases).find(([alias]) => new RegExp(`\\b${alias}\\b`).test(q));
  if (namedCity) p.city = namedCity[1];
  else {
    const location = q.match(/\bin\s+([a-z][a-z ]{1,60}?)(?=\s+(?:under|below|within|with|for|and|only|budget|above|up to)\b|[.!?]|$)/)?.[1]?.trim();
    if (location && !/^(a |an |the |my |this |india$)/.test(location)) p.city = location.replace(/\b\w/g,c=>c.toUpperCase());
  }
  if (/\b(apartment|flat)s?\b/.test(q)) p.type = 'Apartment';
  if (/\bvillas?\b/.test(q)) p.type = 'Villa';
  if (/\b(offices?|workspace|commercial)\b/.test(q)) p.type = 'Office';
  if (/\b(land|plots?)\b/.test(q)) {p.type = 'Land / Plot'; delete p.beds;}
  if (/\b(buy|buying|purchase|sale)\b/.test(q)) p.purpose = 'Buy';
  if (/\b(rent|renting|rental|lease)\b/.test(q)) p.purpose = 'Rent';
  if (/\bcommercial\b/.test(q) && !/\b(buy|rent|sale|lease)\b/.test(q)) p.purpose = 'Commercial';
  const beds = q.match(/\b(\d+)\s*(?:[- ]?bed(?:room)?s?|bhk)\b/)?.[1];
  if (beds && p.type !== 'Land / Plot' && Number(beds) <= 30) p.beds = Number(beds);
  if (/\b(ready[ -]to[ -]move|move[ -]in[ -]ready)\b/.test(q)) p.ready = !/\b(not ready|not ready[ -]to|non[ -]ready)\b/.test(q);
  if (/\b(under construction|not ready)\b/.test(q)) p.ready = false;
  const amount = /(?:₹\s*|rs\.?\s*|inr\s*)?(\d+(?:\.\d+)?)\s*(crores?|cr\b|lakhs?|lacs?|lac\b|lakh\b|k\b|thousand)?/;
  for (const [field, pattern] of [['maxPrice', /(?:under|below|within|up to|upto|maximum|max|budget(?: of)?)\s*/], ['minPrice', /(?:above|over|minimum|min)\s*/]] as const) {
    const m = q.match(new RegExp(pattern.source + amount.source));
    if (m && !/^(?:\s*[- ]?(?:bhk|bed))/.test(q.slice((m.index??0)+m[0].length))) {
      const unit = m[2]??'';
      p[field] = Number(m[1]) * (/^(cr|crore)/.test(unit)?10000000:/^(la)/.test(unit)?100000:/^(k|thousand)/.test(unit)?1000:1);
    }
  }
  if (/\b(any city|all cities)\b/.test(q)) delete p.city;
  if (/\b(any type|all types)\b/.test(q)) delete p.type;
  if (/\b(any bedrooms|any bhk)\b/.test(q)) delete p.beds;
  if (/\b(no budget|any budget)\b/.test(q)) {delete p.maxPrice;delete p.minPrice;}
  if (/\b(any readiness|ready or not)\b/.test(q)) delete p.ready;
  return guidePreferencesSchema.parse(p);
}
export function fitsPreferences(home: MatchHome, p: GuidePreferences) {
  return (!p.city || home.city.toLowerCase()===p.city.toLowerCase()) && (!p.type || home.type===p.type) && (!p.purpose || home.purpose===p.purpose) && (p.maxPrice===undefined || home.price<=p.maxPrice) && (p.minPrice===undefined || home.price>=p.minPrice) && (p.beds===undefined || home.beds===p.beds) && (p.ready===undefined || home.ready===p.ready);
}
export function preferenceSummary(p: GuidePreferences) {
  return [p.city,p.purpose,p.type,p.beds!==undefined?`${p.beds} bedrooms`:'',p.minPrice!==undefined?`at least ₹${p.minPrice.toLocaleString('en-IN')}`:'',p.maxPrice!==undefined?`up to ₹${p.maxPrice.toLocaleString('en-IN')}`:'',p.ready!==undefined?(p.ready?'ready to move':'not ready to move'):''].filter(Boolean).join(' · ') || 'No search preferences saved yet';
}
export function exactMatches(homes: MatchHome[], p: GuidePreferences, limit=3) {
  return homes.filter(h=>fitsPreferences(h,p)).sort((a,b)=>Number(a.sample!==false)-Number(b.sample!==false)||a.price-b.price||a.id.localeCompare(b.id)).slice(0,limit);
}
function safeText(s: string) {return s.replace(/[\[\]()*_`<>\\\n\r]/g,' ').slice(0,160);}
export function guideReply(p: GuidePreferences, homes: MatchHome[], question: string) {
  const summary = `**Your saved search:** ${preferenceSummary(p)}.`;
  if (/\b(call|phone|email|enquir|contact)/i.test(question)) return `${summary}\n\nOpen a real property's details below to send an enquiry to the advertiser’s Inbox. Select “View phone number” for an advertiser who has opted in, then tap the number to call. I cannot place calls or send emails automatically; email alerts are not active. Sample listings have no advertiser.\n\n${recommendations(homes)}`;
  if (!Object.keys(p).length) return 'I’m your built-in property guide, not a general AI. Tell me your city, buy or rent, budget, bedrooms, property type and readiness. I save those preferences for follow-ups. For example: “Buy a 2 BHK apartment in Bangalore under 1 crore”.';
  return `${summary}\n\n${recommendations(homes)}\n\nI checked current published listing details for this request. Samples are illustrative, not live offers. I match only city, budget, bedrooms, type, purpose and readiness—not commute, amenities or ownership. Confirm availability and documents with the advertiser. Say “reset” to start a new search.`;
}
function recommendations(homes: MatchHome[]) {
  if (!homes.length) return 'No exact matches for your saved requirements. I have not loosened them. Change a preference, for example “any budget” or “any type”, and ask again.';
  return homes.map(h=>`- [${safeText(h.name)}](/property/${encodeURIComponent(h.id)}) — ${safeText(h.city)}, ${priceLabel(h)}, ${safeText(h.type)}${h.beds?`, ${h.beds} bedrooms`:''}, ${h.ready?'ready to move':'not ready to move'}. **${h.sample!==false?'Sample listing':'Owner-supplied · unverified'}**. ${h.sample===false?'Open details to enquire or view opt-in phone contact.':''}`).join('\n');
}
