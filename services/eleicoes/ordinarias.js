import httpClient from '@/lib/http/client';
import { CACHE_CATEGORY } from '@/lib/http/cache/categories';
import { ELECTIONS_API_URL, ORDINARY_ELECTIONS_URL } from './constants';

export const listOrdinaryElections = async () => {
  try {
    const response = await httpClient.get(
      `${ELECTIONS_API_URL}${ORDINARY_ELECTIONS_URL}`,
      { cache: CACHE_CATEGORY.ELEICOES }
    );

    return response.data;
  } catch (error) {
    const err = new Error('Falha ao buscar eleições ordinárias.');
    err.name = 'OrdinaryElectionsPromiseError';
    err.original = error;
    throw err;
  }
};
