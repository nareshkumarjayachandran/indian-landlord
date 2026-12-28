import villa from '@/assets/nestora-villa.asset.json';
export const heroImage = villa.url;
export type Property = { id: string; name: string; city: string; locality: string; type: string; purpose: string; price: number; beds: number; baths: number; area: number; image: string; tag: string; ready: boolean; description?:string; sample?:boolean; contactVerified?:boolean; reraVerified?:boolean; featured?:boolean; videoUrl?:string; videoPlaybackUrl?:string };
export const properties: Property[] = [
 { id:'1', name:'The Palm Residences', city:'Bangalore', locality:'Whitefield', type:'Villa', purpose:'Buy', price:28500000, beds:4, baths:4, area:3250, image:heroImage, tag:'EXCLUSIVE', ready:true },
 { id:'2', name:'Brigade Lakefront', city:'Bangalore', locality:'Whitefield', type:'Apartment', purpose:'Buy', price:14500000, beds:3, baths:3, area:1840, image:'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=850&q=85', tag:'SAMPLE SPOTLIGHT', ready:true },
 { id:'3', name:'Prestige Park Grove', city:'Bangalore', locality:'Sarjapur Road', type:'Apartment', purpose:'Buy', price:9800000, beds:2, baths:2, area:1280, image:'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=850&q=85', tag:'NEW LAUNCH', ready:false },
 { id:'4', name:'The Urban Retreat', city:'Mumbai', locality:'Powai', type:'Apartment', purpose:'Rent', price:65000, beds:2, baths:2, area:1150, image:'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=850&q=85', tag:'FURNISHED', ready:true },
 { id:'5', name:'Greenwood Estate', city:'Hyderabad', locality:'Gachibowli', type:'Villa', purpose:'Buy', price:22500000, beds:4, baths:4, area:2900, image:heroImage, tag:'SAMPLE SPOTLIGHT', ready:true },
 { id:'6', name:'Skyline Business Park', city:'Chennai', locality:'OMR', type:'Office', purpose:'Commercial', price:85000, beds:0, baths:2, area:1600, image:'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=850&q=85', tag:'READY TO MOVE', ready:true },
 { id:'7', name:'Sobha City Gardens', city:'Delhi NCR', locality:'Gurugram', type:'Apartment', purpose:'Buy', price:18000000, beds:3, baths:3, area:2100, image:'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=850&q=85', tag:'SAMPLE SPOTLIGHT', ready:true },
 { id:'8', name:'Maplewood Living', city:'Pune', locality:'Baner', type:'Apartment', purpose:'Rent', price:32000, beds:2, baths:2, area:1050, image:'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=850&q=85', tag:'NEW LISTING', ready:true },
];
export type Filters = { q?:string | undefined; purpose?:string | undefined; type?:string | undefined; budget?:string | undefined; ready?:string | undefined; sort?:string | undefined };
export function filterProperties(items: Property[], f: Filters) {
 const q=(f.q ?? '').trim().toLowerCase();
 const result=items.filter(p => (!q || `${p.name} ${p.city} ${p.locality}`.toLowerCase().includes(q)) && (!f.purpose || p.purpose===f.purpose) && (!f.type || f.type==='All' || p.type===f.type) && (!f.budget || p.price<=Number(f.budget)) && (f.ready!=='yes' || p.ready));
 if(f.sort==='low') result.sort((a,b)=>a.price-b.price);
 if(f.sort==='high') result.sort((a,b)=>b.price-a.price);
 return result;
}
export function priceLabel(p: Pick<Property,'price'|'purpose'>) { return p.purpose==='Buy' ? p.price>=10000000 ? `₹${(p.price/10000000).toFixed(2)} Cr` : `₹${(p.price/100000).toFixed(0)} Lac` : `₹${p.price.toLocaleString('en-IN')}/mo`; }
export const cities=['Bangalore','Mumbai','Delhi NCR','Hyderabad','Chennai','Pune'];
