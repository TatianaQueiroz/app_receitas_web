// Validações automáticas de uma leitura (por IA ou manual) de tabela
// nutricional antes de permitir salvar — Etapa 3.
//
// São só AVISOS (o briefing pede "avisar se algo estiver incoerente"), nunca
// um bloqueio automático: quem decide se o rótulo real tem uma inconsistência
// de verdade (acontece) é a pessoa confirmando a leitura.

import type { NutrienteChave, NutrientesPor100g } from "../calculo/constantes";
import { NOMES_NUTRIENTE } from "../calculo/constantes";

export interface AvisoCoerencia {
  campo: string;
  mensagem: string;
}

const TOLERANCIA_PROPORCAO = 0.15; // 15% — fotos/arredondamento de rótulo real têm folga
const TOLERANCIA_KCAL = 0.2; // 20% — soma de macros vs. kcal declarada no rótulo

/**
 * (a) Confere se os valores "por porção" são proporcionais aos valores "por
 * 100 g/mL" declarados, dado o peso da porção. Ex.: porção de 40g deveria ter
 * ~40% dos valores de 100g.
 */
export function conferirProporcaoPorcao(
  por100g: NutrientesPor100g,
  porPorcao: Partial<NutrientesPor100g>,
  pesoPorcaoG: number,
): AvisoCoerencia[] {
  const avisos: AvisoCoerencia[] = [];
  if (!pesoPorcaoG || pesoPorcaoG <= 0) {
    return [{ campo: "porção", mensagem: "Peso da porção ausente ou inválido — não foi possível conferir a proporção." }];
  }
  const fatorEsperado = pesoPorcaoG / 100;

  for (const chave of Object.keys(por100g) as NutrienteChave[]) {
    const valor100g = por100g[chave];
    const valorPorcao = porPorcao[chave];
    if (valor100g == null || valorPorcao == null) continue;
    if (valor100g === 0) {
      if (valorPorcao !== 0) {
        avisos.push({
          campo: chave,
          mensagem: `${NOMES_NUTRIENTE[chave]}: é 0 por 100g, mas a porção informa um valor diferente de 0.`,
        });
      }
      continue;
    }
    const esperado = valor100g * fatorEsperado;
    const desvio = Math.abs(valorPorcao - esperado) / Math.abs(esperado);
    if (desvio > TOLERANCIA_PROPORCAO) {
      avisos.push({
        campo: chave,
        mensagem: `${NOMES_NUTRIENTE[chave]}: por porção (${valorPorcao}) não é proporcional ao valor por 100g (${valor100g}) para uma porção de ${pesoPorcaoG}g — esperado por volta de ${esperado.toFixed(1)}.`,
      });
    }
  }
  return avisos;
}

/**
 * (b) Confere se a energia declarada bate aproximadamente com a soma dos
 * macronutrientes: 4 kcal/g para carboidratos e proteínas, 9 kcal/g para
 * gorduras totais (o rótulo real sempre tem alguma diferença de
 * arredondamento — por isso a tolerância).
 */
export function conferirCoerenciaKcal(valores: NutrientesPor100g): AvisoCoerencia[] {
  const { energiaKcal, carboidratosG, proteinaG, gordurasTotaisG } = valores;
  if (energiaKcal == null || carboidratosG == null || proteinaG == null || gordurasTotaisG == null) {
    return [];
  }
  const kcalCalculada = carboidratosG * 4 + proteinaG * 4 + gordurasTotaisG * 9;
  if (kcalCalculada === 0) return [];
  const desvio = Math.abs(energiaKcal - kcalCalculada) / kcalCalculada;
  if (desvio > TOLERANCIA_KCAL) {
    return [
      {
        campo: "energiaKcal",
        mensagem: `Valor energético declarado (${energiaKcal} kcal) diverge do calculado a partir dos macronutrientes (≈${kcalCalculada.toFixed(0)} kcal, usando 4 kcal/g para carboidratos e proteínas e 9 kcal/g para gorduras). Confira a foto antes de salvar.`,
      },
    ];
  }
  return [];
}
