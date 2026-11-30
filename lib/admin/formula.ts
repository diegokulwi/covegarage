/**
 * Calculadora mínima para fórmulas sencillas de Excel, para cuando el archivo no trae guardado el resultado
 * (pasa con los .xlsx que se descargan de Google Sheets: un importe escrito como «=100,50+20» llega sin valor).
 *
 * Entiende números, + − * / ^, porcentajes (21%), paréntesis, referencias a celdas de la misma hoja (H10, $H$10)
 * y las funciones SUM, ROUND, ABS, MIN y MAX. Cualquier otra cosa devuelve null (no se calcula nada a medias).
 * No usa eval ni Function: es un analizador propio.
 */

type Tok = { t: "num"; v: number } | { t: "ref"; v: string } | { t: "fn"; v: string } | { t: "op"; v: string };

export interface FormulaEnv {
  /** Valor numérico de una celda (null si no es un número; una celda vacía vale 0). */
  celda: (ref: string) => number | null;
}

const MAX_LEN = 300;
const MAX_RANGO = 2000;

function tokenizar(s: string): Tok[] | null {
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    if (/\s/.test(s[i])) {
      i++;
      continue;
    }
    const rest = s.slice(i);
    let m = rest.match(/^(?:\d+(?:\.\d+)?|\.\d+)/);
    if (m) {
      out.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    m = rest.match(/^[A-Za-z]+(?=\()/);
    if (m) {
      out.push({ t: "fn", v: m[0].toUpperCase() });
      i += m[0].length;
      continue;
    }
    m = rest.match(/^\$?[A-Za-z]{1,3}\$?\d+/);
    if (m) {
      out.push({ t: "ref", v: m[0].replace(/\$/g, "").toUpperCase() });
      i += m[0].length;
      continue;
    }
    if ("+-*/^%(),:".includes(s[i])) {
      out.push({ t: "op", v: s[i] });
      i++;
      continue;
    }
    return null; // texto, comillas, otras hojas, nombres…: no lo sé leer
  }
  return out;
}

const colNum = (c: string) => c.split("").reduce((a, ch) => a * 26 + (ch.charCodeAt(0) - 64), 0);
const colLetras = (n: number) => {
  let s = "";
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s;
  return s;
};

class NoSe extends Error {}

class Parser {
  private i = 0;
  private toks: Tok[];
  private env: FormulaEnv;
  constructor(toks: Tok[], env: FormulaEnv) {
    this.toks = toks;
    this.env = env;
  }

  run(): number {
    const v = this.expr();
    if (this.i < this.toks.length) throw new NoSe("sobra algo");
    return v;
  }

  private peek(): Tok | undefined {
    return this.toks[this.i];
  }
  private isOp(v: string): boolean {
    const t = this.peek();
    return !!t && t.t === "op" && t.v === v;
  }
  private take(v: string): void {
    if (!this.isOp(v)) throw new NoSe(`falta ${v}`);
    this.i++;
  }

  private expr(): number {
    let v = this.term();
    while (this.isOp("+") || this.isOp("-")) {
      const op = (this.toks[this.i++] as { v: string }).v;
      const r = this.term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }

  private term(): number {
    let v = this.power();
    while (this.isOp("*") || this.isOp("/")) {
      const op = (this.toks[this.i++] as { v: string }).v;
      const r = this.power();
      if (op === "/" && r === 0) throw new NoSe("división por cero");
      v = op === "*" ? v * r : v / r;
    }
    return v;
  }

  /** Como en Excel: el signo pega más que la potencia (-2^2 = 4) y las potencias se hacen de izquierda a derecha (2^3^2 = 64). */
  private power(): number {
    let v = this.signed();
    while (this.isOp("^")) {
      this.i++;
      v = Math.pow(v, this.signed());
    }
    return v;
  }

  private signed(): number {
    if (this.isOp("-")) {
      this.i++;
      return -this.signed();
    }
    if (this.isOp("+")) {
      this.i++;
      return this.signed();
    }
    return this.postfix();
  }

  private postfix(): number {
    let v = this.primary();
    while (this.isOp("%")) {
      this.i++;
      v = v / 100;
    }
    return v;
  }

  private num(ref: string): number {
    const v = this.env.celda(ref);
    if (v === null || !Number.isFinite(v)) throw new NoSe(`la celda ${ref} no es un número`);
    return v;
  }

  private primary(): number {
    const t = this.peek();
    if (!t) throw new NoSe("fin inesperado");
    if (t.t === "num") {
      this.i++;
      return t.v;
    }
    if (t.t === "ref") {
      this.i++;
      return this.num(t.v);
    }
    if (t.t === "fn") {
      this.i++;
      this.take("(");
      const args = this.args();
      this.take(")");
      return this.fn(t.v, args);
    }
    if (this.isOp("(")) {
      this.i++;
      const v = this.expr();
      this.take(")");
      return v;
    }
    throw new NoSe("no entiendo la fórmula");
  }

  /** Argumentos de una función: expresiones o rangos (A1:A9). */
  private args(): number[][] {
    const out: number[][] = [];
    if (this.isOp(")")) return out;
    for (;;) {
      const a = this.toks[this.i];
      const b = this.toks[this.i + 1];
      const c = this.toks[this.i + 2];
      if (a?.t === "ref" && b?.t === "op" && b.v === ":" && c?.t === "ref") {
        this.i += 3;
        out.push(this.rango(a.v, c.v));
      } else {
        out.push([this.expr()]);
      }
      if (this.isOp(",")) {
        this.i++;
        continue;
      }
      return out;
    }
  }

  private rango(desde: string, hasta: string): number[] {
    const m1 = desde.match(/^([A-Z]+)(\d+)$/);
    const m2 = hasta.match(/^([A-Z]+)(\d+)$/);
    if (!m1 || !m2) throw new NoSe("rango no válido");
    const [c1, c2] = [colNum(m1[1]), colNum(m2[1])].sort((x, y) => x - y);
    const [r1, r2] = [Number(m1[2]), Number(m2[2])].sort((x, y) => x - y);
    if ((c2 - c1 + 1) * (r2 - r1 + 1) > MAX_RANGO) throw new NoSe("rango demasiado grande");
    const vals: number[] = [];
    for (let c = c1; c <= c2; c++) {
      for (let r = r1; r <= r2; r++) {
        const v = this.env.celda(`${colLetras(c)}${r}`);
        if (v !== null && Number.isFinite(v)) vals.push(v); // las celdas de texto se saltan, como hace SUM en Excel
      }
    }
    return vals;
  }

  private fn(name: string, args: number[][]): number {
    const all = args.flat();
    switch (name) {
      case "SUM":
        return all.reduce((a, x) => a + x, 0);
      case "MIN":
        return all.length ? Math.min(...all) : 0;
      case "MAX":
        return all.length ? Math.max(...all) : 0;
      case "ABS":
        if (args.length !== 1 || args[0].length !== 1) throw new NoSe("ABS espera un valor");
        return Math.abs(args[0][0]);
      case "ROUND": {
        if (args.length !== 2 || args[0].length !== 1 || args[1].length !== 1) throw new NoSe("ROUND espera dos valores");
        const f = Math.pow(10, Math.trunc(args[1][0]));
        return Math.round(args[0][0] * f) / f;
      }
      default:
        throw new NoSe(`función ${name} no soportada`);
    }
  }
}

/** Resultado de la fórmula (sin el «=» inicial), o null si no se puede calcular con seguridad. */
export function evaluarFormula(formula: string, env: FormulaEnv): number | null {
  const f = formula.trim().replace(/^=/, "");
  if (f === "" || f.length > MAX_LEN) return null;
  const toks = tokenizar(f);
  if (!toks || toks.length === 0) return null;
  try {
    const v = new Parser(toks, env).run();
    return Number.isFinite(v) ? Math.round(v * 1e8) / 1e8 : null;
  } catch (e) {
    if (e instanceof NoSe) return null;
    throw e;
  }
}
