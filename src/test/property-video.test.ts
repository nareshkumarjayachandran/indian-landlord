import { describe, expect, it } from 'vitest';
import { canonicalVideoUrl, validateVideoFile } from '@/lib/property-video';
import { listingSchema } from '@/lib/listing-schema';
import { filterProperties, type Property } from '@/lib/properties';

describe('Property videos', () => {
  it('accepts MP4 and WebM up to 50 MB', () => {
    for (const type of ['video/mp4','video/webm']) expect(()=>validateVideoFile({type,size:50*1024*1024})).not.toThrow();
  });
  it('rejects oversized, empty and unsupported files', () => {
    for (const file of [{type:'video/mp4',size:50*1024*1024+1},{type:'video/mp4',size:0},{type:'image/png',size:20}]) expect(()=>validateVideoFile(file)).toThrow();
  });
  it('keeps videos optional', () => expect(canonicalVideoUrl('')).toBe(''));
  it('normalizes watch, short and mobile links', () => {
    for (const url of ['https://youtu.be/Abc123_-XYZ?t=20', 'https://m.youtube.com/watch?v=Abc123_-XYZ', 'https://www.youtube.com/shorts/Abc123_-XYZ']) {
      expect(canonicalVideoUrl(url)).toBe('https://www.youtube.com/watch?v=Abc123_-XYZ');
    }
  });
  it('rejects unsafe or unrelated links', () => {
    for (const url of ['javascript:alert(1)', 'http://youtu.be/Abc123_-XYZ', 'https://youtube.com.evil.test/watch?v=Abc123_-XYZ', 'https://user@youtube.com/watch?v=Abc123_-XYZ', 'https://youtube.com/watch?v=invalid']) expect(canonicalVideoUrl(url)).toBeNull();
  });
});
describe('Land listings', () => {
  const land = { name:'Garden plot', city:'Chennai', locality:'OMR', advertiserType:'Owner', purpose:'Buy', type:'Land / Plot', price:999000, area:1200, description:'A residential plot with road access and clear boundaries.' };
  it('accepts land without bedrooms and bathrooms', () => {
    expect(listingSchema.parse(land)).toMatchObject({type:'Land / Plot',beds:0,baths:0,videoUrl:''});
  });
  it('does not store bedrooms or bathrooms for land', () => {
    expect(listingSchema.parse({...land,beds:2,baths:2})).toMatchObject({beds:0,baths:0});
  });
  it('filters land separately from homes', () => {
    const plot:Property={...land,id:'plot',beds:0,baths:0,image:'',tag:'',ready:true};
    expect(filterProperties([plot,{...plot,id:'home',type:'Villa'}],{type:'Land / Plot'}).map(p=>p.id)).toEqual(['plot']);
  });
  it('rejects invalid video links before saving', () => {
    expect(listingSchema.safeParse({...land,videoUrl:'https://evil.test/video'}).success).toBe(false);
  });
});