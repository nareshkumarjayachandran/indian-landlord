import { describe, expect, it } from 'vitest';
import { getRouter } from '@/router';
import { sitemapStaticPaths, sitemapXML } from '@/lib/sitemap';

describe('Public sitemap', () => {
  it('includes discovery and guides, not private workflows or sample details', () => {
    const paths = sitemapStaticPaths(getRouter());
    expect(paths).toEqual(['/', '/insights', '/listings']);
  });

  it('uses the public domain and does not invent modification dates', () => {
    const xml = sitemapXML('https://www.indianlandlord.com', [{ path: '/' }, { path: '/listings' }]);
    expect(xml).toContain('<loc>https://www.indianlandlord.com/listings</loc>');
    expect(xml).not.toContain('lastmod');
    expect(xml).not.toContain('localhost');
  });
});