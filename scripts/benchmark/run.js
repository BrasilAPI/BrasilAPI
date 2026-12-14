/**
 * scripts/benchmark/run.js
 * Benchmark comparativo com autocannon (requisito F04 da A2).
 *
 * Uso (com o servidor ja rodando em outro terminal):
 *   node scripts/benchmark/run.js <rotulo> [rota] [conexoes] [segundos]
 * Exemplo:
 *   node scripts/benchmark/run.js warm /api/ibge/uf/v1 10 10
 *
 * Rotulos sugeridos: sem-cache | cold | warm. Cada execucao grava
 * reports/benchmark/<rotulo>.json e imprime throughput e p50/p95/p99.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const autocannon = require('autocannon');

const [label = 'warm', route = '/api/ibge/uf/v1', connections = '10', duration = '10'] =
  process.argv.slice(2);
const baseUrl = process.env.BENCH_URL || 'http://localhost:3000';

autocannon(
  {
    url: `${baseUrl}${route}`,
    connections: Number(connections),
    duration: Number(duration),
  },
  (err, result) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    const summary = {
      label,
      url: result.url,
      requestsPerSec: result.requests.average,
      latencyMs: {
        p50: result.latency.p50,
        p97_5: result.latency.p97_5, // autocannon nao expoe p95; usa-se p97.5
        p99: result.latency.p99,
        average: result.latency.average,
      },
      non2xx: result.non2xx,
      totalRequests: result.requests.total,
    };
    const dir = path.join(process.cwd(), 'reports', 'benchmark');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${label}.json`), JSON.stringify(summary, null, 2));
    console.log(JSON.stringify(summary, null, 2));
  }
);
