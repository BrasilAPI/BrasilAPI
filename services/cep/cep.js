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

async function fetchOpenCep(cep) {
  const { data } = await axios.get(`https://opencep.com/v1/${cep}`, {
    timeout: DEFAULT_TIMEOUT,
  });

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

async function updateOpenCep(cep) {
  try {
    await axios.get(`https://update.opencep.com/${cep}`, {
      timeout: DEFAULT_TIMEOUT,
    });
  } catch (error) {
    // Log the error for debugging
    // eslint-disable-next-line no-console
    console.error('[open-cep] Failed to update cache for CEP:', {
      cep,
      error: error.message,
      code: error.code,
      status: error.response?.status,
    });
  }
}

// O OpenCEP é servido de um bucket: CEP que ainda não está no cache volta 403
function openCepServiceError(error) {
  const status = error.response?.status;
  let message = 'Erro ao se conectar com o serviço OpenCEP.';

  if (status === 403 || status === 404) {
    message = 'CEP não encontrado na base do OpenCEP.';
  } else if (error.code === 'ECONNABORTED') {
    message = 'Tempo de resposta do OpenCEP esgotado.';
  }

  return { name: 'ServiceError', message, service: 'open-cep' };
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

  const fetchCepPromise = () =>
    cepPromise(cleanCep, {
      providers,
      timeout: 5000,
    });

  return fetchOpenCep(cleanCep).catch((openCepError) =>
    fetchCepPromise()
      .then((data) => {
        updateOpenCep(cleanCep);
        return {
          ...data,
          ibge: {
            city: null,
            state: getStateIbgeCode(data.state),
          },
        };
      })
      .catch((error) => {
        if (error.type !== 'service_error') {
          throw error;
        }

        throw new CepPromiseError({
          message: error.message,
          type: error.type,
          errors: [openCepServiceError(openCepError), ...(error.errors || [])],
        });
      })
  );
}
