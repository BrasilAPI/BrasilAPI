import { describe, test, expect } from 'vitest';
import { buildCacheControlHeader } from '@/middlewares/cache';

describe('cache', () => {
  test('stale-while-revalidate e stale-if-error com valor em segundos', () => {
    expect(buildCacheControlHeader(86400)).toBe(
      'max-age=0, s-maxage=86400, stale-while-revalidate=86400, stale-if-error=86400, public'
    );
  });

  test('header aplicado nas rotas que usam app()', async () => {
    const response = await fetch(`${global.SERVER_URL}/api/status/v1`);

    expect(response.headers.get('cache-control')).toBe(
      buildCacheControlHeader(86400)
    );
  });
});
