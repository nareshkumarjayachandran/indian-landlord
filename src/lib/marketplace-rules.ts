import { z } from 'zod';
export const BOOST_PRICE_INR = 999;
export const BOOST_DURATION_DAYS = 30;
export const contactSchema = z.object({phone:z.string().trim().max(30).refine(v=>v===''||/^\+?[\d ()-]{7,30}$/.test(v),'Enter a valid phone number.'),phone_reveal_enabled:z.boolean()}).refine(v=>!v.phone_reveal_enabled||v.phone.length>=7,'Add a phone number before enabling reveal.');
export const enquirySchema=z.object({message:z.string().trim().min(10,'Write at least 10 characters.').max(2000),buyer_phone:z.string().trim().max(30)});
export function contactBadge(confirmed:boolean){return confirmed?'Contact verified':'Contact not verified'}
export function listingStatusLabel(status:string){return ({pending:'Pending first-listing review',published:'Public listing',rejected:'Changes requested',draft:'Private draft'} as Record<string,string>)[status]??status;}
