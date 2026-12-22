import BadRequestError from '@/errors/BadRequestError';

export const CLOSING_BULLETIN = 'FECHAMENTO PTAX';
export const MAX_AMOUNT = 1_000_000_000_000;

/**
 * Converte o texto do path em número. Aceita apenas dígitos com ponto
 * decimal opcional (até 8 casas), ex.: "100", "100.5", "0.01".
 */
export const parseAmount = (raw) => {
  if (!/^\d+(\.\d{1,8})?$/.test(String(raw))) {
    throw new BadRequestError({
      message:
        'Valor inválido, utilize um número positivo com ponto decimal, ex.: 100.50',
      type: 'format_error',
      name: 'INVALID_AMOUNT_VALUE',
    });
  }

  const amount = Number(raw);

  if (amount <= 0 || amount >= MAX_AMOUNT) {
    throw new BadRequestError({
      message: `Valor inválido, deve ser maior que zero e menor que ${MAX_AMOUNT}`,
      type: 'format_error',
      name: 'INVALID_AMOUNT_VALUE',
    });
  }

  return amount;
};

const toReais = (amount, rate) => Number((amount * rate).toFixed(2));

/**
 * Escolhe o boletim de fechamento PTAX da lista de cotações do dia e
 * converte o valor (na moeda estrangeira) para Reais, pela compra e pela venda.
 * Retorna null quando o dia não tem boletim de fechamento.
 */
export const convertToBrl = (amount, quotes) => {
  const closing = quotes.find((item) => item.tipo_boletim === CLOSING_BULLETIN);

  if (!closing) return null;

  return {
    tipo_boletim: closing.tipo_boletim,
    data_hora_cotacao: closing.data_hora_cotacao,
    cotacao_compra: closing.cotacao_compra,
    cotacao_venda: closing.cotacao_venda,
    valor_convertido_compra: toReais(amount, closing.cotacao_compra),
    valor_convertido_venda: toReais(amount, closing.cotacao_venda),
  };
};
