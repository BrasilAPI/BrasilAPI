# Benchmark da camada de cache (autocannon)

Medicao feita em 30/11/2026, em modo `next dev` local (Node 24.17), rota `/api/ibge/uf/v1`
(origem: API de localidades do IBGE), 10 conexoes simultaneas por 8 segundos.

| Cenario | Requisicoes/s | Latencia p50 | Latencia p97,5 | Latencia p99 |
|---|---|---|---|---|
| Sem cache (`HTTP_CACHE_ENABLED=false`) | 142,5 | 42 ms | 72 ms | 85 ms |
| Warm cache (Got + Keyv/SQLite) | 430,4 | 21 ms | 54 ms | 63 ms |

O cold cache (primeira chamada, `X-Cache: MISS`) levou 443 ms, valor que inclui a compilacao da rota pelo modo dev.
O autocannon nao expoe o percentil 95, por isso a tabela usa p97,5.
Os valores variam conforme a maquina e a rede; use-os como ordem de grandeza.

## Como reproduzir

1. `npm install`
2. Cenario sem cache: em um terminal, `set HTTP_CACHE_ENABLED=false` (PowerShell: `$env:HTTP_CACHE_ENABLED='false'`) e `npm run dev -- -p 3111`.
3. Em outro terminal: `$env:BENCH_URL='http://localhost:3111'; npm run benchmark -- sem-cache /api/ibge/uf/v1 10 8`
4. Pare o servidor, rode `npm run cache:clear`, remova a variavel e suba de novo com `npm run dev -- -p 3111`.
5. Chame a rota uma vez (cold, `X-Cache: MISS`) e rode `npm run benchmark -- warm /api/ibge/uf/v1 10 8`.

Os resultados ficam em `reports/benchmark/<rotulo>.json`.
Argumentos: `<rotulo> [rota] [conexoes] [segundos]`.
