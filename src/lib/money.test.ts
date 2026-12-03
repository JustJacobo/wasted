import { describe, expect, it } from "vitest";
import { roundAmount, roundOptions } from "./money";

describe("redondear un monto", () => {
  it("al mil de arriba o de abajo", () => {
    expect(roundAmount(4500, "up")).toBe(5000);
    expect(roundAmount(4500, "down")).toBe(4000);
    expect(roundAmount(6700, "up")).toBe(7000);
    expect(roundAmount(6200, "down")).toBe(6000);
    expect(roundAmount(7000, "up")).toBe(7000);
  });

  it("ofrece las dos opciones solo si el monto no termina en mil", () => {
    expect(roundOptions(4500)).toEqual({ up: 5000, down: 4000 });
    expect(roundOptions(6700)).toEqual({ up: 7000, down: 6000 });
    expect(roundOptions(1000)).toEqual({});
    expect(roundOptions(25000)).toEqual({});
  });

  it("sin bajar a cero", () => {
    expect(roundOptions(800)).toEqual({ up: 1000 });
    expect(roundOptions(1)).toEqual({ up: 1000 });
  });

  it("montos enormes no pierden precisión", () => {
    expect(roundOptions(999_999_999_999)).toEqual({ up: 1_000_000_000_000, down: 999_999_999_000 });
  });
});
