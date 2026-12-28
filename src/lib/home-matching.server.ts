import { exactMatches, readPreferences, preferenceSummary } from './property-guide';
import type { MatchHome } from './home-matching';
export async function matchHomes(preferences: string, homes: MatchHome[]) {
  const parsed = readPreferences(preferences);
  if (!Object.keys(parsed).length) return {matches:[],error:'Please specify a city, budget, bedrooms, type, buy/rent or readiness.'};
  const matches = exactMatches(homes, parsed).map(home=>({id:home.id,details:preferenceSummary(parsed)}));
  return { matches, error: matches.length?'':'No exact matches on this results page. Change your requirements or search filters.' };
}
