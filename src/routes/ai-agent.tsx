import { createFileRoute } from '@tanstack/react-router';
import { AISubscription } from '@/components/ai-subscription';
import { AssistantLinks } from '@/components/assistant-options';
export const Route=createFileRoute('/ai-agent')({staticData:{sitemap:false},head:()=>({meta:[{title:'AI Agent subscription — Indian Landlord'},{name:'description',content:'Get a private AI property assistant for ₹299/month, or choose the free Property Guide.'},{property:'og:title',content:'AI Agent — Indian Landlord'},{property:'og:description',content:'Account-saved property advice and current matches, with a free guide alternative.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:AIPage});
function AIPage(){return <main className="content-section ai-page"><AssistantLinks/><AISubscription/></main>}
