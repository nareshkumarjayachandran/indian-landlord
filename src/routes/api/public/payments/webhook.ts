import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { paymentEnvironment } from '@/lib/boost-rules';
export const Route=createFileRoute('/api/public/payments/webhook')({staticData:{sitemap:false},server:{handlers:{POST:async({request})=>{
 const env=paymentEnvironment.safeParse(new URL(request.url).searchParams.get('env'));if(!env.success)return new Response('Invalid environment',{status:400});
 let raw:unknown;try{const {verifyWebhook}=await import('@/lib/paddle.server');raw=await verifyWebhook(request,env.data);}catch{return new Response('Invalid signature',{status:401});}
 const event=z.object({event_type:z.string(),data:z.unknown()}).safeParse(raw);if(!event.success)return new Response('Invalid event',{status:400});
 try{if(event.data.event_type.startsWith('subscription.')){const id=z.object({id:z.string()}).parse(event.data.data).id;const {syncAISubscription}=await import('@/lib/subscriptions.server');await syncAISubscription(id,env.data);}if(event.data.event_type==='transaction.completed'){const {confirmBoost}=await import('@/lib/boosts.server');await confirmBoost(event.data.data,env.data);}return Response.json({received:true});}catch{console.error('Boost payment confirmation failed');return new Response('Payment processing failed',{status:500});}
}}}});
