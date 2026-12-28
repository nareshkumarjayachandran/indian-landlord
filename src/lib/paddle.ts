import type { PaymentEnvironment } from './boost-rules';
type PaddleAPI={Environment:{set:(environment:string)=>void};Initialize:(options:{token:string,eventCallback:(event:{name:string})=>void})=>void;Checkout:{open:(options:unknown)=>void}};
declare global{interface Window{Paddle?:PaddleAPI}}
export function getPaddleEnvironment():PaymentEnvironment{return import.meta.env['VITE_PAYMENTS_CLIENT_TOKEN']?.startsWith('test_')?'sandbox':'live';}
export async function openBoostCheckout(transactionId:string,purchaseId:string,onComplete:()=>void){
 const token=import.meta.env['VITE_PAYMENTS_CLIENT_TOKEN'];if(!token)throw new Error('Payments are not configured.');
 if(!window.Paddle){await new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.paddle.com/paddle/v2/paddle.js';script.onload=()=>resolve();script.onerror=()=>{script.remove();reject(new Error('Checkout could not load. Please try again.'));};document.head.appendChild(script);});}
 const paddle=window.Paddle;if(!paddle)throw new Error('Checkout could not load.');paddle.Environment.set(getPaddleEnvironment()==='sandbox'?'sandbox':'production');
 paddle.Initialize({token,eventCallback:event=>{if(event.name==='checkout.completed')onComplete();}});
 paddle.Checkout.open({transactionId,settings:{displayMode:'overlay',successUrl:`${window.location.origin}/boosts?purchase=${purchaseId}`,allowLogout:false,showAddDiscounts:false,variant:'one-page'}});
}

export async function openAICheckout(transactionId:string,onComplete:()=>void){
 const token=import.meta.env['VITE_PAYMENTS_CLIENT_TOKEN'];if(!token)throw new Error('Payments are not configured.');
 if(!window.Paddle)await new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.paddle.com/paddle/v2/paddle.js';script.onload=()=>resolve();script.onerror=()=>reject(new Error('Checkout could not load.'));document.head.appendChild(script);});
 const paddle=window.Paddle;if(!paddle)throw new Error('Checkout could not load.');paddle.Environment.set(getPaddleEnvironment()==='sandbox'?'sandbox':'production');paddle.Initialize({token,eventCallback:event=>{if(event.name==='checkout.completed')onComplete();}});paddle.Checkout.open({transactionId,settings:{displayMode:'overlay',successUrl:`${window.location.origin}/ai-agent`,allowLogout:false,variant:'one-page'}});
}
