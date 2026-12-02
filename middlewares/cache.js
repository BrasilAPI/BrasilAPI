// max-age especifica quanto tempo o browser deve manter o valor em cache, em segundos.
// s-maxage é uma header lida pelo servidor proxy (neste caso, Vercel).
// stale-while-revalidate indica por quantos segundos o conteúdo "stale" pode ser servido enquanto é revalidado no background
// stale-if-error indica por quantos segundos o conteúdo "stale" pode ser servido se a revalidação falhar
//
// Por que os valores abaixo?
//
// 1. O cache da Now é muito rápido e permite respostas em cerca de 10ms. O valor de
//    um dia (86400 segundos) é suficiente para garantir performance e também que as
//    respostas estejam relativamente sincronizadas caso o governo decida atualizar os CEPs.
// 2. O cache da Now é invalidado toda vez que um novo deploy é feito, garantindo que
//    todas as novas requisições sejam servidas pela implementação mais recente da API.
// 3. Não há browser caching pois este tipo de API normalmente é utilizada uma vez só
//    por um usuário. Se fizessemos caching, os valores ficariam lá guardados no browser
//    sem necessidade, só ocupando espaço em disco. A história seria diferente se a API
//    servisse fotos dos usuários, por exemplo. Além disso teríamos problemas com
//    stale/out-of-date cache caso alterássemos a implementação da API.

export const buildCacheControlHeader = (time) =>
  `max-age=0, s-maxage=${time}, stale-while-revalidate=${time}, stale-if-error=${time}, public`;

const cache = (time) => (request, response, next) => {
  response.setHeader('Cache-Control', buildCacheControlHeader(time));

  next();
};

export default cache;
