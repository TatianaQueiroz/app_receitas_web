// Monta a declaração obrigatória de alergênicos (RDC Anvisa nº 727/2022,
// Arts. 13-15) a partir dos alergênicos cadastrados nos ingredientes da
// receita. Nunca inventa o texto: usa os templates vindos de ConfigLegal
// (ver src/lib/config-legal/seed.ts), preenchidos com a lista de alimentos
// efetivamente presente.

export interface AlergenicoIngrediente {
  alergenico: string;
  status: "CONTEM" | "NAO_CONTEM" | "RISCO_CONTAMINACAO_CRUZADA";
  derivado: boolean;
}

export interface TemplatesAlergenicos {
  contem: string;
  derivados: string;
  contemEDerivados: string;
  podeConter: string;
}

export interface ResultadoDeclaracaoAlergenicos {
  /** null quando não há nenhum alergênico CONTEM/RISCO na receita. */
  textoAutomatico: string | null;
  alimentosContem: string[];
  alimentosDerivados: string[];
  alimentosContemEDerivados: string[];
}

function formatarLista(itens: string[]): string {
  return itens.map((i) => i.toUpperCase()).join(", ");
}

/** Agrupa por nome de alergênico: para cada um, vê se há registro(s) com
 * derivado=false (fonte direta), derivado=true (derivado), ou ambos — isso
 * decide entre os 3 formatos do Art. 13. Ingredientes com status NAO_CONTEM
 * não entram na declaração automática (não há "contém" a declarar); status
 * RISCO_CONTAMINACAO_CRUZADA também não entra aqui — é tratado só pelo campo
 * manual de "pode conter" (RotuloTexto.podeConterTexto), porque contaminação
 * cruzada depende de julgamento humano sobre a linha de produção, não da
 * composição do ingrediente. */
export function montarDeclaracaoAlergenicos(
  alergenicosDosIngredientes: AlergenicoIngrediente[],
  templates: TemplatesAlergenicos,
): ResultadoDeclaracaoAlergenicos {
  const porAlergenico = new Map<string, { direto: boolean; derivado: boolean }>();

  for (const a of alergenicosDosIngredientes) {
    if (a.status !== "CONTEM") continue;
    const atual = porAlergenico.get(a.alergenico) ?? { direto: false, derivado: false };
    if (a.derivado) atual.derivado = true;
    else atual.direto = true;
    porAlergenico.set(a.alergenico, atual);
  }

  const soDireto: string[] = [];
  const soDerivado: string[] = [];
  const ambos: string[] = [];
  for (const [nome, flags] of porAlergenico) {
    if (flags.direto && flags.derivado) ambos.push(nome);
    else if (flags.derivado) soDerivado.push(nome);
    else soDireto.push(nome);
  }
  soDireto.sort();
  soDerivado.sort();
  ambos.sort();

  const frases: string[] = [];
  if (soDireto.length > 0) frases.push(templates.contem.replace("{LISTA}", formatarLista(soDireto)));
  if (soDerivado.length > 0) frases.push(templates.derivados.replace("{LISTA}", formatarLista(soDerivado)));
  if (ambos.length > 0) frases.push(templates.contemEDerivados.replace("{LISTA}", formatarLista(ambos)));

  return {
    textoAutomatico: frases.length > 0 ? frases.join(" ") : null,
    alimentosContem: soDireto,
    alimentosDerivados: soDerivado,
    alimentosContemEDerivados: ambos,
  };
}

/** Texto de contaminação cruzada ("pode conter") — SEMPRE manual (RotuloTexto.
 * podeConterTexto), porque depende de avaliação humana da linha de produção
 * (RDC 727/2022, Art. 14, §1º: Programa de Controle de Alergênicos), nunca
 * calculado automaticamente a partir dos ingredientes. Esta função só aplica
 * o template oficial quando o texto livre já foi informado. */
export function formatarPodeConter(listaLivre: string, template: string): string {
  return template.replace("{LISTA}", listaLivre.toUpperCase());
}
