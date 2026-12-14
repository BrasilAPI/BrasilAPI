import { describe, expect, test } from 'vitest';

import axios from '@/lib/http/client';

import {
  validResponseDDDByStateV1,
  invalidResponseByState,
} from './helpers/ddd';

const requestUrl = (path = "") => `${global.SERVER_URL}/api/ddd/uf/v1${path}`;

describe('api/ddd/uf/v1 (E2E)', () => {
  test('Utilizando um estado válido: MT', async () => {
    const response = await axios.get(`${requestUrl('/MT')}`);
    const { data, status } = response;

    expect(status).toEqual(200);
    expect(data).toEqual(validResponseDDDByStateV1);
  });

  test('Utilizando um estado inexistente: MTT', async () => {
    try {
      await axios.get(`${requestUrl('/MTT')}`);
    } catch (error) {
      const { response } = error;
      const { data, status } = response;

      expect(status).toEqual(404);
      expect(data).toEqual(invalidResponseByState);
    }
  });
});
