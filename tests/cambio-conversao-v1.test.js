import axios from 'axios';
import { describe, expect, test } from 'vitest';
import { convertToBrl, parseAmount } from '@/services/cambio/conversao';

const closing = {
  paridade_compra: 1,
  paridade_venda: 1,
  cotacao_compra: 4.7897,
  cotacao_venda: 4.7903,
  data_hora_cotacao: '2023-06-27 13:05:03.712',
  tipo_boletim: 'FECHAMENTO PTAX',
};

describe('Cambio conversão (unidade)', () => {
  test('convertToBrl usa o boletim de fechamento PTAX, compra e venda', () => {
    const quotes = [
      { ...closing, tipo_boletim: 'ABERTURA', cotacao_compra: 1 },
      closing,
    ];

    expect(convertToBrl(100, quotes)).toEqual({
      tipo_boletim: 'FECHAMENTO PTAX',
      data_hora_cotacao: '2023-06-27 13:05:03.712',
      cotacao_compra: 4.7897,
      cotacao_venda: 4.7903,
      valor_convertido_compra: 478.97,
      valor_convertido_venda: 479.03,
    });
  });

  test('convertToBrl arredonda meio centavo para cima (sem erro de float)', () => {
    const quotes = [
      { ...closing, cotacao_compra: 5.1235, cotacao_venda: 4.7897 },
    ];

    expect(convertToBrl(10, quotes)).toMatchObject({
      valor_convertido_compra: 51.24,
      valor_convertido_venda: 47.9,
    });
    expect(convertToBrl(50, quotes).valor_convertido_venda).toBe(239.49);
    expect(convertToBrl(0.00000001, quotes).valor_convertido_compra).toBe(0);
  });

  test('convertToBrl é exato com valor grande em texto', () => {
    const quotes = [{ ...closing, cotacao_compra: 6.25, cotacao_venda: 6.25 }];

    expect(
      convertToBrl('31794534594.2040', quotes).valor_convertido_compra
    ).toBe(198715841213.78);
  });

  test('convertToBrl devolve null quando não há fechamento', () => {
    expect(
      convertToBrl(100, [{ ...closing, tipo_boletim: 'ABERTURA' }])
    ).toBeNull();
    expect(convertToBrl(100, [])).toBeNull();
  });

  test('parseAmount aceita número positivo com ponto decimal', () => {
    expect(parseAmount('100')).toBe(100);
    expect(parseAmount('100.5')).toBe(100.5);
    expect(parseAmount('0.01')).toBe(0.01);
  });

  test('parseAmount rejeita mais de 15 dígitos significativos', () => {
    expect(() => parseAmount('123456789012.12345678')).toThrow(
      'dígitos significativos'
    );
    expect(parseAmount('123456789012.123')).toBe(123456789012.123);
  });

  test.each(['0', '0.00', '-5', '1,5', 'abc', '', '1e3', '1.123456789'])(
    'parseAmount rejeita %j',
    (value) => {
      expect(() => parseAmount(value)).toThrow(
        expect.objectContaining({ name: 'INVALID_AMOUNT_VALUE' })
      );
    }
  );
});

describe('Cambio v1 conversão (E2E)', () => {
  const url = (moeda, data, valor) =>
    `${global.SERVER_URL}/api/cambio/v1/cotacao/${moeda}/${data}/${valor}`;

  test('Verifica CORS', async () => {
    const response = await axios.get(url('USD', '2023-06-27', '100'));

    expect(response.headers['access-control-allow-origin']).toBe('*');
  });

  test('Converte 100 USD em 2023-06-27 pelo fechamento PTAX', async () => {
    const response = await axios.get(url('USD', '2023-06-27', '100'));

    expect(response.status).toBe(200);
    expect(response.data).toEqual({
      moeda: 'USD',
      data: '2023-06-27',
      valor: 100,
      tipo_boletim: 'FECHAMENTO PTAX',
      data_hora_cotacao: '2023-06-27 13:05:03.712',
      cotacao_compra: 4.7897,
      cotacao_venda: 4.7903,
      valor_convertido_compra: 478.97,
      valor_convertido_venda: 479.03,
    });
  });

  test('Aceita valor decimal: 10.5 USD', async () => {
    const response = await axios.get(url('USD', '2023-06-27', '10.5'));

    expect(response.status).toBe(200);
    expect(response.data.valor).toBe(10.5);
    expect(response.data.valor_convertido_compra).toBe(50.29);
  });

  test('Fim de semana usa o último dia útil: USD e 2025-02-16', async () => {
    const response = await axios.get(url('USD', '2025-02-16', '1'));

    expect(response.status).toBe(200);
    expect(response.data.data).toBe('2025-02-14');
    expect(response.data.tipo_boletim).toBe('FECHAMENTO PTAX');
  });

  test('Valor inválido retorna 400', async () => {
    const response = await axios.get(url('USD', '2023-06-27', '-5'), {
      validateStatus: () => true,
    });

    expect(response.status).toBe(400);
    expect(response.data).toMatchObject({
      type: 'format_error',
      name: 'INVALID_AMOUNT_VALUE',
    });
  });

  test('Moeda inexistente retorna 400', async () => {
    const response = await axios.get(url('ZZZ', '2023-06-27', '100'), {
      validateStatus: () => true,
    });

    expect(response.status).toBe(400);
    expect(response.data).toMatchObject({
      type: 'currency_error',
      name: 'INVALID_CURRENCY_VALUE',
    });
  });

  test('Data futura retorna 400', async () => {
    const response = await axios.get(url('USD', '2099-01-01', '100'), {
      validateStatus: () => true,
    });

    expect(response.status).toBe(400);
    expect(response.data).toMatchObject({ name: 'NO_FUTURE_DATE' });
  });

  test('Data anterior a 1984-11-28 retorna 400', async () => {
    const response = await axios.get(url('USD', '1984-05-28', '100'), {
      validateStatus: () => true,
    });

    expect(response.status).toBe(400);
    expect(response.data).toMatchObject({ name: 'NO_DATA_AVAILABLE' });
  });

  test('Não aceita o dia de hoje', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const response = await axios.get(url('USD', today, '100'), {
      validateStatus: () => true,
    });

    expect(response.status).toBe(400);
  });
});
