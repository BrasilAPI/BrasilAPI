import { describe, test, expect } from 'vitest';

describe('respostas de erro não são cacheadas', () => {
  test.each(['/api/cep/v1/123', '/api/cep/v2/123', '/api/cep/v3/123456789'])(
    'GET %s',
    async (path) => {
      const response = await fetch(`${global.SERVER_URL}${path}`);

      expect(response.status).toBe(400);
      expect(response.headers.get('cache-control') || '').not.toContain(
        's-maxage'
      );
    }
  );

  test('resposta de sucesso continua com s-maxage', async () => {
    const response = await fetch(`${global.SERVER_URL}/api/status/v1`);

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('s-maxage');
  });
});
