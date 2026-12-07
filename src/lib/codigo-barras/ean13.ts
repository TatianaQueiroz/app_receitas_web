// Validação do dígito verificador de um código EAN-13.
//
// Regra de ouro da Etapa 3: nunca confiar na decodificação de barras só pela
// imagem. Isso vale tanto para leitura manual quanto para o que a IA "lê" na
// foto — os 13 dígitos impressos são sempre conferidos aqui antes de aceitar
// o código, e o dígito verificador tem que bater.

/** Remove espaços/traços e confirma que sobraram só dígitos. */
function normalizar(codigo: string): string {
  return codigo.replace(/[\s-]/g, "");
}

export interface ResultadoValidacaoEAN13 {
  valido: boolean;
  motivo?: string;
  codigoNormalizado: string;
}

/** Calcula o dígito verificador (último dígito) de um EAN-13 a partir dos 12 primeiros. */
export function calcularDigitoVerificadorEAN13(primeiros12Digitos: string): number {
  if (!/^\d{12}$/.test(primeiros12Digitos)) {
    throw new Error("Esperado exatamente 12 dígitos para calcular o verificador do EAN-13.");
  }
  // Padrão GS1: posições ímpares (1ª, 3ª, ...) peso 1, pares peso 3,
  // contando da esquerda a partir de 1.
  let soma = 0;
  for (let i = 0; i < 12; i++) {
    const digito = Number(primeiros12Digitos[i]);
    const peso = i % 2 === 0 ? 1 : 3;
    soma += digito * peso;
  }
  const resto = soma % 10;
  return resto === 0 ? 0 : 10 - resto;
}

/** Valida um EAN-13 completo (13 dígitos, dígito verificador incluso). */
export function validarEAN13(codigo: string): ResultadoValidacaoEAN13 {
  const codigoNormalizado = normalizar(codigo);

  if (!/^\d{13}$/.test(codigoNormalizado)) {
    return {
      valido: false,
      motivo: "EAN-13 deve ter exatamente 13 dígitos numéricos.",
      codigoNormalizado,
    };
  }

  const digitoEsperado = calcularDigitoVerificadorEAN13(codigoNormalizado.slice(0, 12));
  const digitoInformado = Number(codigoNormalizado[12]);

  if (digitoEsperado !== digitoInformado) {
    return {
      valido: false,
      motivo: `Dígito verificador inválido: esperado ${digitoEsperado}, informado ${digitoInformado}.`,
      codigoNormalizado,
    };
  }

  return { valido: true, codigoNormalizado };
}
