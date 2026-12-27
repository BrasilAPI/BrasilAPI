import axios from 'axios';
import cepPromise from 'cep-promise';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchCep } from '../services/cep/cep';

vi.mock('axios');
vi.mock('cep-promise');

const CEP = '78549556';
const OPEN_CEP_URL = `https://opencep.com/v1/${CEP}`;
const UPDATE_URL = `https://update.opencep.com/${CEP}`;

const openCepAddress = {
  cep: '78549-556',
  logradouro: 'Rua das Emas',
  bairro: 'Residencial Canarinho I e II',
  localidade: 'Sinop',
  uf: 'MT',
  ibge: '5107909',
};

const parsedAddress = {
  cep: CEP,
  state: 'MT',
  city: 'Sinop',
  neighborhood: 'Residencial Canarinho I e II',
  street: 'Rua das Emas',
  service: 'open-cep',
  ibge: { city: '5107909', state: '51' },
};

const viaCepAddress = {
  cep: CEP,
  state: 'MT',
  city: 'Sinop',
  neighborhood: 'Residencial Canarinho I e II',
  street: 'Rua das Emas',
  service: 'viacep',
};

const providersError = Object.assign(
  new Error('Todos os serviços de CEP retornaram erro.'),
  {
    name: 'CepPromiseError',
    type: 'service_error',
    errors: ['correios', 'viacep', 'widenet', 'correios-alt'].map(
      (service) => ({ name: 'ServiceError', message: 'erro', service })
    ),
  }
);

const httpError = (status) =>
  Object.assign(new Error(`Request failed with status code ${status}`), {
    response: { status },
  });

const after = (ms, callback) =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(callback());
      } catch (error) {
        reject(error);
      }
    }, ms);
  });

const fail = (error) => () => {
  throw error;
};

const mockOpenCep = ({ main, update }) =>
  axios.get.mockImplementation(async (url) => {
    if (url === OPEN_CEP_URL) return main();
    if (url === UPDATE_URL) return update();
    throw new Error(`URL inesperada: ${url}`);
  });

describe('fetchCep — update.opencep.com como fallback', () => {
  beforeEach(() => {
    axios.get.mockReset();
    cepPromise.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('retorna o endereço do update quando OpenCEP e cep-promise falham (#961)', async () => {
    mockOpenCep({
      main: fail(httpError(404)),
      update: () => ({ data: openCepAddress }),
    });
    cepPromise.mockRejectedValue(providersError);

    await expect(fetchCep(CEP)).resolves.toEqual(parsedAddress);
  });

  it('não aciona os fallbacks quando o OpenCEP tem o CEP', async () => {
    mockOpenCep({
      main: () => ({ data: openCepAddress }),
      update: fail(new Error('não deveria ser chamado')),
    });

    await expect(fetchCep(CEP)).resolves.toEqual(parsedAddress);
    expect(axios.get).toHaveBeenCalledTimes(1);
    expect(cepPromise).not.toHaveBeenCalled();
  });

  it('usa o cep-promise quando o update falha', async () => {
    mockOpenCep({
      main: fail(httpError(403)),
      update: fail(httpError(500)),
    });
    cepPromise.mockResolvedValue(viaCepAddress);

    await expect(fetchCep(CEP)).resolves.toEqual({
      ...viaCepAddress,
      ibge: { city: null, state: '51' },
    });
  });

  it('mantém o erro do cep-promise quando o CEP não existe em nenhum serviço', async () => {
    mockOpenCep({
      main: fail(httpError(404)),
      update: () => ({
        data: { error: true, message: 'CEP não encontrado' },
      }),
    });
    cepPromise.mockRejectedValue(providersError);

    await expect(fetchCep(CEP)).rejects.toBe(providersError);
  });

  it('responde dentro do maxDuration de 10s quando todos esgotam o tempo', async () => {
    vi.useFakeTimers();
    const timeout = Object.assign(new Error('timeout'), {
      code: 'ECONNABORTED',
    });
    mockOpenCep({
      main: () => after(3000, fail(timeout)),
      update: () => after(3000, fail(timeout)),
    });
    cepPromise.mockImplementation(() => after(5000, fail(providersError)));

    const settled = vi.fn();
    const request = fetchCep(CEP).catch(settled);
    await vi.advanceTimersByTimeAsync(8000);

    expect(settled).toHaveBeenCalledWith(providersError);
    await request;
  });
});
