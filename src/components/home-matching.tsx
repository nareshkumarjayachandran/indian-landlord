import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Compass, LoaderCircle } from 'lucide-react';
import { useAccount } from './account-context';
import { getHomeMatches } from '@/lib/home-matching.functions';
import type { Property } from '@/lib/properties';
import { homeMatchingEnabled } from '@/lib/home-matching';
import { priceLabel } from '@/lib/properties';
export function HomeMatching({homes}:{homes:Property[]}) {
 const [preferences,setPreferences]=useState('');
 const {user,loading}=useAccount();
 const match=useServerFn(getHomeMatches);
 const request=useMutation({mutationFn:match});
 return <section className="home-matching" aria-labelledby="home-matching-title">
  <div className="home-matching-heading"><Compass aria-hidden="true"/><div><span className="eyebrow">FREE SMART MATCHING</span><h2 id="home-matching-title">Find homes that fit your life</h2></div></div>
  <p>Describe your ideal home, budget and location. The built-in guide checks city, budget, bedrooms, type, purpose and readiness with up to 32 properties on this results page, keeping your search filters.</p>
  <form onSubmit={event=>{event.preventDefault();if(!homeMatchingEnabled)return;request.mutate({data:{preferences,ids:homes.slice(0,32).map(home=>home.id)}})}}>
   <label htmlFor="home-preferences">Your home preferences</label>
   <textarea id="home-preferences" value={preferences} maxLength={1200} minLength={3} required onChange={event=>setPreferences(event.target.value)} placeholder="A ready-to-move 2-bedroom apartment in Bangalore, within ₹1 crore…"/>
   {!homeMatchingEnabled&&<p role="status">Property matching is unavailable. The regular search filters remain available.</p>}
   <div className="home-matching-actions">{user?<button className="primary-button" disabled={!homeMatchingEnabled||loading||request.isPending||!homes.length||preferences.trim().length<3}>{request.isPending?<><LoaderCircle size={18}/> Comparing homes…</>:'Find my matches'}</button>:<Link to="/auth" className="primary-button">Sign in for matching</Link>}<small>Built-in rules · No AI usage charges · Not property verification.</small></div>
  </form>
  {request.isPending&&<p role="status">Comparing your preferences with the properties on this page…</p>}
  {(request.error||request.data?.error)&&<p role="alert">{request.data?.error||'Matching could not complete. Please try again.'}</p>}
  {!!request.data?.matches.length&&<div aria-live="polite"><h3>Your exact matches</h3><p>Matches your supported stated requirements; other preferences may not be understood. Compare the listed details and confirm budget, commute and availability with the advertiser.</p><div className="home-match-grid">{request.data.matches.map((result,index)=>{const home=homes.find(item=>item.id===result.id);return home?<article key={result.id} className="home-match-card"><span className="eyebrow">MATCH {index+1}</span><h3><Link to="/property/$id" params={{id:home.id}}>{home.name}</Link></h3><strong>{priceLabel(home)}</strong><p>{result.details}</p><small>{home.sample===false?'Owner-supplied · unverified':'Sample listing'}</small></article>:null})}</div></div>}
 </section>;
}
