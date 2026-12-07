// Constantes compartilhadas do motor de cálculo nutricional e de custo.
// Nomes e ordem espelham o que já foi confirmado no projeto anterior
// (app_custo_bandejas/core/constantes.py), generalizados para qualquer receita.

export const NUTRIENTES = [
  "energiaKcal",
  "carboidratosG",
  "acucaresTotaisG",
  "acucaresAdicionadosG",
  "proteinaG",
  "gordurasTotaisG",
  "gordurasSaturadasG",
  "gordurasTransG",
  "fibraG",
  "sodioMg",
] as const;

export type NutrienteChave = (typeof NUTRIENTES)[number];

export const UNIDADES_NUTRIENTE: Record<NutrienteChave, string> = {
  energiaKcal: "kcal",
  carboidratosG: "g",
  acucaresTotaisG: "g",
  acucaresAdicionadosG: "g",
  proteinaG: "g",
  gordurasTotaisG: "g",
  gordurasSaturadasG: "g",
  gordurasTransG: "g",
  fibraG: "g",
  sodioMg: "mg",
};

export const NOMES_NUTRIENTE: Record<NutrienteChave, string> = {
  energiaKcal: "Valor energético",
  carboidratosG: "Carboidratos totais",
  acucaresTotaisG: "Açúcares totais",
  acucaresAdicionadosG: "Açúcares adicionados",
  proteinaG: "Proteínas",
  gordurasTotaisG: "Gorduras totais",
  gordurasSaturadasG: "Gorduras saturadas",
  gordurasTransG: "Gorduras trans",
  fibraG: "Fibra alimentar",
  sodioMg: "Sódio",
};

/** Nutriente por 100g de um ingrediente; `null` = dado ausente (nunca tratar como zero). */
export type NutrientesPor100g = Record<NutrienteChave, number | null>;
