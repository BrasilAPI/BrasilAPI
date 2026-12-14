/**
 * scripts/lib/got-http.js
 * Cliente HTTP minimo (CommonJS) baseado em Got para os scripts de snapshot.
 * Os scripts rodam com `node` puro e nao conseguem importar o cliente ESM de
 * lib/http. Este modulo expoe a mesma interface usada antes com axios:
 * get(url, { timeout, headers, responseType }) -> { status, data, headers }
 * e erros com `error.response.status`.
 */
'use strict';

const got = require('got');

async function get(url, { timeout, headers, responseType } = {}) {
  const wantsBuffer = responseType === 'arraybuffer';
  let res;
  try {
    res = await got(url, {
      timeout,
      headers,
      retry: 0,
      responseType: wantsBuffer ? 'buffer' : 'text',
    });
  } catch (error) {
    if (error.response) {
      // Mantem o formato de erro que os scripts ja consumiam.
      error.response.status = error.response.statusCode;
    }
    throw error;
  }

  let data = res.body;
  if (!wantsBuffer && responseType !== 'text') {
    try {
      data = JSON.parse(res.body);
    } catch (e) {
      // corpo nao e JSON: devolve o texto cru
    }
  }
  return { status: res.statusCode, data, headers: res.headers };
}

module.exports = { get };
