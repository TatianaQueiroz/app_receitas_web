import { describe, expect, it } from "vitest";
import { validarEAN13, calcularDigitoVerificadorEAN13 } from "../ean13";

describe("EAN-13 — Caso 2 do briefing da Etapa 3", () => {
  it("aceita 7898215150138 (dígito verificador correto)", () => {
    const resultado = validarEAN13("7898215150138");
    expect(resultado.valido).toBe(true);
  });

  it("recusa o mesmo código com um dígito trocado", () => {
    // Troca o penúltimo dígito (3 -> 4), invalidando o verificador.
    const resultado = validarEAN13("7898215150148");
    expect(resultado.valido).toBe(false);
    expect(resultado.motivo).toMatch(/dígito verificador/i);
  });

  it("recusa código com quantidade errada de dígitos", () => {
    expect(validarEAN13("12345").valido).toBe(false);
    expect(validarEAN13("").valido).toBe(false);
  });

  it("recusa código com caracteres não numéricos", () => {
    expect(validarEAN13("789821515013X").valido).toBe(false);
  });

  it("ignora espaços e traços ao normalizar", () => {
    const resultado = validarEAN13("789-8215-150138");
    expect(resultado.valido).toBe(true);
    expect(resultado.codigoNormalizado).toBe("7898215150138");
  });

  it("calcula o dígito verificador isoladamente", () => {
    expect(calcularDigitoVerificadorEAN13("789821515013")).toBe(8);
  });
});
