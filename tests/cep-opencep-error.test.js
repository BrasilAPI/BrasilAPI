import axios from 'axios';
import cepPromise from 'cep-promise';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchCep } from '../services/cep/cep';

vi.mock('axios');
vi.mock('cep-promise');

const allProvidersFailed = () =>
  Object.assign(new Error('Todos os serviços de CEP retornaram erro.'), {
    name: 'CepPromiseError',
    type: 'service_error',
    errors: [
      { name: 'ServiceError', message: 'CEP INVÁLIDO', service: 'correios' },
    ],
  });

const httpError = (status) =>
  Object.assign(new Error(`Request failed with status code ${status}`), {
    response: { status },
  });

describe('fetchCep — erro do OpenCEP quando todos os serviços falham', () => {
  beforeEach(() => {
    axios.get.mockReset();
    cepPromise.mockReset();
  });

  it.each([
    [httpError(403), 'CEP não encontrado na base do OpenCEP.'],
    [httpError(404), 'CEP não encontrado na base do OpenCEP.'],
    [
      Object.assign(new Error('timeout'), { code: 'ECONNABORTED' }),
      'Tempo de resposta do OpenCEP esgotado.',
    ],
    [httpError(500), 'Erro ao se conectar com o serviço OpenCEP.'],
  ])('inclui o OpenCEP em errors (%s)', async (openCepError, message) => {
    axios.get.mockRejectedValue(openCepError);
    cepPromise.mockRejectedValue(allProvidersFailed());

    await expect(fetchCep('05010000')).rejects.toMatchObject({
      type: 'service_error',
      errors: [
        { name: 'ServiceError', message, service: 'open-cep' },
        { name: 'ServiceError', message: 'CEP INVÁLIDO', service: 'correios' },
      ],
    });
  });

  it('não mexe no erro de validação', async () => {
    await expect(fetchCep('123')).rejects.toMatchObject({
      type: 'validation_error',
      errors: [{ service: 'cep_validation' }],
    });
  });

  it('continua usando o fallback quando o OpenCEP não tem o CEP', async () => {
    axios.get.mockRejectedValueOnce(httpError(403)).mockResolvedValue({});
    cepPromise.mockResolvedValue({
      cep: '05010000',
      state: 'SP',
      city: 'São Paulo',
      neighborhood: 'Perdizes',
      street: 'Rua Caiubi',
      service: 'viacep',
    });

    await expect(fetchCep('05010000')).resolves.toMatchObject({
      service: 'viacep',
      ibge: { city: null, state: '35' },
    });
  });
});
