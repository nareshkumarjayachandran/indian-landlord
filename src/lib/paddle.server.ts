import type { PaymentEnvironment } from './boost-rules';
function required(key:string){const value=process.env[key];if(!value)throw new Error('Payments are not configured');return value;}
export async function gatewayFetch(env:PaymentEnvironment,path:string,init:RequestInit={}){
 const key=required(env==='sandbox'?'PADDLE_SANDBOX_API_KEY':'PADDLE_LIVE_API_KEY');
 const response=await fetch(`https://connector-gateway.lovable.dev/paddle${path}`,{...init,headers:{'Content-Type':'application/json','X-Connection-Api-Key':key,'Lovable-API-Key':required('LOVABLE_API_KEY'),...init.headers}});
 if(!response.ok){console.error('Payment service request failed',response.status);throw new Error('Payment service is unavailable. Please try again.');}return response;
}
export async function validSignature(body:string,signature:string,secret:string,now=Date.now()){
 const parts=signature.split(';');const timestamp=parts.find(p=>p.startsWith('ts='))?.slice(3);const hashes=parts.filter(p=>p.startsWith('h1=')).map(p=>p.slice(3));
 if(!timestamp||!/^\d+$/.test(timestamp)||Math.abs(now/1000-Number(timestamp))>300)return false;
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 for(const hash of hashes){if(!/^[a-f0-9]{64}$/i.test(hash))continue;const bytes=new Uint8Array(hash.match(/../g)!.map(v=>parseInt(v,16)));if(await crypto.subtle.verify('HMAC',key,bytes,new TextEncoder().encode(`${timestamp}:${body}`)))return true;}return false;
}
export async function verifyWebhook(request:Request,env:PaymentEnvironment){const body=await request.text();if(!await validSignature(body,request.headers.get('paddle-signature')??'',required(env==='sandbox'?'PAYMENTS_SANDBOX_WEBHOOK_SECRET':'PAYMENTS_LIVE_WEBHOOK_SECRET')))throw new Error('Invalid payment signature');return JSON.parse(body) as unknown;}
