import type { MatchHome } from './home-matching';
import { fitsPreferences, type GuidePreferences } from './property-guide';
/** Alerts never reveal hidden inventory or silently keep an obsolete match. */
export function visiblePropertyAlert(home:MatchHome & {status:string},preferences:GuidePreferences){return Object.keys(preferences).length>0 && home.status==='published' && fitsPreferences(home,preferences);}
