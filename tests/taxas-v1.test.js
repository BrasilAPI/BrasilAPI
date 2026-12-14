import axios from '@/lib/http/client';
import { beforeAll, describe, expect, test } from 'vitest';

import { testCorsForRoute } from './helpers/cors';

// Smart service availability check (BCB bloqueia os runners do GH Actions)
let shouldSkipTests = false;

try {
  const response = await axios.get(
    'https://api.bcb.gov.br/dados/serie/bcdata.sgs.189/dados/ultimos/1?formato=json',
    { timeout: 5000 }
  );
  if (response.status !== 200) {
    shouldSkipTests = true;
  }
} catch (error) {
  shouldSkipTests = true;
}

describe.skipIf(shouldSkipTests)('api/taxas/v1 (E2E)', () => {
  let requestUrl = '';

  beforeAll(async () => {
    requestUrl = `${global.SERVER_URL}/api/taxas/v1`;
  });

  test('Recuperando a lista de taxas', async () => {
    const response = await axios.get(requestUrl);
    const { data, status } = response;

    expect(status).toEqual(200);
    expect(Array.isArray(data)).toBe(true);
    data.forEach((taxa) => {
      expect(taxa).toHaveProperty('nome', expect.any(String));
      expect(taxa).toHaveProperty('valor', expect.any(Number));
    });
  });

  test('Buscando uma taxa válida: cdi', async () => {
    const response = await axios.get(`${requestUrl}/cdi`);
    const { data, status } = response;
    expect(status).toEqual(200);
    expect(data).toHaveProperty('nome', 'CDI');
    expect(data).toHaveProperty('valor', expect.any(Number));
  });

  test('Buscando uma taxa válida: selic', async () => {
    const response = await axios.get(`${requestUrl}/selic`);
    const { data, status } = response;
    expect(status).toEqual(200);
    expect(data).toHaveProperty('nome', 'SELIC');
    expect(data).toHaveProperty('valor', expect.any(Number));
  });

  test('Buscando uma taxa válida: ipca', async () => {
    const response = await axios.get(`${requestUrl}/ipca`);
    const { data, status } = response;
    expect(status).toEqual(200);
    expect(data).toHaveProperty('nome', 'IPCA');
    expect(data).toHaveProperty('valor', expect.any(Number));
  });

  test('Buscando uma taxa inválida: xpto', async () => {
    try {
      await axios.get(`${requestUrl}/xpto`);
    } catch (error) {
      const { response } = error;
      const { data, status } = response;

      expect(status).toEqual(404);
      expect(data).toEqual({
        message: 'Taxa ou Índice não encontrada.',
        name: 'NotFoundError',
        type: 'not_found',
      });
    }
  });
});

// CORS tests - only run when the service is healthy
if (!shouldSkipTests) {
  testCorsForRoute('/api/taxas/v1');
  testCorsForRoute('/api/taxas/v1/cdi');
}
