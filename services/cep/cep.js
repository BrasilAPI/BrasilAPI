import axios from 'axios';
import cepPromise from 'cep-promise';
import { UF_CODE_MAPPER } from '@/util/mapUfToUfCode';

const providers = ['correios', 'viacep', 'widenet', 'correios-alt'];

const CEP_LENGTH = 8;
const DEFAULT_TIMEOUT = 3 * 1000;

function onlyDigits(cep) {
  return cep.replace(/\D/g, '');
}

function isValidCep(cep) {
  return /^\d{8}$/.test(cep) || /^\d{5}-\d{3}$/.test(cep);
}

function getCepValidationMessage(cep) {
  const cleanCep = onlyDigits(cep);

  if (cleanCep.length < CEP_LENGTH) {
    return `CEP informado possui menos do que ${CEP_LENGTH} caracteres.`;
  }

  if (cleanCep.length > CEP_LENGTH) {
    return `CEP informado possui mais do que ${CEP_LENGTH} caracteres.`;
  }

  return 'CEP informado deve conter apenas números ou seguir o formato 00000-000.';
}

function getStateIbgeCode(uf) {
  if (!uf) return null;
  const code = UF_CODE_MAPPER[String(uf).toUpperCase()];
  return code ? String(code) : null;
}

function parseOpenCepAddress(data) {
  // O update.opencep.com responde 200 com { error: true } para CEP inexistente
  if (!data?.cep) {
    throw new Error('CEP não encontrado na base do OpenCEP.');
  }

  return {
    cep: onlyDigits(data.cep),
    state: data.uf,
    city: data.localidade,
    neighborhood: data.bairro,
    street: data.logradouro,
    service: 'open-cep',
    ibge: {
      city: data.ibge ?? null,
      state: getStateIbgeCode(data.uf),
    },
  };
}

async function fetchOpenCep(cep) {
  const { data } = await axios.get(`https://opencep.com/v1/${cep}`, {
    timeout: DEFAULT_TIMEOUT,
  });

  return parseOpenCepAddress(data);
}

// Pede ao OpenCEP para cadastrar o CEP e aproveita o endereço que ele devolve
async function fetchUpdatedOpenCep(cep) {
  try {
    const { data } = await axios.get(`https://update.opencep.com/${cep}`, {
      timeout: DEFAULT_TIMEOUT,
    });

    return parseOpenCepAddress(data);
  } catch (error) {
    // Log the error for debugging
    // eslint-disable-next-line no-console
    console.error('[open-cep] Failed to update cache for CEP:', {
      cep,
      error: error.message,
      code: error.code,
      status: error.response?.status,
    });

    throw error;
  }
}

class CepPromiseError extends Error {
  constructor({ message, type, errors } = {}) {
    super();

    this.name = 'CepPromiseError';
    this.message = message;
    this.type = type;
    this.errors = errors;
  }
}

async function fetchCepPromise(cep) {
  const data = await cepPromise(cep, {
    providers,
    timeout: 5000,
  });

  return {
    ...data,
    ibge: {
      city: null,
      state: getStateIbgeCode(data.state),
    },
  };
}

// As consultas rodam em paralelo para caber no maxDuration da função (10s):
// em sequência, os timeouts somariam 11s (3s + 5s + 3s).
async function fetchFromFallbacks(cep) {
  const cepPromiseRequest = fetchCepPromise(cep);

  try {
    return await Promise.any([cepPromiseRequest, fetchUpdatedOpenCep(cep)]);
  } catch {
    // Todos falharam: mantém o contrato de erro atual, que é o do cep-promise
    return cepPromiseRequest;
  }
}

export async function fetchCep(cep) {
  const cleanCep = onlyDigits(cep);

  if (!isValidCep(cep)) {
    throw new CepPromiseError({
      message: `CEP deve conter exatamente ${CEP_LENGTH} caracteres.`,
      type: 'validation_error',
      errors: [
        {
          message: getCepValidationMessage(cep),
          service: 'cep_validation',
        },
      ],
    });
  }

  try {
    return await fetchOpenCep(cleanCep);
  } catch {
    return fetchFromFallbacks(cleanCep);
  }
}
