// Rótulo oficial em PDF: tabela de informação nutricional no formato
// oficial (fundo branco, letras pretas, colunas 100 g / porção / %VD),
// "Porções por embalagem", "Porção: X g (medida caseira)" — Anexos XI e
// XII da IN Anvisa nº 75/2020 — além da lupa frontal, alergênicos, lactose,
// glúten, lista de ingredientes e dados obrigatórios da RDC 727/2022.

import { Document, Page, Text, View, StyleSheet, Font } from "@react-pdf/renderer";
import { NOMES_NUTRIENTE, UNIDADES_NUTRIENTE, NUTRIENTES } from "@/lib/calculo/constantes";
import type { ResultadoCalculoReceita } from "@/lib/receitas/calculo-receita";
import type { DadosRotulo } from "./montar-rotulo";

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 9, fontFamily: "Helvetica", backgroundColor: "#ffffff", color: "#000000" },
  titulo: { fontSize: 14, fontWeight: 700, marginBottom: 8 },
  secao: { marginBottom: 10, borderWidth: 1, borderColor: "#000000", padding: 8 },
  secaoTitulo: { fontSize: 10, fontWeight: 700, marginBottom: 4, textTransform: "uppercase" },
  linha: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2, borderBottomWidth: 0.5, borderBottomColor: "#999999" },
  linhaHeader: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#000000", paddingBottom: 2, fontWeight: 700 },
  col: { flex: 1 },
  colDireita: { flex: 1, textAlign: "right" },
  alerta: { backgroundColor: "#000000", color: "#ffffff", padding: 4, marginTop: 4, fontWeight: 700, fontSize: 9 },
  negritoCaixaAlta: { fontWeight: 700, textTransform: "uppercase", marginTop: 4 },
});

function fmt(n: number | null | undefined, casas = 1) {
  if (n == null) return "—";
  return n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

export const TAMANHOS_ROTULO = {
  A4: "A4",
  A5: "A5",
  A6: "A6",
  "10x15": { width: 283, height: 425 }, // 10x15 cm a 72dpi
} as const;
export type TamanhoRotulo = keyof typeof TAMANHOS_ROTULO;

export function RotuloPdfDocument({
  nomeReceita,
  resultado,
  dados,
  numeroPorcoesOuUnidades,
  pesoPorcaoG,
  tamanho = "A4",
}: {
  nomeReceita: string;
  resultado: ResultadoCalculoReceita;
  dados: DadosRotulo;
  numeroPorcoesOuUnidades: number | null;
  pesoPorcaoG: number | null;
  tamanho?: TamanhoRotulo;
}) {
  const n = resultado.nutricional;
  return (
    <Document>
      <Page size={TAMANHOS_ROTULO[tamanho] as any} style={styles.page}>
        <Text style={styles.titulo}>{dados.rotuloTexto?.denominacaoVenda || nomeReceita}</Text>

        <View style={styles.secao}>
          <Text style={styles.secaoTitulo}>Informação Nutricional</Text>
          <Text>Porções por embalagem: {numeroPorcoesOuUnidades ?? "—"}</Text>
          <Text style={{ marginBottom: 6 }}>
            Porção: {pesoPorcaoG != null ? `${fmt(pesoPorcaoG, 0)} g` : "—"} (medida caseira a definir pelo responsável técnico)
          </Text>
          <View style={styles.linhaHeader}>
            <Text style={styles.col}>Nutriente</Text>
            <Text style={styles.colDireita}>100 g</Text>
            <Text style={styles.colDireita}>Porção</Text>
            <Text style={styles.colDireita}>%VD*</Text>
          </View>
          {NUTRIENTES.map((chave) => (
            <View key={chave} style={styles.linha}>
              <Text style={styles.col}>{NOMES_NUTRIENTE[chave]}</Text>
              <Text style={styles.colDireita}>
                {fmt(n.por100g?.[chave])} {UNIDADES_NUTRIENTE[chave]}
              </Text>
              <Text style={styles.colDireita}>
                {n.porPorcao ? `${fmt(n.porPorcao[chave])} ${UNIDADES_NUTRIENTE[chave]}` : "—"}
              </Text>
              <Text style={styles.colDireita}>
                {n.percentualVD?.[chave] != null ? `${fmt(n.percentualVD[chave])}%` : "—"}
              </Text>
            </View>
          ))}
          <Text style={{ marginTop: 6, fontSize: 7 }}>
            *%VD com base em uma dieta de 2.000 kcal ou 8.400 kJ. Seus valores diários podem ser maiores ou menores
            dependendo das suas necessidades energéticas.
          </Text>
        </View>

        {n.lupaFrontal &&
          Object.values(n.lupaFrontal)
            .filter((l) => l.altoEm)
            .map((l) => (
              <Text key={l.rotulo} style={styles.alerta}>
                {l.rotulo}
              </Text>
            ))}

        <View style={styles.secao}>
          <Text style={styles.secaoTitulo}>Ingredientes</Text>
          <Text>{dados.listaIngredientesTexto ?? "—"}</Text>
        </View>

        <View style={styles.secao}>
          {dados.alergenicosTexto && <Text style={styles.negritoCaixaAlta}>{dados.alergenicosTexto}</Text>}
          {dados.podeConterTexto && <Text style={styles.negritoCaixaAlta}>{dados.podeConterTexto}</Text>}
          {dados.contemLactose && <Text style={styles.negritoCaixaAlta}>CONTÉM LACTOSE</Text>}
          <Text style={styles.negritoCaixaAlta}>{dados.gluteTexto}</Text>
        </View>

        <View style={styles.secao}>
          <Text style={styles.secaoTitulo}>Dados obrigatórios (RDC 727/2022)</Text>
          <Text>Conteúdo líquido: {dados.rotuloTexto?.conteudoLiquido ?? "—"}</Text>
          <Text>Fabricante/origem: {dados.rotuloTexto?.fabricanteInfo ?? "—"}</Text>
          <Text>Lote: {dados.rotuloTexto?.lote ?? "—"}</Text>
          <Text>Validade: {dados.rotuloTexto?.validade ?? "—"}</Text>
          {dados.rotuloTexto?.instrucoesConservacao && <Text>Conservação: {dados.rotuloTexto.instrucoesConservacao}</Text>}
          {dados.rotuloTexto?.instrucoesUsoPreparo && <Text>Uso/preparo: {dados.rotuloTexto.instrucoesUsoPreparo}</Text>}
        </View>

        <Text style={{ fontSize: 7, color: "#555555" }}>
          Rótulo PROVISÓRIO gerado pelo app Irmãos Kehdi — validar com o responsável técnico antes do uso comercial.
        </Text>
      </Page>
    </Document>
  );
}
