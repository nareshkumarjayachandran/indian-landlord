import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
export const Route=createFileRoute('/api/ai/chat')({staticData:{sitemap:false},server:{handlers:{POST:async({request})=>{
 const {authenticateAgentRequest}=await import('@/lib/agent-auth.server');const auth=await authenticateAgentRequest(request);
 if(!auth)return new Response('Sign in to use the AI Agent.',{status:401});
 const parsed=z.object({message:z.string().trim().min(2).max(1200)}).safeParse(await request.json().catch(()=>null));if(!parsed.success)return new Response('Please check your question.',{status:400});
 const {currentSubscription}=await import('@/lib/subscriptions.server');
 const state=await currentSubscription(auth.supabase,auth.userId);if(!state.active)return new Response('An active AI subscription is required.',{status:403});
 const encoder=new TextEncoder();let disconnected=false;
 const body=new ReadableStream<Uint8Array>({async start(controller){
 const send=(payload:unknown)=>{if(!disconnected)controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));};
 try{const {runPaidAgent}=await import('@/lib/ai-agent.server');const result=await runPaidAgent({supabase:auth.supabase,userId:auth.userId,message:parsed.data.message,onDelta:text=>send({type:'delta',text})});send({type:'done',saved:result.saved});}
 catch(error){send({type:'error',discard:true,message:error instanceof Error?error.message:'The AI reply could not be completed.'});}
 finally{if(!disconnected)controller.close();}
 },cancel(){disconnected=true;}});
 return new Response(body,{headers:{'Content-Type':'text/event-stream','Cache-Control':'no-store'}});
}}}});
