import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { canonicalVideoUrl } from '@/lib/property-video';

export function PropertyReviewVideo({ path, url }: { path: string; url: string }) {
  const video = useQuery({queryKey:['review-video',path],enabled:!!path,queryFn:async()=>{
    const {data,error}=await supabase.storage.from('property-videos').createSignedUrl(path,3600);
    if(error) throw new Error('Unable to load review video.');
    return data.signedUrl;
  }});
  const link=canonicalVideoUrl(url);
  if(!path&&!link) return null;
  return <section className="property-video-section"><h4>Advertiser videos</h4>{video.isError?<p role="alert">Unable to load review video.</p>:path&&video.isPending?<p>Loading video…</p>:video.data&&<video className="property-video-player" controls preload="none" playsInline src={video.data} aria-label="Review property video"/>}{link&&<a className="outline-button" href={link} target="_blank" rel="noopener noreferrer">Review video on YouTube ↗</a>}</section>;
}