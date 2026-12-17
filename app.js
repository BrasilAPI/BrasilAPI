import { createRouter, expressWrapper } from 'next-connect';

import cors from 'cors';
import onError from './middlewares/errorHandler';
import cache from './middlewares/cache';
import logger from './middlewares/logger';
import firewall from './middlewares/firewall';

const corsDefaultConfiguration = {
  origin: '*',
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

const cacheDefaultConfiguration = 86400;

const onNoMatch = (request, response) => {
  return response.status(404).json({
    message: 'Page not found.',
    type: 'not_found',
    name: 'NotFoundError',
  });
};

const app = (options = {}) => {
  const corsOptions = options.cors || {};
  const cacheOptions = options.cache || cacheDefaultConfiguration;

  const configurations = {
    cors: {
      ...corsDefaultConfiguration,
      ...corsOptions,
    },
    cache: cacheOptions,
  };

  const router = createRouter();

  // Na v1, um erro assíncrono da rota só chega no onError se cada
  // middleware retornar o resultado de next(). Nem todos fazem isso
  // (ex.: cache), então este wrapper captura e devolve esse retorno.
  const withNextReturn = (middleware) => (request, response, next) => {
    let result;
    middleware(request, response, (...args) => {
      result = next(...args);
    });
    return result;
  };

  router
    .use(expressWrapper(cors(configurations.cors)))
    .use(withNextReturn(firewall))
    .use(withNextReturn(logger))
    .use(withNextReturn(cache(configurations.cache)));

  const handler = router.handler({
    onError,
    onNoMatch,
  });

  // As rotas em pages/api usam o padrão app().get(action), então cada
  // método registra o handler no router e devolve o handler final.
  const methods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'all'];
  let fallbackRegistered = false;

  return methods.reduce((accumulator, method) => {
    accumulator[method] = (...handlers) => {
      router[method](...handlers);

      // Na v1, o handler só executa os middlewares se alguma rota casar
      // com o método da requisição. Este fallback, registrado depois da
      // rota, garante que preflight OPTIONS e métodos sem rota (ex.: POST
      // numa rota GET) passem pelos middlewares antes do 404, como na v0.
      if (!fallbackRegistered) {
        router.all(onNoMatch);
        fallbackRegistered = true;
      }

      return handler;
    };
    return accumulator;
  }, {});
};

export default app;
