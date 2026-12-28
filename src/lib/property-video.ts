export function validateVideoFile(file: Pick<File, 'size' | 'type'>): void {
  if (!['video/mp4', 'video/webm'].includes(file.type)) throw new Error('Use an MP4 or WebM video.');
  if (file.size === 0 || file.size > 50 * 1024 * 1024) throw new Error('Your video must be nonempty and 50 MB or smaller.');
}

/** Accept known YouTube URLs and store only their canonical watch link. */
export function canonicalVideoUrl(value: string): string | null {
  if (!value.trim()) return '';
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    let id: string | null = null;
    if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v');
      else if (url.pathname.startsWith('/shorts/')) id = url.pathname.slice(8);
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube.com/watch?v=${id}` : null;
  } catch { return null; }
}