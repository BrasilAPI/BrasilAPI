/**
 * Remove a formatação do CNPJ sem apagar letras, já que as 12 primeiras
 * posições podem ser alfanuméricas (IN RFB nº 2.229/2024).
 */
export default function normalizeCnpj(cnpj) {
  return cnpj.replace(/[^0-9a-z]/gi, '').toUpperCase();
}
