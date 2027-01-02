import axios from 'axios';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { getSwellData } from '@/services/cptec/swell';

// O CPTEC usa as siglas em inglês (W de West), e não em português (O de Oeste)
const DIRECTIONS = [
  ['N', 'Norte'],
  ['NNE', 'Norte-nordeste'],
  ['NE', 'Nordeste'],
  ['ENE', 'Lés-nordeste'],
  ['E', 'Leste'],
  ['ESE', 'Lés-sudeste'],
  ['SE', 'Sudeste'],
  ['SSE', 'Sul-sudeste'],
  ['S', 'Sul'],
  ['SSW', 'Sul-sudoeste'],
  ['SW', 'Sudoeste'],
  ['WSW', 'Oés-sudoeste'],
  ['W', 'Oeste'],
  ['WNW', 'Oés-noroeste'],
  ['NW', 'Noroeste'],
  ['NNW', 'Nor-noroeste'],
];

const buildForecast = (direction, hour) => `
  <previsao>
    <dia>02-01-2027 ${hour}h Z</dia>
    <agitacao>Fraco</agitacao>
    <altura>1.2</altura>
    <direcao>${direction}</direcao>
    <vento>5.2</vento>
    <vento_dir>${direction}</vento_dir>
  </previsao>`;

const buildXml = (direction) => `<?xml version='1.0' encoding='ISO-8859-1'?>
<cidade>
  <nome>Santos</nome>
  <uf>SP</uf>
  <atualizacao>2027-01-02</atualizacao>
  ${buildForecast(direction, '00')}
  ${buildForecast(direction, '03')}
</cidade>`;

describe('direções do vento e das ondas do CPTEC', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test.each(DIRECTIONS)('descreve a sigla %s', async (direction, expected) => {
    vi.spyOn(axios, 'get').mockResolvedValue({ data: buildXml(direction) });

    const { ondas } = await getSwellData(4748, 1);

    expect(ondas).toHaveLength(1);
    expect(ondas[0].dados_ondas).toHaveLength(2);
    ondas[0].dados_ondas.forEach((forecast) => {
      expect(forecast).toMatchObject({
        direcao_vento: direction,
        direcao_vento_desc: expected,
        direcao_onda: direction,
        direcao_onda_desc: expected,
      });
    });
  });
});
