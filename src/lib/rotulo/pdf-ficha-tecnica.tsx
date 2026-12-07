// Ficha técnica em PDF: ingredientes, rendimento, custo (só quando
// `mostrarCusto` é true — decidido pelo perfil do usuário na rota), tabela
// nutricional e rótulo.

import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import { NOMES_NUTRIENTE, UNIDADES_NUTRIENTE, NUTRIENTES } from "@/lib/calculo/constantes";
import type { ResultadoCalculoReceita } from "@/lib/receitas/calculo-receita";
import type { DadosRotulo } from "./montar-rotulo";

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 9, fontFamily: "Helvetica" },
  titulo: { fontSize: 14, fontWeight: 700, marginBottom: 8 },
  secao: { marginBottom: 10 },
  secaoTitulo: { fontSize: 10, fontWeight: 700, marginBottom: 4, textTransform: "uppercase", borderBottomWidth: 1, borderBottomColor: "#333333", paddingBottom: 2 },
  linha: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  col: { flex: 2 },
  colDireita: { flex: 1, textAlign: "right" },
  galeria: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  fotoItem: { width: 90, alignItems: "center" },
  foto: { width: 80, height: 80, objectFit: "contain", borderWidth: 1, borderColor: "#cccccc" },
  fotoLegenda: { fontSize: 7, textAlign: "center", marginTop: 2 },
});

function fmt(n: number | null | undefined, casas = 1) {
  if (n == null) return "—";
  return n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

export function FichaTecnicaPdfDocument({
  nomeReceita,
  resultado,
  dados,
  mostrarCusto,
  fotosIngredientes = [],
}: {
  nomeReceita: string;
  resultado: ResultadoCalculoReceita;
  dados: DadosRotulo;
  mostrarCusto: boolean;
  fotosIngredientes?: { nome: string; fotoUrl: string }[];
}) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.titulo}>Ficha técnica — {nomeReceita}</Text>

        <View style={styles.secao}>
          <Text style={styles.secaoTitulo}>Rendimento</Text>
          <Text>Peso cru total: {fmt(resultado.pesoCruTotalG, 0)} g</Text>
          <Text>Peso final: {fmt(resultado.pesoFinalG, 0)} g</Text>
          {resultado.rendimento && <Text>% de perda: {fmt(resultado.rendimento.perdaProcessoPct * 100, 1)}%</Text>}
        </View>

        {mostrarCusto && resultado.custo && (
          <View style={styles.secao}>
            <Text style={styles.secaoTitulo}>Custo</Text>
            <Text>Custo total da receita: R$ {fmt(resultado.custo.custoTotalReceita, 2)}</Text>
            <Text>
              Custo por unidade/porção:{" "}
              {resultado.custoPorUnidade?.custoPorUnidadeOuPorcao != null
                ? `R$ ${fmt(resultado.custoPorUnidade.custoPorUnidadeOuPorcao, 2)}`
                : "—"}
            </Text>
            {resultado.custo.ingredientes.map((i) => (
              <View key={i.nome} style={styles.linha}>
                <Text style={styles.col}>{i.nome}</Text>
                <Text style={styles.colDireita}>R$ {fmt(i.custoComPerda, 2)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.secao}>
          <Text style={styles.secaoTitulo}>Tabela nutricional (por 100 g)</Text>
          {NUTRIENTES.map((chave) => (
            <View key={chave} style={styles.linha}>
              <Text style={styles.col}>{NOMES_NUTRIENTE[chave]}</Text>
              <Text style={styles.colDireita}>
                {fmt(resultado.nutricional.por100g?.[chave])} {UNIDADES_NUTRIENTE[chave]}
              </Text>
            </View>
          ))}
        </View>

        {fotosIngredientes.length > 0 && (
          <View style={styles.secao}>
            <Text style={styles.secaoTitulo}>Fotos dos ingredientes</Text>
            <View style={styles.galeria}>
              {fotosIngredientes.map((f) => (
                <View key={f.nome} style={styles.fotoItem}>
                  <Image src={f.fotoUrl} style={styles.foto} />
                  <Text style={styles.fotoLegenda}>{f.nome}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.secao}>
          <Text style={styles.secaoTitulo}>Rótulo</Text>
          <Text>Ingredientes: {dados.listaIngredientesTexto ?? "—"}</Text>
          <Text>Alergênicos: {dados.alergenicosTexto ?? "Nenhum cadastrado"}</Text>
          <Text>Glúten: {dados.gluteTexto}</Text>
          <Text>Lactose: {dados.contemLactose ? "CONTÉM LACTOSE" : dados.lactoseErro ?? "Não atinge o limite"}</Text>
        </View>
      </Page>
    </Document>
  );
}
