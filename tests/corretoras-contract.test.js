import { createServer } from 'http';
import AdmZip from 'adm-zip';
import axios from 'axios';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest';

import handler from '@/pages/api/cvm/corretoras/v1/[cnpj]';
import { getExchangesData } from '@/services/cvm/corretoras';

const COLUMN_COUNT = 30;

function csvLine(type, cnpj, socialName) {
  const columns = Array(COLUMN_COUNT).fill('');
  columns.splice(0, 3, type, cnpj, socialName);
  return columns.join(';');
}

function cvmZip() {
  const csv = [
    csvLine('TP_PARTIC', 'CNPJ', 'DENOM_SOCIAL'),
    csvLine('CORRETORAS', '02.332.886/0001-04', 'CORRETORA NUMERICA'),
    csvLine('CORRETORAS', '12.ABC.345/01DE-35', 'CORRETORA ALFANUMERICA'),
  ].join('\r\n');
  const zip = new AdmZip();
  zip.addFile('cad_intermed.csv', Buffer.from(csv, 'latin1'));
  return zip.toBuffer();
}

let server;
let baseUrl;

function getExchange(cnpj) {
  return fetch(`${baseUrl}/${encodeURIComponent(cnpj)}`);
}

beforeAll(async () => {
  // Use the real app/error/cache/CORS middleware, with only the CVM mocked.
  server = createServer((request, response) => {
    request.query = {
      cnpj: decodeURIComponent(request.url.split('/').pop()),
    };
    response.status = (status) => {
      response.statusCode = status;
      return response;
    };
    response.json = (data) => {
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(data));
      return response;
    };
    handler(request, response);
  });
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/cvm/corretoras/v1`;
});

afterAll(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  });
});

beforeEach(() => {
  vi.spyOn(axios, 'get').mockResolvedValue({ status: 200, data: cvmZip() });
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('corretoras v1 (contrato do CNPJ)', () => {
  test('a listagem preserva as letras do CNPJ', async () => {
    const exchanges = await getExchangesData();

    expect(exchanges.map(({ cnpj }) => cnpj)).toEqual([
      '02332886000104',
      '12ABC34501DE35',
    ]);
  });

  test.each(['02332886000104', '02.332.886/0001-04'])(
    'encontra o CNPJ numérico %s',
    async (cnpj) => {
      const response = await getExchange(cnpj);

      expect(response.status).toBe(200);
      expect(response.headers.get('access-control-allow-origin')).toBe('*');
      expect(await response.json()).toMatchObject({
        cnpj: '02332886000104',
        nome_social: 'CORRETORA NUMERICA',
      });
    }
  );

  test.each(['12ABC34501DE35', '12.ABC.345/01DE-35', '12abc34501de35'])(
    'encontra o CNPJ alfanumérico %s',
    async (cnpj) => {
      const response = await getExchange(cnpj);

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        cnpj: '12ABC34501DE35',
        nome_social: 'CORRETORA ALFANUMERICA',
      });
    }
  );

  test('não confunde CNPJs que só diferem nas letras', async () => {
    const response = await getExchange('12XYZ34501DE35');

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      message: 'Nenhuma corretora localizada',
      type: 'exchange_error',
      name: 'EXCHANGE_NOT_FOUND',
    });
  });
});
