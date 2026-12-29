// A page's text cut into words, and modules made into functions: neither engine lets a page bring its own `import` through its public interface in the same way.
(() => {
  const word = /\s+|\/\/[^\n]*|\/\*[^]*?\*\/|[\p{ID_Start}$_#][\p{ID_Continue}$\u200c\u200d]*|(?:0[xXbBoO][\da-fA-F_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?)n?|"(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*'|\*\*=?|=>|\?\.(?!\d)|\+\+|--|[^]/uy, pattern = /\/(?:[^\\/[\n]|\\.|\[(?:[^\\\]\n]|\\.)*\])+\/[a-z]*/y;
  const words = (text, at, list, inside) => {
    let deep = 0, last = ""; while (at < text.length) {
      const c = text[at]; let next;
      if (c === "`") { next = template(text, at); } else if (c === "/" && !/[/*]/.test(text[at + 1]) && !(/^[\w$)\]}#"'`]/.test(last) && !/^(?:return|typeof|case|in|of|do|else|void|delete|throw|new|instanceof|await|yield)$/.test(last))) { pattern.lastIndex = at; const m = pattern.exec(text); next = at + (m ? m[0].length : 1); } else { word.lastIndex = at; next = at + word.exec(text)[0].length; }
      const w = text.slice(at, next); if (inside && w === "}" && !deep) return at; if (w === "{") deep++; if (w === "}") deep--; list?.push(w); if (!/^\s|^\/[/*]/.test(w)) last = w; at = next;
    } return at;
  };
  const template = (text, at) => { for (at++; at < text.length; at++) { if (text[at] === "\\") at++; else if (text[at] === "`") return at + 1; else if (text[at] === "$" && text[at + 1] === "{") at = words(text, at + 2, null, true); } return at; };
  const blank = (w) => /^(?:\s|\/[/*])/.test(w), NAME = "[\\p{ID_Start}$_][\\p{ID_Continue}$\\u200c\\u200d]*", TEXT = `(?:"([^"\\n]*)"|'([^'\\n]*)')`, GAP = "(?:\\s|//[^\\n]*\\n|/\\*[^]*?\\*/)*";
  const at_word = (made) => new RegExp(made.replaceAll(" ", GAP), "uy");
  const IMPORT = at_word(`import (?:(?:(${NAME}) (?:, )?)?(?:\\* as (${NAME})|\\{([^}]*)\\})? from )?${TEXT} ;?`);
  const FROM = at_word(`export (?:\\*(?: as (${NAME}))?|\\{([^}]*)\\}) from ${TEXT} ;?`), LIST = at_word("export \\{([^}]*)\\} ;?");
  const DEFAULT = at_word("export default(?![\\p{ID_Continue}$])"), NAMED = at_word(`(?:async )?(?:function(?: \\*)?|class) (?!extends\\b)(${NAME})`), VALUE = /export\s+(const|let|var)(?![\p{ID_Continue}$])/uy;
  const UNNAMED = at_word("export default ((?:async )?(?:function(?: \\*)?|class))(?![\\p{ID_Continue}$])");
  const try_at = (how, text, at) => { how.lastIndex = at; return how.exec(text); };
  // `a, b as c, default as d`: pairs of what it is called there and here.
  const pairs = (list) => list.replace(/\/\*[^]*?\*\/|\/\/[^\n]*/g, "").split(",").map((p) => p.trim()).filter(Boolean).map((p) => { const m = p.split(/\s+as\s+/).map((n) => n.replace(/^["']|["']$/g, "")); return [m[0], m[1] ?? m[0]]; });
  /** What a module's text asks for and gives: { text, asks: [where], brings: [[where's number, name there or null for all, name here]], gives: [[name, how it is said here]], all: [numbers of what is handed on whole] } */
  const module = (text, refuse) => {
    const list = [], asks = [], brings = [], gives = [], all = [], cuts = []; words(text, 0, list);
    const ask = (where) => { let i = asks.indexOf(where); if (i < 0) i = asks.push(where) - 1; return i; };
    let last = "", past = 0;
    for (let i = 0, at = 0; i < list.length; at += list[i++].length) {
      const w = list[i]; if (blank(w)) continue; const before = last; last = w;
      if (at < past || w !== "import" && w !== "export" || before === "." || before === "?.") continue;
      let n = i + 1; while (n < list.length && blank(list[n])) n++; const next = list[n];
      if (w === "import" && (next === "(" || next === ".")) refuse(next === "(" ? "import()" : "import.meta");
      if (next === ":" || next === "(") continue;
      let m; const cut = (size, by = "") => { cuts.push([at, at + size, by]); past = at + size; };
      if (w === "import") {
        if (!(m = try_at(IMPORT, text, at))) refuse("this import"); const from = ask(m[4] ?? m[5]);
        if (m[1]) brings.push([from, "default", m[1]]); if (m[2]) brings.push([from, null, m[2]]); if (m[3]) for (const [there, here] of pairs(m[3])) brings.push([from, there, here]); cut(m[0].length);
      } else if ((m = try_at(FROM, text, at))) {
        const from = ask(m[3] ?? m[4]); if (m[2] !== undefined) for (const [there, name] of pairs(m[2])) gives.push([name, `$from[${from}][${JSON.stringify(there)}]`]); else if (m[1]) gives.push([m[1], `$from[${from}]`]); else all.push(from); cut(m[0].length);
      } else if ((m = try_at(LIST, text, at))) { for (const [here, name] of pairs(m[1])) gives.push([name, here]); cut(m[0].length);
      } else if ((m = try_at(DEFAULT, text, at))) {
        const start = at + m[0].length, gap = /\s*/y; gap.lastIndex = start; const named = try_at(NAMED, text, start + gap.exec(text)[0].length); gives.push(["default", named ? named[1] : "$default"]);
        const unnamed = !named && try_at(UNNAMED, text, at); if (unnamed) cut(unnamed[0].length, `${unnamed[1]} $default`); else cut(m[0].length, named ? "" : "const $default =");
      } else if ((m = try_at(VALUE, text, at))) {
        // Every name before the end of the statement: the first, and after each comma that lies in nothing.
        let inside = 0, wanted = true, line = false; const patterns = [];
        for (let k = n + 1; k < list.length; k++) { const v = list[k]; if (blank(v)) { if (v.includes("\n")) line = true; continue; }
          if (!inside && (v === ";" || line && /^(?:const|let|var|function|class|async|export|import|if|for|while|do|switch|try|throw)$/.test(v) && !wanted)) break; line = false;
          if (wanted && !inside) { if (v === "{" || v === "[") refuse("export of what is taken apart"); patterns.push(v); wanted = false; } if (/^[([{]$/.test(v)) inside++; else if (/^[)\]}]$/.test(v)) inside--; else if (v === "," && !inside) wanted = true; }
        for (const name of patterns) gives.push([name, name]); cut(6);
      } else if ((m = try_at(NAMED, text, at + /^export\s*/.exec(text.slice(at, at + 99))[0].length))) { gives.push([m[1], m[1]]); cut(6);
      } else refuse("this export");
    }
    let out = "", from = 0; for (const [a, b, by] of cuts) { out += text.slice(from, a) + by + text.slice(a, b).replace(/[^\n]+/g, " "); from = b; } return { text: out + text.slice(from), asks, brings, gives, all };
  };
  globalThis.__words = { words, module };
})();
