// The document: nodes, attributes, selectors, reading and writing HTML, events, files. How it looks is css.js, layout.js and paint.js.
(() => {
  const window = globalThis, inside = window.__inside, { missing } = inside;

  // ---- Errors and events ----
  class DOMException extends Error { constructor(message = "", name = "Error") { super(message); Object.defineProperty(this, "name", { value: name }); } }
  window.DOMException ??= DOMException; const wrongly = inside.wrongly = (name, message) => new window.DOMException(message, name);
  class Event {
    constructor(type, { bubbles = false, cancelable = false, ...more } = {}) { this.type = String(type); this.bubbles = bubbles; this.cancelable = cancelable; this.target = this.currentTarget = null; this.defaultPrevented = false; this.timeStamp = 0; Object.assign(this, more); }
    preventDefault() { this.defaultPrevented = this.cancelable; } stopPropagation() { this.stopped = true; } stopImmediatePropagation() { this.stopped = this.over = true; }
  }
  class EventTarget {
    addEventListener(type, fn, how) { if (!fn) return; const all = (this.$heard ??= new Map()), list = all.get(type) ?? []; if (!list.some((l) => l.fn === fn)) list.push({ fn, once: how?.once }); all.set(type, list); }
    removeEventListener(type, fn) { const list = this.$heard?.get(type); if (list) this.$heard.set(type, list.filter((l) => l.fn !== fn)); }
    dispatchEvent(e) {
      e.target ??= this;
      for (let at = this; at; at = e.bubbles ? at.parentNode ?? (at === document ? window : null) : null) {
        e.currentTarget = at; const own = at[`on${e.type}`]; if (typeof own === "function") own.call(at, e);
        for (const l of [...at.$heard?.get(e.type) ?? []]) { if (e.over) break; if (l.once) at.removeEventListener(e.type, l.fn); typeof l.fn === "function" ? l.fn.call(at, e) : l.fn.handleEvent(e); }
        if (e.stopped) break;
      }
      return !e.defaultPrevented;
    }
  }
  Object.assign(window, { Event, CustomEvent: class CustomEvent extends Event { constructor(t, o = {}) { super(t, o); this.detail = o.detail ?? null; } }, EventTarget });
  for (const name of ["UIEvent", "MouseEvent", "PointerEvent", "KeyboardEvent", "MessageEvent", "ProgressEvent", "ErrorEvent", "AnimationEvent", "TransitionEvent"]) window[name] = { [name]: class extends Event {} }[name];
  for (const k of ["addEventListener", "removeEventListener", "dispatchEvent"]) window[k] = EventTarget.prototype[k].bind(window);

  // ---- Nodes ----
  // What may change the look says so here: css.js keeps what it worked out until then. "tree": anything; "style": this element's own style; "text": words only. What is not in the page yet changes nothing.
  const changed = (what, node, name) => { if (what === "style" || node.isConnected) inside.on_change(what, node, name); };
  const HTML = "http://www.w3.org/1999/xhtml", SVG = "http://www.w3.org/2000/svg", NONE = Object.freeze([]);
  class Node extends EventTarget {
    parentNode = null; $kids = NONE;
    get ownerDocument() { return this === document ? null : document; }
    get childNodes() { return this.$kids; } get firstChild() { return this.$kids[0] ?? null; } get lastChild() { return this.$kids.at(-1) ?? null; }
    get parentElement() { return this.parentNode instanceof Element ? this.parentNode : null; }
    get nextSibling() { const all = this.parentNode?.$kids; return all?.[all.indexOf(this) + 1] ?? null; } get previousSibling() { const all = this.parentNode?.$kids; return all?.[all.indexOf(this) - 1] ?? null; }
    get isConnected() { return this.getRootNode() === document; } get baseURI() { return window.location.href; }
    getRootNode() { let n = this; while (n.parentNode) n = n.parentNode; return n; }
    hasChildNodes() { return this.$kids.length > 0; } contains(n) { for (; n; n = n.parentNode) if (n === this) return true; return false; }
    // Every way of putting something into the tree comes down to this.
    $put(list, before = null) {
      const all = []; for (const one of list) if (one instanceof DocumentFragment) all.push(...one.$kids); else all.push(one instanceof Node ? one : new Text(String(one)));
      for (const n of all) { if (n.contains(this)) throw wrongly("HierarchyRequestError", "The new child element contains the parent."); if (n === before) before = n.nextSibling; n.$leave(); }
      if (this.$kids === NONE) this.$kids = []; const at = before ? this.$kids.indexOf(before) : this.$kids.length; if (at < 0) throw wrongly("NotFoundError", "The node before which the new node is to be inserted is not a child of this node.");
      this.$kids.splice(at, 0, ...all); for (const n of all) { n.parentNode = this; if (ids && n.nodeType === 1) n.$named(); }
      if (all.length) changed("tree", this);
    }
    $leave() { const p = this.parentNode; if (!p) return; p.$kids.splice(p.$kids.indexOf(this), 1); this.parentNode = null; changed("tree", p); }
    appendChild(n) { this.$put([n]); return n; } insertBefore(n, b) { this.$put([n], b); return n; } removeChild(n) { if (n.parentNode !== this) throw wrongly("NotFoundError", "The node to be removed is not a child of this node."); n.$leave(); return n; } replaceChild(n, old) { this.$put([n], old); old.$leave(); return old; }
    get textContent() { return this.$kids.map((n) => n.nodeType === 8 ? "" : n.textContent).join(""); }
    set textContent(t) { t = t === null ? "" : String(t); if (this.$kids.length === 1 && this.$kids[0].nodeType === 3 && t) { this.$kids[0].data = t; return; } this.$clear(); if (t) this.$put([t]); }
    $clear() { if (!this.$kids.length) return; for (const n of this.$kids) n.parentNode = null; this.$kids = NONE; changed("tree", this); }
    cloneNode(deep) { const n = this.$copy(); if (deep) n.$put(this.$kids.map((k) => k.cloneNode(true))); return n; }
    normalize() { for (const n of [...this.$kids]) { const b = n.previousSibling; if (n.nodeType !== 3) n.normalize(); else if (!n.data) n.$leave(); else if (b?.nodeType === 3) { b.data += n.data; n.$leave(); } } }
    isSameNode(n) { return n === this; } isEqualNode(n) { return !!n && written(n) === written(this); }
    compareDocumentPosition(n) { if (n === this) return 0; if (this.contains(n)) return 20; if (n.contains(this)) return 10; const all = [...walk(this.getRootNode())], a = all.indexOf(this), b = all.indexOf(n); return b < 0 ? 1 : a < b ? 4 : 2; }
  }
  Object.assign(Node, { ELEMENT_NODE: 1, TEXT_NODE: 3, COMMENT_NODE: 8, DOCUMENT_NODE: 9, DOCUMENT_FRAGMENT_NODE: 11, DOCUMENT_POSITION_DISCONNECTED: 1, DOCUMENT_POSITION_PRECEDING: 2, DOCUMENT_POSITION_FOLLOWING: 4, DOCUMENT_POSITION_CONTAINS: 8, DOCUMENT_POSITION_CONTAINED_BY: 16 });
  // Every node below one, in the order of the page.
  function* walk(n) { yield n; for (const k of n.$kids) yield* walk(k); }

  const beside = {   // what elements and pieces of text both have
    remove() { this.$leave(); }, before(...all) { this.parentNode?.$put(all, this); }, after(...all) { this.parentNode?.$put(all, this.nextSibling); }, replaceWith(...all) { const p = this.parentNode, next = this.nextSibling; if (!p) return; this.$leave(); p.$put(all, next); },
    get nextElementSibling() { const all = this.parentNode?.$kids ?? []; for (let i = all.indexOf(this) + 1; i < all.length; i++) if (all[i].nodeType === 1) return all[i]; return null; },
    get previousElementSibling() { const all = this.parentNode?.$kids ?? []; for (let i = all.indexOf(this) - 1; i >= 0; i--) if (all[i].nodeType === 1) return all[i]; return null; },
  }, within = {   // what elements, fragments and the document have
    append(...all) { this.$put(all); }, prepend(...all) { this.$put(all, this.firstChild); }, replaceChildren(...all) { this.$clear(); this.$put(all); },
    get children() { return this.$kids.filter((n) => n.nodeType === 1); }, get childElementCount() { return this.children.length; }, get firstElementChild() { return this.$kids.find((n) => n.nodeType === 1) ?? null; }, get lastElementChild() { return this.$kids.findLast((n) => n.nodeType === 1) ?? null; },
    querySelector(text) { const s = selectors(String(text)); for (const n of below(this)) if (matches(n, s, this)) return n; return null; },
    querySelectorAll(text) { const s = selectors(String(text)), out = []; for (const n of below(this)) if (matches(n, s, this)) out.push(n); out.item = (i) => out[i] ?? null; return out; },
    getElementById(id) { for (const n of below(this)) if (n.id === id) return n; return null; },
    getElementsByTagName(name) { name = name.toLowerCase(); return [...below(this)].filter((n) => name === "*" || n.localName.toLowerCase() === name); }, getElementsByClassName(names) { return this.querySelectorAll(names.trim().split(/\s+/).map((n) => `.${CSS.escape(n)}`).join("")); },
  };
  function* below(n) { for (const k of n.$kids) if (k.nodeType === 1) { yield k; yield* below(k); } }
  const give = (Kind, traits) => Object.defineProperties(Kind.prototype, Object.getOwnPropertyDescriptors(traits));

  class CharacterData extends Node {
    constructor(data = "") { super(); this.$data = String(data); }
    get data() { return this.$data; } set data(v) { v = v === null ? "" : String(v); if (v === this.$data) return; this.$data = v; changed("text", this); }
    get nodeValue() { return this.$data; } set nodeValue(v) { this.data = v; } get textContent() { return this.$data; } set textContent(v) { this.data = v; } get length() { return this.$data.length; }
    $copy() { return new this.constructor(this.$data); } appendData(t) { this.data += t; } substringData(a, n) { return this.$data.substr(a, n); }
    splitText(at) { const t = new Text(this.$data.slice(at)); this.data = this.$data.slice(0, at); this.parentNode?.$put([t], this.nextSibling); return t; }
  }
  give(CharacterData, beside);
  class Text extends CharacterData { get nodeType() { return 3; } get nodeName() { return "#text"; } get wholeText() { return this.$data; } }
  class Comment extends CharacterData { get nodeType() { return 8; } get nodeName() { return "#comment"; } }
  class DocumentFragment extends Node { get nodeType() { return 11; } get nodeName() { return "#document-fragment"; } $copy() { return new DocumentFragment(); } get innerHTML() { return this.$kids.map(written).join(""); } set innerHTML(t) { this.$clear(); this.$put(read_html(String(t), this)); } }
  give(DocumentFragment, within);

  // ---- An element's own style: names as CSS writes them, with values as text ----
  const kebab = (k) => k === "cssFloat" ? "float" : k.replace(/^(webkit|moz|ms)(?=[A-Z])/, "-$1").replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  class CSSStyleDeclaration {
    $all = new Map(); $of = null;
    constructor(of) { this.$of = of; }
    // Chrome keeps the parts of "margin", not the word: what is said later stands, whichever way it is said. Here the word is kept as it was said, and
    // takes its place at the end, after the parts it replaces; it is written out only once a part of it changes on its own.
    #put(name, value, how, reading) {
      if (name.startsWith("--") || !inside.parts) { const old = this.$all.get(name); if (reading && old?.how && !how) return; if (old) old.value = value, old.how = how; else this.$all.set(name, { value, how }); return; }
      const own = inside.parts(name, value);
      for (const [k, had] of [...this.$all]) { if (k.startsWith("--") || reading && had.how && !how) continue; const its = inside.parts(k, had.value); let all = true, some = false; for (const p of its) if (own.has(p)) some = true; else all = false;
        if (some && all) { if (k !== name || own.size > 1) this.$all.delete(k); } else if (some && had.how && !how) this.#apart(k); }
      if (reading && !how && this.$all.get(name)?.how) return;
      const old = this.$all.get(name); if (old) old.value = value, old.how = how; else this.$all.set(name, { value, how });
    }
    // Writes a word out into its parts, where it stands.
    #apart(word) { const had = [...this.$all]; this.$all.clear(); for (const [k, v] of had) if (k !== word) this.$all.set(k, v); else for (const [p, value] of inside.written_out(k, v.value)) { this.$all.delete(p); this.$all.set(p, { value, how: v.how }); } }
    setProperty(name, value, how = "") {
      name = name.startsWith("--") ? name : name.toLowerCase(); value = value === null || value === undefined ? "" : String(value).trim(); if (!value) return void this.removeProperty(name);
      if (inside.is_valid && !inside.is_valid(name, value)) return;
      const old = this.$all.get(name); if (old && old.value === value && old.how === how && !(inside.parts?.(name, value).size > 1)) return; this.#put(name, value, how, false); this.$told(name);
    }
    removeProperty(name) {
      name = name.startsWith("--") ? name : name.toLowerCase(); const was = this.getPropertyValue(name); let gone = this.$all.delete(name);
      if (inside.parts && !name.startsWith("--")) { const own = inside.parts(name); for (const [k, had] of [...this.$all]) { if (k.startsWith("--")) continue; const its = [...inside.parts(k, had.value)], in_it = its.filter((p) => own.has(p)); if (!in_it.length) continue; gone = true; if (in_it.length === its.length) this.$all.delete(k); else if (/\bvar\(/i.test(had.value)) missing("CSS", `taking ${name} out of ${k}: ${had.value}`); else { this.#apart(k); for (const p of in_it) this.$all.delete(p); } } }
      if (gone) this.$told(name); return was;
    }
    getPropertyValue(name) { const own = this.$all.get(name); if (own) return own.value; if (!inside.parts || name.startsWith("--")) return ""; const whole = inside.joined(this.$all, name); if (whole) return whole; const n = [...inside.parts(name)][0]; let v = ""; for (const [k, had] of this.$all) if (!k.startsWith("--") && inside.parts(k, had.value).has(n) && inside.parts(name).size === 1) v = /\bvar\(/i.test(had.value) ? "" : inside.written_out(k, had.value).find(([p]) => p === n)?.[1] ?? v; return v; } getPropertyPriority(name) { return this.$all.get(name)?.how ?? ""; }
    get cssText() { return [...this.$all].map(([k, { value, how }]) => `${k}: ${value}${how ? " !important" : ""};`).join(" "); }
    set cssText(text) { this.$all.clear(); for (const [k, value, how] of inside.declarations(String(text))) if (!inside.is_valid || inside.is_valid(k, value)) this.#put(k, value, how ? "important" : "", true); this.$told(null); }
    get length() { return this.$all.size; } item(i) { return [...this.$all.keys()][i] ?? ""; } [Symbol.iterator]() { return this.$all.keys(); }
    $told(name) { if (this.$of) { this.$of.$styled = true; changed("style", this.$of, name); } }
  }
  // As much as css.js needs before it is there, and for attributes: "a: b; c: d !important".
  inside.declarations ??= (text) => inside.split_css(text.replace(/\/\*[^]*?\*\//g, ""), /;/).flatMap((line) => { const at = line.indexOf(":"); if (at < 1) return []; let value = line.slice(at + 1).trim(), k = line.slice(0, at).trim(); const how = /!\s*important\s*$/i.test(value); if (how) value = value.replace(/!\s*important\s*$/i, "").trim(); return value ? [[k.startsWith("--") ? k : k.toLowerCase(), value, how]] : []; });
  // el.style.anything: a name that no element has had yet comes past here once, and then has a place of its own.
  const spell = (k) => { const name = kebab(k); Object.defineProperty(CSSStyleDeclaration.prototype, k, { configurable: true, enumerable: true, get() { return this.getPropertyValue(name); }, set(v) { this.setProperty(name, v); } }); };
  Object.setPrototypeOf(CSSStyleDeclaration.prototype, new Proxy(Object.prototype, {
    get: (_, k, self) => { if (typeof k !== "string" || k in Object.prototype || !/^[a-zA-Z-]+$/.test(k) || k === "toJSON" || k === "then") return Object.prototype[k]; spell(k); return self[k]; },
    set: (_, k, v, self) => { if (typeof k !== "string" || k[0] === "$") return Reflect.defineProperty(self, k, { value: v, writable: true, configurable: true }); spell(k); self[k] = v; return true; },
    has: () => true,
  }));

  class DOMTokenList {
    constructor(of) { this.$of = of; } get $list() { return this.$of.className.split(/\s+/).filter((v, i, all) => v && all.indexOf(v) === i); } $write(list) { this.$of.className = list.join(" "); }
    add(...n) { const l = this.$list, more = n.map(String).filter((v) => !l.includes(v)); if (more.length) this.$write([...l, ...more]); } remove(...n) { const l = this.$list, left = l.filter((v) => !n.includes(v)); if (left.length < l.length) this.$write(left); }
    contains(n) { return this.$list.includes(n); } toggle(n, on = !this.contains(n)) { on ? this.add(n) : this.remove(n); return !!on; } replace(a, b) { const l = this.$list, i = l.indexOf(a); if (i < 0) return false; l[i] = b; this.$write(l); return true; }
    get length() { return this.$list.length; } item(i) { return this.$list[i] ?? null; } get value() { return this.$of.className; } set value(v) { this.$of.className = v; } forEach(f) { this.$list.forEach(f); } [Symbol.iterator]() { return this.$list[Symbol.iterator](); } toString() { return this.value; }
  }
  const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  let ids = true;   // whether elements with an id are names of the page
  class Element extends Node {
    $attrs = null; $style = null; $styled = false;
    constructor(name = "div", space = HTML) { super(); this.localName = name; this.namespaceURI = space; }
    get nodeType() { return 1; } get tagName() { return this.namespaceURI === HTML ? this.localName.toUpperCase() : this.localName; } get nodeName() { return this.tagName; } get prefix() { return null; }
    $copy() { const n = made(this.localName, this.namespaceURI); for (const [k, v] of this.$attrs ?? []) n.setAttribute(k, v); if (this.$styled) n.style.cssText = this.style.cssText; return n; }
    get style() { return this.$style ??= new CSSStyleDeclaration(this); } set style(v) { this.style.cssText = v; }
    get classList() { return new DOMTokenList(this); }
    get dataset() { return this.$data ??= new Proxy({}, { get: (_, k) => typeof k === "string" ? this.getAttribute(`data-${kebab(k)}`) ?? undefined : undefined, set: (_, k, v) => { this.setAttribute(`data-${kebab(k)}`, v); return true; }, has: (_, k) => this.hasAttribute(`data-${kebab(String(k))}`), deleteProperty: (_, k) => { this.removeAttribute(`data-${kebab(k)}`); return true; }, ownKeys: () => this.getAttributeNames().filter((k) => k.startsWith("data-")).map((k) => camel(k.slice(5))), getOwnPropertyDescriptor: (_, k) => ({ enumerable: true, configurable: true, value: this.getAttribute(`data-${kebab(k)}`) }) }); }
    getAttribute(k) { k = this.$name(k); if (k === "style" && this.$styled) return this.style.cssText; return this.$attrs?.get(k) ?? null; }
    setAttribute(k, v) { k = this.$name(k); v = String(v); const old = this.$attrs?.get(k); if (k === "style") { this.style.cssText = v; (this.$attrs ??= new Map()).set(k, v); return; } if (old === v) return; (this.$attrs ??= new Map()).set(k, v); if (k === "id") this.$named(); if (k === "onload" || k === "onerror") missing("HTML", `${k}="…"`); this.$attribute?.(k, v, old); changed("attribute", this); }
    removeAttribute(k) { k = this.$name(k); if (k === "style") this.style.cssText = ""; if (this.$attrs?.delete(k)) { this.$attribute?.(k, null); changed("attribute", this); } }
    hasAttribute(k) { k = this.$name(k); return !!this.$attrs?.has(k) || k === "style" && this.$styled; } toggleAttribute(k, on = !this.hasAttribute(k)) { on ? this.hasAttribute(k) || this.setAttribute(k, "") : this.removeAttribute(k); return !!on; }
    getAttributeNames() { const all = [...this.$attrs?.keys() ?? []]; return this.$styled && !all.includes("style") ? [...all, "style"] : all; } get attributes() { return this.getAttributeNames().map((name) => ({ name, localName: name, value: this.getAttribute(name) })); }
    setAttributeNS(_, k, v) { this.setAttribute(k.replace(/^xlink:/, ""), v); } getAttributeNS(_, k) { return this.getAttribute(k); } removeAttributeNS(_, k) { this.removeAttribute(k); } hasAttributeNS(_, k) { return this.hasAttribute(k); }
    $name(k) { return this.namespaceURI === HTML ? String(k).toLowerCase() : String(k); }
    // <canvas id="film"> is `film` to the page's scripts, unless they or the browser have something of that name.
    $named() { const id = this.$attrs?.get("id"); if (id && !(id in window)) Object.defineProperty(window, id, { configurable: true, get: () => document.getElementById(id) ?? undefined, set: (value) => Object.defineProperty(window, id, { value, writable: true, configurable: true, enumerable: true }) }); for (const k of this.$kids) if (k.nodeType === 1) k.$named(); }
    get id() { return this.$attrs?.get("id") ?? ""; } set id(v) { this.setAttribute("id", v); }
    get className() { return this.$attrs?.get("class") ?? ""; } set className(v) { this.setAttribute("class", v); }
    get innerHTML() { return this.$kids.map(written).join(""); } set innerHTML(t) { this.$clear(); this.$put(read_html(String(t), this)); }
    get outerHTML() { return written(this); } set outerHTML(t) { this.replaceWith(...read_html(String(t), this.parentNode)); }
    get innerText() { return inside.inner_text ? inside.inner_text(this) : this.textContent; } set innerText(t) { this.$clear(); String(t).split("\n").forEach((line, i) => { if (i) this.$put([made("br")]); if (line) this.$put([line]); }); }
    insertAdjacentHTML(where, t) { const home = /^before?begin|^afterend/i.test(where) ? this.parentNode : this; this.$module_at(where, read_html(String(t), home)); }
    insertAdjacentElement(where, n) { this.$module_at(where, [n]); return n; } insertAdjacentText(where, t) { this.$module_at(where, [String(t)]); }
    $module_at(where, all) { switch (where.toLowerCase()) { case "beforebegin": return this.before(...all); case "afterbegin": return this.prepend(...all); case "beforeend": return this.append(...all); case "afterend": return this.after(...all); } throw wrongly("SyntaxError", `${where} is no place`); }
    matches(text) { return matches(this, selectors(String(text)), this); } closest(text) { const s = selectors(String(text)); for (let n = this; n?.nodeType === 1; n = n.parentNode) if (matches(n, s, this)) return n; return null; }
    attachShadow() { missing("attachShadow"); } get shadowRoot() { return null; }
    getBoundingClientRect() { return new DOMRect(...inside.box(this, "client")); } getClientRects() { return inside.boxes(this).map((b) => new DOMRect(...b)); }
    get clientWidth() { return Math.round(inside.box(this, "padding")[2] / inside.styled(this).magnified); } get clientHeight() { return Math.round(inside.box(this, "padding")[3] / inside.styled(this).magnified); } get clientLeft() { return Math.round(inside.box(this, "padding")[0] / inside.styled(this).magnified); } get clientTop() { return Math.round(inside.box(this, "padding")[1] / inside.styled(this).magnified); }
    get scrollWidth() { return Math.round(inside.box(this, "scroll")[2]); } get scrollHeight() { return Math.round(inside.box(this, "scroll")[3]); }
    scrollTop = 0; scrollLeft = 0; scrollIntoView() {} scrollTo() {}
    animate(frames, how) { return inside.animate(this, frames, how); } getAnimations(how) { return inside.animations ? inside.animations(this, how?.subtree) : []; }
    checkVisibility() { return inside.box(this, "seen"); }
  }
  give(Element, beside); give(Element, within);
  // How many whole pixels a box covers from where it stands: 267.6 wide are 267 pixels if it begins at .7 (SnapSizeToPixel).
  const span = (n, i) => { const o = inside.box(n, "offset"), k = inside.styled(n).magnified, w = o[i + 2] / k, at = n.$box?.inner === "inline" ? 0 : o[i] / k % 1; return Math.round(at + w) - Math.round(at) || (w > 4 / 64 ? 1 : 0); };
  class HTMLElement extends Element {
    get offsetWidth() { return span(this, 0); } get offsetHeight() { return span(this, 1); } get offsetLeft() { return Math.round(inside.box(this, "offset")[0] / inside.styled(this).magnified); } get offsetTop() { return Math.round(inside.box(this, "offset")[1] / inside.styled(this).magnified); } get offsetParent() { return inside.box(this, "parent"); }
    get hidden() { return this.hasAttribute("hidden"); } set hidden(v) { this.toggleAttribute("hidden", !!v); } get title() { return this.getAttribute("title") ?? ""; } set title(v) { this.setAttribute("title", v); }
    get lang() { return this.getAttribute("lang") ?? ""; } set lang(v) { this.setAttribute("lang", v); } get dir() { return this.getAttribute("dir") ?? ""; } set dir(v) { this.setAttribute("dir", v); }
    click() { this.dispatchEvent(new Event("click", { bubbles: true, cancelable: true })); } focus() {} blur() {}
  }
  // Attributes that are also properties of the element.
  const mirrored = (Kind, words, numbers = "") => { for (const k of words.split(" ").filter(Boolean)) Object.defineProperty(Kind.prototype, k, { configurable: true, get() { return this.getAttribute(k) ?? ""; }, set(v) { this.setAttribute(k, v); } }); for (const k of numbers.split(" ").filter(Boolean)) Object.defineProperty(Kind.prototype, k, { configurable: true, get() { return parseInt(this.getAttribute(k)) || 0; }, set(v) { this.setAttribute(k, v | 0); } }); };
  const KINDS = {}, kind = (names, Kind) => { for (const n of names.split(" ")) KINDS[n] = Kind; if (Kind.name) window[Kind.name] = Kind; return Kind; };
  for (const [names, name] of Object.entries({ html: "HTMLHtmlElement", head: "HTMLHeadElement", body: "HTMLBodyElement", div: "HTMLDivElement", span: "HTMLSpanElement", p: "HTMLParagraphElement", a: "HTMLAnchorElement", pre: "HTMLPreElement", br: "HTMLBRElement", hr: "HTMLHRElement", ul: "HTMLUListElement", ol: "HTMLOListElement", li: "HTMLLIElement", "h1 h2 h3 h4 h5 h6": "HTMLHeadingElement", table: "HTMLTableElement", "td th": "HTMLTableCellElement", tr: "HTMLTableRowElement", "thead tbody tfoot": "HTMLTableSectionElement", button: "HTMLButtonElement", label: "HTMLLabelElement", meta: "HTMLMetaElement", title: "HTMLTitleElement", link: "HTMLLinkElement", "blockquote q": "HTMLQuoteElement" })) kind(names, { [name]: class extends HTMLElement {} }[name]);
  mirrored(window.HTMLAnchorElement, "href target rel"); mirrored(window.HTMLLinkElement, "href rel type media");
  kind("script", class HTMLScriptElement extends HTMLElement { get text() { return this.textContent; } set text(t) { this.textContent = t; } get src() { return this.getAttribute("src") ?? ""; } set src(v) { this.setAttribute("src", v); } get type() { return this.getAttribute("type") ?? ""; } set type(v) { this.setAttribute("type", v); } });
  kind("style", class HTMLStyleElement extends HTMLElement { get sheet() { return inside.sheet_of(this); } get media() { return this.getAttribute("media") ?? ""; } set media(v) { this.setAttribute("media", v); } });
  kind("template", class HTMLTemplateElement extends HTMLElement { get content() { return this.$content ??= new DocumentFragment(); } });
  class SVGElement extends Element { get className() { return { baseVal: this.getAttribute("class") ?? "", toString() { return this.baseVal; } }; } get classList() { return new DOMTokenList({ get className() { return this.of.getAttribute("class") ?? ""; }, set className(v) { this.of.setAttribute("class", v); }, of: this }); } get ownerSVGElement() { let n = this.parentNode; while (n && n.localName !== "svg") n = n.parentNode; return n ?? null; } }
  const SHAPES = {};   // SVG's own kinds, from svg.js
  inside.svg_kind = (names, Kind) => { for (const n of names.split(" ")) SHAPES[n] = Kind; window[Kind.name] = Kind; };
  const made = (name, space = HTML) => space === HTML ? new (KINDS[name] ?? HTMLElement)(name, space) : new (space === SVG ? SHAPES[name] ?? SVGElement : Element)(name, space);
  Object.assign(inside, { Element, HTMLElement, kind, mirrored, walk, below, made, changed, HTML, SVG, kebab, camel });

  class DOMRect { constructor(x = 0, y = 0, width = 0, height = 0) { Object.assign(this, { x, y, width, height }); } get left() { return Math.min(this.x, this.x + this.width); } get top() { return Math.min(this.y, this.y + this.height); } get right() { return Math.max(this.x, this.x + this.width); } get bottom() { return Math.max(this.y, this.y + this.height); } static fromRect(r = {}) { return new DOMRect(r.x, r.y, r.width, r.height); } toJSON() { const { x, y, width, height, top, right, bottom, left } = this; return { x, y, width, height, top, right, bottom, left }; } }
  Object.assign(window, { Node, Element, HTMLElement, SVGElement, CharacterData, Text, Comment, DocumentFragment, CSSStyleDeclaration, DOMTokenList, DOMRect, DOMRectReadOnly: DOMRect });

  // ---- Selectors ----
  // A selector: compounds from the right to the left, each with what stands between it and the next one. A compound: a list of tests.
  const known = new Map();
  function selectors(text) {
    let all = known.get(text); if (all) return all;
    all = inside.split_css(text, /,/).map((one) => selector(one.trim())); known.set(text, all); return all;
  }
  const NAME = String.raw`(?:\\[0-9a-fA-F]{1,6}\s?|\\[^\n]|[\w\u0080-\uffff-])+`, plain = (n) => n.replace(/\\([0-9a-fA-F]{1,6})\s?|\\(.)/g, (_, hex, c) => hex ? String.fromCodePoint(parseInt(hex, 16)) : c);
  const TOKEN = new RegExp(String.raw`\s*([>+~])\s*|(\s+)|#(${NAME})|\.(${NAME})|\[\s*(${NAME})\s*(?:([~|^$*]?=)\s*("[^"]*"|'[^']*'|${NAME})\s*([iIsS])?\s*)?\]|(::?)(${NAME})(\()?|(\*|${NAME})|(&)`, "y");
  function selector(text) {
    const parts = [{ tests: [], how: null }]; let i = 0, a = 0, b = 0, c = 0, pseudo = null; const wrong = () => { throw wrongly("SyntaxError", `'${text}' is not a valid selector.`); };
    if (!text) wrong(); const first = /^[>+~]/.exec(text); if (first) parts[0].tests.push((n, scope) => n === scope);
    while (i < text.length) {
      TOKEN.lastIndex = i; const m = TOKEN.exec(text); if (!m) wrong(); i = TOKEN.lastIndex; const tests = parts.at(-1).tests;
      if (m[1] || m[2]) { if (i < text.length) parts.push({ tests: [], how: m[1] ?? " " }); }
      else if (m[3]) { const id = plain(m[3]); a++; tests.push((n) => n.id === id); }
      else if (m[4]) { const name = plain(m[4]); b++; tests.push((n) => { const c = n.$attrs?.get("class"); return !!c && (c === name || ` ${c.replace(/\s+/g, " ")} `.includes(` ${name} `)); }); }
      else if (m[5]) { b++; const k = plain(m[5]), v = m[7] === undefined ? null : plain(m[7].replace(/^(["'])(.*)\1$/, "$2")), low = /i/i.test(m[8] ?? ""), up = (s) => low ? s.toLowerCase() : s, w = v === null ? null : up(v), how = m[6];
        tests.push(v === null ? (n) => n.hasAttribute(k) : (n) => { let h = n.getAttribute(k); if (h === null) return false; h = up(h); return how === "=" ? h === w : how === "~=" ? h.split(/\s+/).includes(w) : how === "|=" ? h === w || h.startsWith(`${w}-`) : !w ? false : how === "^=" ? h.startsWith(w) : how === "$=" ? h.endsWith(w) : h.includes(w); }); }
      else if (m[9]) {
        const name = plain(m[10]).toLowerCase(); let inner = null;
        if (m[11]) { let deep = 1, j = i, quote = null; for (; j < text.length && deep; j++) { const ch = text[j]; if (quote) { if (ch === quote) quote = null; } else if (ch === '"' || ch === "'") quote = ch; else if (ch === "(") deep++; else if (ch === ")") deep--; } inner = text.slice(i, j - 1).trim(); i = j; }
        if (m[9] === "::" || ["before", "after", "first-letter", "first-line"].includes(name)) { c++; pseudo = name; continue; }
        if (["is", "where", "not", "has", "matches", "-webkit-any"].includes(name)) {
          const list = name === "has" ? inside.split_css(inner, /,/).map((t) => selector(/^[>+~]/.test(t.trim()) ? t.trim() : ` ${t.trim()}`)) : selectors(inner), most = list.reduce((x, s) => s.weight > x ? s.weight : x, 0); if (name !== "where") { a += most >> 20; b += most >> 10 & 1023; c += most & 1023; }
          tests.push(name === "not" ? (n, scope) => !matches(n, list, scope) : name === "has" ? (n) => has(n, list) : (n, scope) => matches(n, list, scope)); continue;
        }
        b++; const test = PSEUDO[name]?.(inner); if (!test) wrong(); tests.push(test);
      } else if (m[12]) { if (m[12] !== "*") { const name = plain(m[12]), low = name.toLowerCase(); c++; tests.push((n) => n.localName === low || n.localName === name || n.localName.toLowerCase() === low && n.namespaceURI !== HTML); } }
      else if (m[13]) tests.push((n, scope) => n === scope);
    }
    return { parts: parts.reverse(), weight: a << 20 | b << 10 | c, pseudo, text };
  }
  const near = (n) => n.parentNode ? n.parentNode.$kids.filter((k) => k.nodeType === 1) : [n], alike = (n) => near(n).filter((k) => k.localName === n.localName);
  // an+b, and whether the nth of a list fits.
  const nth = (text) => { text = text.toLowerCase().trim(); if (text === "odd") return [2, 1]; if (text === "even") return [2, 0]; const m = /^([+-]?\d*)n\s*(?:([+-])\s*(\d+))?$/.exec(text); if (m) return [m[1] === "" || m[1] === "+" ? 1 : m[1] === "-" ? -1 : +m[1], m[3] ? +(m[2] + m[3]) : 0]; if (/^[+-]?\d+$/.test(text)) return [0, +text]; throw wrongly("SyntaxError", `${text} counts nothing`); };
  const fits = ([a, b], i) => a ? (i - b) / a >= 0 && (i - b) % a === 0 : i === b;
  const counted = (list, back) => (inner) => { const [text, of] = inner.split(/\s+of\s+/), how = nth(text), s = of && selectors(of); return (n) => { const all = list(n).filter((k) => !s || matches(k, s, k)); if (back) all.reverse(); const i = all.indexOf(n); return i >= 0 && fits(how, i + 1); }; };
  const PSEUDO = {
    root: () => (n) => n === document.documentElement, scope: () => (n, scope) => n === scope || scope === document && n === document.documentElement, empty: () => (n) => !n.$kids.some((k) => k.nodeType === 1 || k.nodeType === 3 && k.data),
    "first-child": () => (n) => near(n)[0] === n, "last-child": () => (n) => near(n).at(-1) === n, "only-child": () => (n) => near(n).length === 1, "first-of-type": () => (n) => alike(n)[0] === n, "last-of-type": () => (n) => alike(n).at(-1) === n, "only-of-type": () => (n) => alike(n).length === 1,
    "nth-child": counted(near), "nth-last-child": counted(near, true), "nth-of-type": counted(alike), "nth-last-of-type": counted(alike, true),
    lang: (l) => { l = l.replace(/["']/g, "").toLowerCase(); return (n) => { for (; n?.nodeType === 1; n = n.parentNode) { const v = n.getAttribute("lang")?.toLowerCase(); if (v !== undefined && v !== null) return v === l || v.startsWith(`${l}-`); } return false; }; },
    checked: () => (n) => n.hasAttribute("checked") || n.hasAttribute("selected"), disabled: () => (n) => n.hasAttribute("disabled"), enabled: () => (n) => /^(button|input|select|textarea)$/.test(n.localName) && !n.hasAttribute("disabled"), defined: () => () => true, link: () => (n) => n.localName === "a" && n.hasAttribute("href"), "any-link": () => (n) => n.localName === "a" && n.hasAttribute("href"),
  };
  for (const never of ["hover", "active", "focus", "focus-visible", "focus-within", "target", "fullscreen", "placeholder-shown", "autofill", "invalid", "modal", "popover-open"]) PSEUDO[never] = () => () => false;
  const fit = (n, { tests }, scope) => { for (const t of tests) if (!t(n, scope)) return false; return true; };
  function follows(n, parts, i, scope) {   // parts[i] fits n already
    if (i === parts.length - 1) return true; const next = parts[i + 1];
    switch (parts[i].how) {
      case ">": { const p = n.parentNode; return p?.nodeType === 1 && fit(p, next, scope) && follows(p, parts, i + 1, scope); }
      case "+": { const p = n.previousElementSibling; return !!p && fit(p, next, scope) && follows(p, parts, i + 1, scope); }
      case "~": for (let p = n.previousElementSibling; p; p = p.previousElementSibling) if (fit(p, next, scope) && follows(p, parts, i + 1, scope)) return true; return false;
      default: for (let p = n.parentNode; p?.nodeType === 1; p = p.parentNode) if (fit(p, next, scope) && follows(p, parts, i + 1, scope)) return true; return false;
    }
  }
  const matching = (n, s, scope) => (n = n.$like ?? n, fit(n, s.parts[0], scope) && follows(n, s.parts, 0, scope)), matches = (n, all, scope) => { for (const s of all) if (!s.pseudo && matching(n, s, scope)) return true; return false; };
  PSEUDO.visited = () => missing("CSS", ":visited");
  // :has(> a b): the first compound of each is the element itself.
  function has(n, list) { return list.some((s) => { const whole = { ...s, parts: [...s.parts.slice(0, -1), { ...s.parts.at(-1), tests: s.parts.at(-1).tests.length ? s.parts.at(-1).tests : [(m, scope) => m === scope] }] }, beside = s.parts.at(-2)?.how; for (const k of beside === "+" || beside === "~" ? near(n).flatMap((m) => [m, ...below(m)]) : below(n)) if (matching(k, whole, n)) return true; return false; }); }
  Object.assign(inside, { selectors, matching, matches });
  window.CSS = { escape: (t) => String(t).replace(/[^\w\u0080-\uffff-]|^(?=\d)|^-(?=\d|$)/g, (c, i) => c && !/\d/.test(c) ? `\\${c}` : `${c ? `\\${c}` : `\\3${String(t)[i]} `}`), supports: (a, b) => inside.supports ? inside.supports(a, b) : true };

  // ---- HTML as text ----
  const VOID = new Set("area base br col embed hr img input link meta param source track wbr".split(" ")), RAW = new Set(["script", "style", "textarea", "title"]);
  const LETTERS = Object.fromEntries("amp:38 lt:60 gt:62 quot:34 apos:39 nbsp:160 iexcl:161 cent:162 pound:163 yen:165 sect:167 uml:168 copy:169 laquo:171 not:172 shy:173 reg:174 deg:176 plusmn:177 sup2:178 sup3:179 acute:180 micro:181 para:182 middot:183 sup1:185 ordm:186 raquo:187 frac14:188 frac12:189 frac34:190 iquest:191 times:215 szlig:223 divide:247 Agrave:192 Aacute:193 Acirc:194 Atilde:195 Auml:196 Aring:197 AElig:198 Ccedil:199 Egrave:200 Eacute:201 Ecirc:202 Euml:203 Ntilde:209 Ouml:214 Oslash:216 Uuml:220 agrave:224 aacute:225 acirc:226 atilde:227 auml:228 aring:229 aelig:230 ccedil:231 egrave:232 eacute:233 ecirc:234 euml:235 igrave:236 iacute:237 icirc:238 iuml:239 ntilde:241 ograve:242 oacute:243 ocirc:244 otilde:245 ouml:246 oslash:248 ugrave:249 uacute:250 ucirc:251 uuml:252 yuml:255 OElig:338 oelig:339 fnof:402 circ:710 tilde:732 ensp:8194 emsp:8195 thinsp:8201 hairsp:8202 zwnj:8204 zwj:8205 lrm:8206 rlm:8207 ndash:8211 mdash:8212 lsquo:8216 rsquo:8217 sbquo:8218 ldquo:8220 rdquo:8221 bdquo:8222 dagger:8224 Dagger:8225 bull:8226 hellip:8230 permil:8240 prime:8242 Prime:8243 lsaquo:8249 rsaquo:8250 euro:8364 trade:8482 larr:8592 uarr:8593 rarr:8594 darr:8595 harr:8596 rArr:8658 minus:8722 lowast:8727 radic:8730 infin:8734 sum:8721 asymp:8776 ne:8800 le:8804 ge:8805 loz:9674 spades:9824 clubs:9827 hearts:9829 diams:9830 check:10003 star:9734 starf:9733 phone:9742 alpha:945 beta:946 gamma:947 delta:948 pi:960 sigma:963 omega:969 Delta:916 Omega:937 Sigma:931 numsp:8199 puncsp:8200".split(" ").map((p) => { const [k, v] = p.split(":"); return [k, String.fromCodePoint(+v)]; }));
  const decoded = (t) => t.includes("&") ? t.replace(/&(?:#[xX]([0-9a-fA-F]+)|#(\d+)|(\w+));?/g, (all, hex, ten, name) => hex ? String.fromCodePoint(parseInt(hex, 16)) : ten ? String.fromCodePoint(+ten) : LETTERS[name] ?? (all.endsWith(";") ? missing("HTML", `the letter ${all}`) : all)) : t;
  const escaped = (t) => t.replace(/[&\u00a0<>]/g, (c) => ({ "&": "&amp;", "\u00a0": "&nbsp;", "<": "&lt;", ">": "&gt;" })[c]);
  function written(n) {
    if (n.nodeType === 3) return RAW.has(n.parentNode?.localName) && n.parentNode.localName !== "title" ? n.data : escaped(n.data); if (n.nodeType === 8) return `<!--${n.data}-->`; if (n.nodeType !== 1) return n.$kids.map(written).join("");
    const start = `<${n.localName}${n.attributes.map(({ name, value }) => ` ${name}="${value.replace(/[&\u00a0"]/g, (c) => ({ "&": "&amp;", "\u00a0": "&nbsp;", '"': "&quot;" })[c])}"`).join("")}>`;
    return VOID.has(n.localName) && n.namespaceURI === HTML ? start : `${start}${n.$kids.map(written).join("")}</${n.localName}>`;
  }
  const BLOCKS = new Set("address article aside blockquote center details dialog dir div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr main menu nav ol p pre search section summary table ul".split(" "));
  // What a new tag closes, up to what holds it in.
  const CLOSES = { li: [["li"], ["ul", "ol", "menu"]], dt: [["dt", "dd"], ["dl"]], dd: [["dt", "dd"], ["dl"]], tr: [["tr", "td", "th"], ["table", "thead", "tbody", "tfoot"]], td: [["td", "th"], ["tr", "table"]], th: [["td", "th"], ["tr", "table"]], option: [["option"], ["select"]], tbody: [["tr", "td", "th", "thead", "tbody", "tfoot"], ["table"]], thead: [["tbody"], ["table"]], tfoot: [["tr", "td", "th", "tbody", "thead"], ["table"]] };
  const CASED = Object.fromEntries("linearGradient radialGradient clipPath textPath foreignObject animateMotion animateTransform feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR feGaussianBlur feImage feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile feTurbulence viewBox preserveAspectRatio gradientUnits gradientTransform patternUnits patternContentUnits patternTransform clipPathUnits maskUnits maskContentUnits stdDeviation baseFrequency numOctaves stitchTiles xChannelSelector yChannelSelector tableValues filterUnits primitiveUnits edgeMode kernelMatrix kernelUnitLength targetX targetY preserveAlpha surfaceScale specularConstant specularExponent diffuseConstant limitingConeAngle pointsAtX pointsAtY pointsAtZ pathLength startOffset textLength lengthAdjust spreadMethod markerWidth markerHeight markerUnits refX refY attributeName repeatCount keyTimes keySplines keyPoints calcMode".split(" ").map((n) => [n.toLowerCase(), n]));
  const TAG = /<(?:!--([^]*?)(?:--!?>|$)|!([^>]*)>|\/([a-zA-Z][^\s>/]*)[^>]*>|([a-zA-Z][^\s>/]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>)/g, ATTRIBUTE = /([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  // Reads HTML into `home`, whose scripts are given one by one: what stands behind a script is not there yet when it runs.
  const GOES_ON = /^(a|b|big|code|em|font|i|nobr|s|small|strike|strong|tt|u)$/;
  function* reading(text, home, space = HTML) {
    const open = [home], top = () => open.at(-1), spaces = [space]; let at = 0;
    const word = (t) => { if (!t) return; const p = top(); if (/^\s*$/.test(t) && /^(html|head|table|tbody|thead|tfoot|tr)$/.test(p.localName ?? "") && p.namespaceURI === HTML) { if (p.localName !== "head") return; } else if (["html", "head"].includes(p.localName)) body(); const q = top(), last = q.$kids.at(-1); if (last?.nodeType === 3) last.data += decoded(t); else q.$put([decoded(t)]); };
    const body = () => { if (home !== document.documentElement) return; while (open.length > 1) { open.pop(); spaces.pop(); } let b = document.body; if (!b) home.$put([b = made("body")]); open.push(b); spaces.push(HTML); };
    // These go on in what comes next if they were not ended with what they stand in (the list of active formatting elements).
    const whole = (from) => { for (let i = from; i < open.length; i++) if (spaces[i] === HTML && GOES_ON.test(open[i].localName)) missing("HTML", `<${open[i].localName}> that was never ended`); };
    const close = (names, until) => { for (let i = open.length - 1; i > 0; i--) { if (names.includes(open[i].localName) && open[i].namespaceURI === HTML) { whole(i + 1); open.length = i; spaces.length = i; return close(names, until); } if (until.includes(open[i].localName) || spaces[i] !== HTML) return; } };
    TAG.lastIndex = 0; const tag = new RegExp(TAG);
    for (;;) {
      tag.lastIndex = at; const m = tag.exec(text); word(text.slice(at, m ? m.index : undefined)); if (!m) break; at = tag.lastIndex;
      if (m[1] !== undefined) { top().$put([new Comment(m[1])]); continue; } if (m[2] !== undefined) continue;
      if (m[3]) {
        const name = m[3].toLowerCase(); if (name === "body" || name === "html") continue; if (name === "head") { if (top().localName === "head") { open.pop(); spaces.pop(); } continue; }
        if (name === "br") { top().$put([made("br")]); continue; } if (name === "p" && !open.some((n) => n.localName === "p")) { top().$put([made("p")]); continue; }
        for (let i = open.length - 1; i > 0; i--) if (open[i].localName.toLowerCase() === name) { if (spaces[i] === HTML) { whole(i + 1); if (GOES_ON.test(name) && i < open.length - 1) missing("HTML", `<${name}> that ends within another element`); } open.length = i; spaces.length = i; break; } else if (BLOCKS.has(open[i].localName) && !BLOCKS.has(name) && spaces[i] === HTML) { if (GOES_ON.test(name) && open.some((n) => n.localName === name)) missing("HTML", `<${name}> that ends within another element`); break; }
        continue;
      }
      const foreign = spaces.at(-1) !== HTML && top().localName !== "foreignObject", low = m[4].toLowerCase(), name = foreign ? CASED[low] ?? m[4] : low, given = [...m[5].matchAll(ATTRIBUTE)].map(([, k, a, b, c]) => [k, decoded(a ?? b ?? c ?? "")]);
      if (name === "html" && home === document.documentElement) { for (const [k, v] of given) home.setAttribute(k, v); continue; }
      if (name === "head" && home === document.documentElement) { if (!document.head) { const h = made("head"); home.$put([h]); open.push(h); spaces.push(HTML); } continue; }
      if (name === "body" && home === document.documentElement) { body(); for (const [k, v] of given) document.body.setAttribute(k, v); continue; }
      if (home === document.documentElement && (open.length === 1 || top().localName === "head")) { if (/^(base|link|meta|noscript|script|style|template|title)$/.test(name) && !document.body) { if (open.length === 1) { const h = document.head ?? home.appendChild(made("head")); open.push(h); spaces.push(HTML); } } else body(); }
      if (!foreign) { if (BLOCKS.has(name)) close(["p"], ["button", "table", "td", "th"]); if (CLOSES[name]) close(...CLOSES[name]); if (name === "tr" && top().localName === "table") { const b = made("tbody"); top().$put([b]); open.push(b); spaces.push(HTML); } if (/^(td|th)$/.test(name) && /^(table|tbody|thead|tfoot)$/.test(top().localName)) { if (top().localName === "table") { const b = made("tbody"); top().$put([b]); open.push(b); spaces.push(HTML); } const r = made("tr"); top().$put([r]); open.push(r); spaces.push(HTML); } }
      const space = foreign ? SVG : name === "svg" ? SVG : name === "math" ? missing("<math>") : HTML, n = made(name, space);
      for (const [k, v] of given) { const key = space === SVG ? CASED[k.toLowerCase()] ?? k.replace(/^xlink:/, "") : k; if (!n.hasAttribute(key)) n.setAttribute(key, v); }
      top().$put([n]);
      if (space === HTML && RAW.has(name)) { const end = new RegExp(`</${name}\\s*>`, "ig"); end.lastIndex = at; const e = end.exec(text), inner = text.slice(at, e ? e.index : undefined); at = e ? end.lastIndex : text.length; if (inner) n.$put([new Text(name === "title" || name === "textarea" ? decoded(inner) : inner)]); if (name === "script") yield n; continue; }
      if (m[6] && space === SVG || VOID.has(name) && space === HTML) continue;
      open.push(n); spaces.push(space); if (name === "template") open[open.length - 1] = n.content;
    }
    if (home === document.documentElement && !document.body) body();
  }
  inside.read_html = (t) => read_html(t);
  function read_html(text, around) { const f = new DocumentFragment(), inner = around?.namespaceURI === SVG && around.localName !== "foreignObject" ? SVG : HTML; for (const s of reading(text, f, inner)) void s; return [...f.$kids]; }   // scripts put in this way never run

  // ---- The document and the window ----
  class Document extends Node {
    get nodeType() { return 9; } get nodeName() { return "#document"; } get documentElement() { return this.$kids.find((n) => n.nodeType === 1) ?? null; }
    get head() { return this.documentElement.$kids.find((n) => n.localName === "head") ?? null; } get body() { return this.documentElement.$kids.find((n) => n.localName === "body") ?? null; }
    get title() { return this.querySelector("title")?.textContent.trim() ?? ""; } set title(t) { (this.querySelector("title") ?? this.head.appendChild(made("title"))).textContent = t; }
    get scripts() { return this.getElementsByTagName("script"); } get images() { return this.getElementsByTagName("img"); } get defaultView() { return window; } get location() { return window.location; } get URL() { return window.location.href; }
    get styleSheets() { return inside.sheets ? inside.sheets() : []; } adoptedStyleSheets = []; readyState = "loading"; hidden = false; visibilityState = "visible"; characterSet = "UTF-8"; compatMode = "CSS1Compat"; currentScript = null; timeline = { get currentTime() { return performance.now(); } };
    createElement(name) { return made(String(name).toLowerCase()); } createElementNS(space, name) { return made(String(name).replace(/^svg:/, ""), space ?? null); } createTextNode(t) { return new Text(t); } createComment(t) { return new Comment(t); } createDocumentFragment() { return new DocumentFragment(); }
    createEvent() { const e = new Event(""); e.initEvent = (t, b, c) => { e.type = t; e.bubbles = !!b; e.cancelable = !!c; }; return e; } importNode(n, deep) { return n.cloneNode(deep); } adoptNode(n) { n.$leave(); return n; }
    createRange() { return new Range(); } createTreeWalker(root, what = -1) { const all = [...walk(root)].filter((n) => what === -1 || what & 1 << n.nodeType - 1); let i = all[0] === root ? 0 : -1; return { root, currentNode: root, nextNode() { return i + 1 < all.length ? this.currentNode = all[++i] : null; } }; }
    getAnimations() { return inside.animations ? inside.animations() : []; } elementFromPoint() { return missing("elementFromPoint"); } hasFocus() { return true; } open() { missing("document.open"); } write() { missing("document.write"); }
  }
  give(Document, within);
  class Range { setStart(n, i) { this.startContainer = n; this.startOffset = i; } setEnd(n, i) { this.endContainer = n; this.endOffset = i; } selectNodeContents(n) { this.setStart(n, 0); this.setEnd(n, n.nodeType === 3 ? n.length : n.$kids.length); } selectNode(n) { const p = n.parentNode, i = p.$kids.indexOf(n); this.setStart(p, i); this.setEnd(p, i + 1); } getClientRects() { return inside.range_boxes(this).map((b) => new DOMRect(...b)); } getBoundingClientRect() { const all = this.getClientRects(); if (!all.length) return new DOMRect(); const x = Math.min(...all.map((r) => r.left)), y = Math.min(...all.map((r) => r.top)); return new DOMRect(x, y, Math.max(...all.map((r) => r.right)) - x, Math.max(...all.map((r) => r.bottom)) - y); } createContextualFragment(t) { const f = new DocumentFragment(); f.$put(read_html(String(t), null)); return f; } toString() { return this.startContainer === this.endContainer && this.startContainer.nodeType === 3 ? this.startContainer.data.slice(this.startOffset, this.endOffset) : missing("Range", "over more than one text"); } }
  const document = window.document = new Document(); Object.assign(window, { Document, HTMLDocument: Document, Range, DOMParser: class { parseFromString(t, kind) { if (!/svg|html|xml/.test(kind)) missing("DOMParser", kind); const f = new DocumentFragment(); f.$put(read_html(String(t), null)); Object.defineProperty(f, "documentElement", { get: () => f.firstElementChild }); f.body = f; return f; } }, XMLSerializer: class { serializeToString(n) { return written(n); } } });
  window.navigator = { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36", language: "en-US", languages: ["en-US"], hardwareConcurrency: 8, deviceMemory: 8, onLine: true, maxTouchPoints: 0, platform: "MacIntel" };
  Object.assign(window, { devicePixelRatio: 1, scrollX: 0, scrollY: 0, pageXOffset: 0, pageYOffset: 0, scrollTo() {}, scroll() {}, isSecureContext: true, top: window, parent: window, focus() {}, blur() {}, alert() {}, name: "", closed: false, screen: { orientation: { type: "landscape-primary", angle: 0 }, colorDepth: 24, pixelDepth: 24 } });
  // The window's size, once the stage is known.
  window.__size = (w, h) => { Object.assign(window, { innerWidth: w, innerHeight: h, outerWidth: w, outerHeight: h }); Object.assign(window.screen, { width: w, height: h, availWidth: w, availHeight: h }); window.visualViewport = { width: w, height: h, scale: 1, offsetLeft: 0, offsetTop: 0, addEventListener() {} }; };

  // ---- Time that passes: only between what the page does ----
  let clocks = [], clock = 0, now = 0;
  const later = (fn, ms, every = null, more = []) => { clocks.push({ id: ++clock, at: now + Math.max(0, +ms || 0), fn, every, more }); return clock; }, never = (id) => { clocks = clocks.filter((c) => c.id !== id); };
  Object.assign(window, { setTimeout: (fn, ms, ...more) => later(fn, ms, null, more), setInterval: (fn, ms, ...more) => later(fn, ms, Math.max(1, +ms || 0), more), clearTimeout: never, clearInterval: never, requestIdleCallback: (fn) => later(() => fn({ didTimeout: false, timeRemaining: () => 50 }), 0), cancelIdleCallback: never, queueMicrotask: (fn) => { Promise.resolve().then(fn); } });
  // Runs the next timer, if any is due before `until` milliseconds from now; the native side calls this while it waits for the page. False: none.
  window.__tick = (until = Infinity) => { let next = null; for (const c of clocks) if (!next || c.at < next.at) next = c; if (!next || next.at > until) return false; now = Math.max(now, next.at); if (next.every) next.at = now + next.every; else never(next.id); typeof next.fn === "function" ? next.fn(...next.more) : (0, eval)(String(next.fn)); return true; };

  // ---- Files beside the page, and what holds bytes ----
  const place = inside.place_of_file = (url) => { url = String(url); if (blobs.has(url)) return blobs.get(url); if (/^data:/i.test(url)) { const [, kind, sixty, data] = /^data:([^,]*?)(;base64)?,([^]*)$/i.exec(url); return new Blob([sixty ? bytes64(data) : new TextEncoder().encode(decodeURIComponent(data))], { type: kind }); } const path = decodeURIComponent(url.replace(/^https?:\/\/stage\.localhost/, "").replace(/[?#].*$/, "").replace(/^\/|^\.\//, "")); if (/^[a-z][a-z0-9+.-]*:/i.test(path)) throw new TypeError(`Failed to fetch: ${url}, outside this stage`); return path; };
  const kinds = { json: "application/json", js: "text/javascript", mjs: "text/javascript", css: "text/css", html: "text/html", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", txt: "text/plain", csv: "text/csv", mp3: "audio/mpeg", wav: "audio/wav", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf" };
  // The bytes of a file, or null.
  const file = inside.file = (url) => { const at = place(url); if (at instanceof Blob) return at.$bytes; const b = native.file(at); return b ? new Uint8Array(b) : null; };
  class Blob {
    constructor(parts = [], { type = "" } = {}) { const all = [...parts].map((p) => p instanceof Blob ? p.$bytes : p instanceof ArrayBuffer ? new Uint8Array(p) : ArrayBuffer.isView(p) ? new Uint8Array(p.buffer, p.byteOffset, p.byteLength) : new TextEncoder().encode(String(p))); this.$bytes = new Uint8Array(all.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of all) { this.$bytes.set(p, i); i += p.length; } this.type = type.toLowerCase(); }
    get size() { return this.$bytes.length; } async arrayBuffer() { return this.$bytes.slice().buffer; } async bytes() { return this.$bytes.slice(); } async text() { return new TextDecoder().decode(this.$bytes); } slice(a, b, type = "") { return new Blob([this.$bytes.slice(a, b)], { type }); }
  }
  class File extends Blob { constructor(parts, name, how) { super(parts, how); this.name = name; } }
  const blobs = new Map(); let blob = 0;
  class URL {
    constructor(text, base) { text = String(text); const whole = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : (() => { const b = new URL(base ?? (() => { throw new TypeError(`Invalid URL: ${text}`); })()); if (text.startsWith("//")) return b.protocol + text; const dir = text.startsWith("/") ? "" : text.startsWith("?") || text.startsWith("#") ? b.pathname : b.pathname.replace(/[^/]*$/, ""), out = []; for (const p of (dir + text).replace(/[?#].*$/, "").split("/")) if (p === "..") out.length > 1 && out.pop(); else if (p !== ".") out.push(p); return b.origin + out.join("/") + (/[?#].*$/.exec(text)?.[0] ?? ""); })(); const m = /^([a-z][a-z0-9+.-]*:)(?:\/\/([^/?#]*))?([^?#]*)(\?[^#]*)?(#.*)?$/i.exec(whole); this.protocol = m[1]; this.host = m[2] ?? ""; [this.hostname, this.port = ""] = this.host.split(":"); this.pathname = m[3] || (m[2] ? "/" : ""); this.search = m[4] ?? ""; this.hash = m[5] ?? ""; this.origin = `${m[1]}//${this.host}`; this.searchParams = new URLSearchParams(this.search); }
    get href() { return `${this.protocol}${this.host ? `//${this.host}` : ""}${this.pathname}${this.search}${this.hash}`; } toString() { return this.href; }
    static createObjectURL(b) { const name = `blob:http://stage.localhost/${++blob}`; blobs.set(name, b); return name; } static revokeObjectURL(name) { blobs.delete(name); }
  }
  class URLSearchParams { constructor(t = "") { this.$all = typeof t === "string" ? t.replace(/^\?/, "").split("&").filter(Boolean).map((p) => { const [k, v = ""] = p.split("="); return [k, v].map((x) => decodeURIComponent(x.replace(/\+/g, " "))); }) : Object.entries(t); } get(k) { return this.$all.find((p) => p[0] === k)?.[1] ?? null; } has(k) { return this.$all.some((p) => p[0] === k); } getAll(k) { return this.$all.filter((p) => p[0] === k).map((p) => p[1]); } [Symbol.iterator]() { return this.$all[Symbol.iterator](); } toString() { return this.$all.map((p) => p.map(encodeURIComponent).join("=")).join("&"); } }
  class FileReader extends EventTarget { $read(b, how) { Promise.resolve().then(() => { this.result = how(b); const e = new Event("load"); this.dispatchEvent(e); this.dispatchEvent(new Event("loadend")); }); } readAsArrayBuffer(b) { this.$read(b, (b) => b.$bytes.slice().buffer); } readAsText(b) { this.$read(b, (b) => new TextDecoder().decode(b.$bytes)); } readAsDataURL(b) { this.$read(b, (b) => `data:${b.type || "application/octet-stream"};base64,${text64(b.$bytes)}`); } }
  class Headers { constructor(h = {}) { this.$all = new Map(Object.entries(h).map(([k, v]) => [k.toLowerCase(), String(v)])); } get(k) { return this.$all.get(k.toLowerCase()) ?? null; } has(k) { return this.$all.has(k.toLowerCase()); } }
  // What gzip and zlib packed (RFC 1951 and 1952): `kind` is one of DecompressionStream's.
  const LENGTHS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], AWAY = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const unpacked = (b, kind) => {
    const bad = () => { throw new TypeError("The compressed data was not valid."); };
    let at = 0, held = 0, n = 0, out = new Uint8Array(Math.max(65536, b.length * 4)), o = 0;
    if (kind === "gzip") {
      if (b[0] !== 31 || b[1] !== 139 || b[2] !== 8) bad();
      const f = b[3], name = () => { while (b[at++]) if (at > b.length) bad(); }; at = 10;
      if (f & 4) at += 2 + b[at] + b[at + 1] * 256; if (f & 8) name(); if (f & 16) name(); if (f & 2) at += 2;
    } else if (kind === "deflate") { if ((b[0] & 15) !== 8 || (b[0] * 256 + b[1]) % 31) bad(); at = 2; }
    const need = (k) => { while (n < k) { if (at > b.length + 4) bad(); held |= (b[at++] ?? 0) << n; n += 8; } }, bits = (k) => { if (!k) return 0; need(k); const v = held & (1 << k) - 1; held >>>= k; n -= k; return v; };
    // A table of 2^15 at most: the next bits give the sign and how many of them it took.
    const table = (sizes) => {
      const most = Math.max(...sizes, 1), t = new Uint32Array(1 << most), many = new Uint16Array(17), next = new Uint16Array(17);
      for (const s of sizes) many[s]++; many[0] = 0; for (let i = 1; i < 17; i++) next[i] = next[i - 1] + many[i - 1] << 1;
      sizes.forEach((s, v) => { if (!s) return; let c = next[s]++, r = 0; for (let i = 0; i < s; i++) { r = r << 1 | c & 1; c >>= 1; } for (; r < t.length; r += 1 << s) t[r] = v << 4 | s; });
      return { t, most, mask: t.length - 1 };
    };
    const sign = (h) => { while (n < h.most) { held |= (b[at++] ?? 0) << n; n += 8; } if (at > b.length + 8) bad(); const v = h.t[held & h.mask]; if (!v) bad(); held >>>= v & 15; n -= v & 15; return v >> 4; };
    const room = (k) => { if (o + k > out.length) { const more = new Uint8Array(Math.max(out.length * 2, o + k)); more.set(out); out = more; } };
    for (let last = 0; !last;) {
      last = bits(1); const how = bits(2);
      if (how === 0) { at -= n >> 3; held = n = 0; const k = b[at] + b[at + 1] * 256; at += 4; if (at + k > b.length) bad(); room(k); out.set(b.subarray(at, at + k), o); o += k; at += k; continue; }
      if (how === 3) bad();
      let signs, aways;
      if (how === 1) { signs = table([...Array(144).fill(8), ...Array(112).fill(9), ...Array(24).fill(7), ...Array(8).fill(8)]); aways = table(Array(30).fill(5)); }
      else {
        const a = bits(5) + 257, d = bits(5) + 1, k = bits(4) + 4, small = Array(19).fill(0); for (let i = 0; i < k; i++) small[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
        const t = table(small), all = []; while (all.length < a + d) { const v = sign(t); if (v < 16) all.push(v); else { const [what, times] = v === 16 ? [all.at(-1), bits(2) + 3] : [0, v === 17 ? bits(3) + 3 : bits(7) + 11]; for (let i = 0; i < times; i++) all.push(what); } }
        signs = table(all.slice(0, a)); aways = table(all.slice(a, a + d));
      }
      for (;;) {
        const v = sign(signs); if (v === 256) break; room(258);
        if (v < 256) { out[o++] = v; continue; }
        const l = v - 257, long = LENGTHS[l] + (l < 8 || l === 28 ? 0 : bits((l >> 2) - 1)), d = sign(aways), away = AWAY[d] + (d < 4 ? 0 : bits((d >> 1) - 1)); if (away > o) bad();
        for (let i = 0; i < long; i++, o++) out[o] = out[o - away];
      }
    }
    return out.slice(0, o);
  };
  window.DecompressionStream = class DecompressionStream { constructor(kind) { if (!["gzip", "deflate", "deflate-raw"].includes(kind)) throw new TypeError(`Failed to construct 'DecompressionStream': Unsupported compression format: '${kind}'`); this.$turn = (b) => unpacked(b, kind); } };
  // A stream here is all of its bytes at once.
  // $bytes: all of it, where it is known from the start. What a page fills itself comes piece by piece.
  class ReadableStream {
    #queue = []; #waiting = []; #end = null; #from = null; #begun; #hand; locked = false;
    constructor(from = {}) {
      if (from instanceof Uint8Array) { this.$bytes = from; this.#queue.push(from); this.#end = {}; return; } this.#from = from; const over = (end) => { this.#end ??= end; for (const w of this.#waiting.splice(0)) this.#next().then(...w); };
      this.#hand = { desiredSize: 1, enqueue: (v) => { const w = this.#waiting.shift(); if (w) w[0]({ done: false, value: v }); else this.#queue.push(v); }, close: () => over({}), error: (why) => over({ why }) }; this.#begun = Promise.resolve(from.start?.(this.#hand)); this.#begun.catch(this.#hand.error);
    }
    async #next() { if (this.#queue.length) return { done: false, value: this.#queue.shift() }; if (this.#end) { if ("why" in this.#end) throw this.#end.why; return { done: true, value: undefined }; } const p = new Promise((...w) => this.#waiting.push(w)); if (this.#from.pull) this.#begun.then(() => this.#from.pull(this.#hand)).catch(this.#hand.error); return p; }
    async $all() { if (this.$bytes) return this.$bytes; const all = []; for (;;) { const { done, value } = await this.#next(); if (done) return new Blob(all).$bytes; all.push(value); } }
    pipeThrough(way) { if (!way?.$turn) missing("pipeThrough", "with a stream of the page's own"); if (this.$bytes) return new ReadableStream(way.$turn(this.$bytes)); return new ReadableStream({ start: async (c) => { c.enqueue(way.$turn(await this.$all())); c.close(); } }); }
    getReader() { this.locked = true; return { read: () => this.#next(), releaseLock: () => { this.locked = false; }, cancel: async () => { this.#queue = []; this.#end = {}; }, closed: Promise.resolve() }; }
    async *[Symbol.asyncIterator]() { for (;;) { const { done, value } = await this.#next(); if (done) return; yield value; } }
  }
  window.ReadableStream ??= ReadableStream; Blob.prototype.stream = function () { return new ReadableStream(this.$bytes); };
  class Response { get body() { return this.$stream ?? this.$blob.stream(); } async #whole() { return this.$stream ? this.$blob = new Blob([await this.$stream.$all()]) : this.$blob; } constructor(body, { status = 200, statusText = "", headers = {}, url = "" } = {}) { this.$blob = body instanceof Blob ? body : body instanceof ReadableStream ? new Blob(body.$bytes ? [body.$bytes] : []) : new Blob(body === null || body === undefined ? [] : [body]); this.status = status; this.statusText = statusText; this.ok = status >= 200 && status < 300; this.headers = new Headers(headers); this.url = url; if (body instanceof ReadableStream && !body.$bytes) this.$stream = body; } async arrayBuffer() { return (await this.#whole()).arrayBuffer(); } async bytes() { return (await this.#whole()).bytes(); } async text() { return (await this.#whole()).text(); } async json() { return JSON.parse(await this.text()); } async blob() { return this.#whole(); } clone() { return this; } }
  class Request extends Response { constructor(what, { method, headers, body, signal = null } = {}) { super(body ?? what.$blob, { headers: headers ?? what.headers, url: String(what?.url ?? what) }); this.method = (method ?? what.method ?? "GET").toUpperCase(); this.signal = signal; } }
  const once = "/__once/", typed = (kind, b) => new Response(b ?? null, { headers: { "content-type": `stage/${kind}` } });
  window.fetch = async (what, how) => {
    if (what instanceof Request) how = { method: what.method, body: what.$blob, ...how };
    const url = String(what?.url ?? what);
    if (url.startsWith(once)) {
      if (how?.method === "POST") { native.give(url, new Response(how.body).$blob.$bytes); return new Response(); }
      const m = native.once(url); return m === null ? new Response("", { status: 404, statusText: "Not Found", url }) : typeof m === "number" ? typed(m === -2 ? "make" : "wait") : typed("made", new Blob([m]));
    }
    const at = place(url); if (at instanceof Blob) return new Response(at, { headers: { "content-type": at.type }, url }); const b = at === "__sound" ? inside.voice() : file(at), type = kinds[at.split(".").at(-1).toLowerCase()] ?? "application/octet-stream"; return b ? new Response(new Blob([b], { type }), { headers: { "content-type": type, "content-length": b.length }, url }) : new Response("", { status: 404, statusText: "Not Found", url }); };
  window.XMLHttpRequest = class { constructor() { missing("XMLHttpRequest"); } }; window.Worker = class { constructor() { missing("Worker"); } }; window.WebSocket = class { constructor() { missing("WebSocket"); } };

  const SIXTY = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", BACK = new Uint8Array(128); for (let i = 0; i < 64; i++) BACK[SIXTY.charCodeAt(i)] = i;
  const text64 = (b) => { const out = []; for (let i = 0; i < b.length; i += 3) { const n = b[i] << 16 | (b[i + 1] ?? 0) << 8 | (b[i + 2] ?? 0); out.push(SIXTY[n >> 18], SIXTY[n >> 12 & 63], i + 1 < b.length ? SIXTY[n >> 6 & 63] : "=", i + 2 < b.length ? SIXTY[n & 63] : "="); } return out.join(""); };
  const bytes64 = (t) => { t = decodeURIComponent(t).replace(/[\s=]/g, ""); const out = new Uint8Array(t.length * 3 >> 2); for (let i = 0, o = 0; i < t.length; i += 4) { const n = BACK[t.charCodeAt(i)] << 18 | BACK[t.charCodeAt(i + 1)] << 12 | (BACK[t.charCodeAt(i + 2)] ?? 0) << 6 | (BACK[t.charCodeAt(i + 3)] ?? 0); out[o++] = n >> 16; if (o < out.length) out[o++] = n >> 8; if (o < out.length) out[o++] = n; } return out; };
  window.btoa ??= (t) => text64(Uint8Array.from(String(t), (c) => c.charCodeAt(0))); window.atob ??= (t) => { const b = bytes64(String(t)); let s = ""; for (const v of b) s += String.fromCharCode(v); return s; };
  window.TextEncoder ??= class TextEncoder { encoding = "utf-8"; encode(t = "") { return new Uint8Array(native.encode(String(t))); } };
  window.TextDecoder ??= class TextDecoder { constructor(kind = "utf-8") { this.encoding = kind.toLowerCase(); if (!/^(utf-?8|ascii|us-ascii)$/.test(this.encoding)) missing("TextDecoder", kind); } decode(b) { if (!b) return ""; const v = b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength); const t = native.decode(v); return t.charCodeAt(0) === 0xfeff ? t.slice(1) : t; } };
  // Two ports: what goes into the one comes out of the other, a task later, once somebody listens there.
  const message = (to, data, ports) => { const e = new window.MessageEvent("message", { data, ports, origin: "", lastEventId: "", source: null }); to.dispatchEvent(e); };
  class MessagePort extends EventTarget {
    #waiting = []; #open = false; #on = null; $other = null;
    get onmessage() { return this.#on; } set onmessage(fn) { this.#on = typeof fn === "function" ? fn : null; this.start(); }
    start() { this.#open = true; for (const m of this.#waiting.splice(0)) this.$come(...m); } close() { if (this.$other) this.$other.$other = null; this.$other = null; }
    $come(data, ports) { if (this.#open) later(() => message(this, data, ports), 0); else this.#waiting.push([data, ports]); }
    postMessage(data, move) { const ports = (Array.isArray(move) ? move : move?.transfer ?? []).filter((p) => p instanceof MessagePort); this.$other?.$come(ports.length ? data : structuredClone(data, { transfer: Array.isArray(move) ? move : move?.transfer }), ports); }
  }
  window.MessagePort = MessagePort; window.MessageChannel = class MessageChannel { constructor() { this.port1 = new MessagePort(); this.port2 = new MessagePort(); this.port1.$other = this.port2; this.port2.$other = this.port1; } };
  window.postMessage = (data) => { const copy = structuredClone(data); later(() => message(window, copy, []), 0); };
  window.scheduler = { postTask: (fn, { delay = 0 } = {}) => new Promise((done, failed) => later(() => { try { done(fn()); } catch (e) { failed(e); } }, delay)), yield: () => new Promise((done) => later(done, 0)) };
  window.structuredClone ??= (value) => { const seen = new Map(); const copy = (v) => { if (typeof v === "function" || typeof v === "symbol") throw wrongly("DataCloneError", `${String(v)} could not be cloned.`); if (typeof v !== "object" || v === null) return v; if (seen.has(v)) return seen.get(v); const keep = (n) => { seen.set(v, n); return n; }; if (v instanceof Date) return keep(new Date(v)); if (v instanceof RegExp) return keep(new RegExp(v)); if (v instanceof ArrayBuffer) return keep(v.slice(0)); if (ArrayBuffer.isView(v)) return keep(new v.constructor(v)); if (Array.isArray(v)) { const n = keep(new Array(v.length)); for (const k of Object.keys(v)) n[k] = copy(v[k]); return n; } if (v instanceof Map) { const n = keep(new Map()); for (const [k, w] of v) n.set(copy(k), copy(w)); return n; } if (v instanceof Set) { const n = keep(new Set()); for (const w of v) n.add(copy(w)); return n; } if (v instanceof Error) return keep(new Error(v.message)); const n = keep({}); for (const k of Object.keys(v)) n[k] = copy(v[k]); return n; }; return copy(value); };
  window.crypto ??= { getRandomValues: (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 ** 32; return a; }, randomUUID: () => "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ Math.random() * 16 >> +c / 4).toString(16)) };
  window.AbortSignal ??= class AbortSignal extends EventTarget { aborted = false; reason = undefined; onabort = null; $stop(why = wrongly("AbortError", "signal is aborted without reason")) { if (this.aborted) return; this.aborted = true; this.reason = why; const e = new Event("abort"); this.onabort?.(e); this.dispatchEvent(e); } throwIfAborted() { if (this.aborted) throw this.reason; } static abort(why) { const s = new AbortSignal(); s.$stop(why); return s; } static any(all) { const s = new AbortSignal(); for (const one of all) { if (one.aborted) { s.$stop(one.reason); break; } one.addEventListener("abort", () => s.$stop(one.reason)); } return s; } };
  window.AbortController ??= class AbortController { signal = new AbortSignal(); abort(why) { this.signal.$stop(why); } };
  Object.assign(window, { Blob, File, URL, URLSearchParams, FileReader, Headers, Request, Response });

  // ---- The page is read: script after script ----
  let left = null, late = [];   // late: scripts that wait until the page is whole
  // Modules (modules.js): each is a function that runs after those it asks for. What it gives is read where it is asked for once that one has run; if it is given another value later, the page is refused.
  let modules = new Map(), names = {}, pages = 0; const giving = new Map(), taken = [];
  const no_module = (what) => missing("<script type=module>", what);
  const module_at = (where, from) => {
    if (/^(?:[a-z]+:|\/\/)/i.test(where)) return where;
    if (!/^\.{0,2}\//.test(where)) { const exact = names[where]; if (exact) return module_at(exact, ""); const start = Object.keys(names).filter((k) => k.endsWith("/") && where.startsWith(k)).sort((a, b) => b.length - a.length)[0]; if (!start) throw new TypeError(`Failed to resolve module specifier "${where}". Relative references must start with either "/", "./", or "../".`); return module_at(names[start] + where.slice(start.length), ""); }
    const parts = where.startsWith("/") ? [] : from.split("/").slice(0, -1); for (const p of where.split("/")) if (p === "..") parts.pop(); else if (p && p !== ".") parts.push(p); return parts.join("/");
  };
  // Puts a module into `late`, after all that it asks for.
  const module = (text, name) => {
    if (modules.has(name)) { if (!modules.get(name)) no_module("modules that ask for each other"); return; } modules.set(name, false);
    const m = globalThis.__words.module(text, no_module), said = JSON.stringify, from = m.asks.map((where) => module_at(where, name));
    from.forEach((at, i) => { if (modules.has(at)) { if (!modules.get(at)) no_module("modules that ask for each other"); return; } const b = file(at); if (!b) throw new TypeError(`Failed to fetch the module ${m.asks[i]}`); module(__powers(new TextDecoder().decode(b)), at); });
    const code = `"use strict"; $gives({${m.gives.map(([n, here]) => `get ${said(n)}() { return ${here}; }`).join(", ")}}); ${m.brings.map(([i, there, here]) => `const ${here} = ${there === null ? `$from[${i}]` : `$from.take(${i}, ${said(there)})`};`).join(" ")} ${m.text}\n`;
    let waits = false; if (/\bawait\b/.test(m.text)) try { new Function("$gives", "$from", code); } catch { waits = true; }
    late.push([`__module(${said(name)}, ${said(from)}, ${said(m.all)}, ${waits ? "async " : ""}function ($gives, $from) { ${code}});`, name]); modules.set(name, true);
  };
  window.__module = (name, asks, all, run) => {
    const own = Object.create(null, { [Symbol.toStringTag]: { value: "Module" } }), one = { own, waits: null }; giving.set(name, one);
    const from = asks.map((a) => giving.get(a).own); from.take = (i, there) => { if (!(there in from[i])) throw new SyntaxError(`The requested module '${asks[i]}' does not provide an export named '${there}'`); const v = from[i][there]; taken.push([from[i], there, v]); return v; };
    const gives = (g) => { const its = {}; for (const i of all) for (const k of Object.keys(from[i])) if (k !== "default") its[k] = { get: () => from[i][k], enumerable: true }; Object.assign(its, Object.getOwnPropertyDescriptors(g)); for (const k of Object.keys(its).sort()) Object.defineProperty(own, k, its[k]); };
    const go = () => run.call(undefined, gives, from), before = asks.map((a) => giving.get(a).waits).filter(Boolean);
    const done = before.length ? Promise.all(before).then(go) : go(); if (done instanceof Promise) { one.waits = done; done.catch((e) => setTimeout(() => { throw e; })); }
  };
  const same_still = () => { for (const [own, name, v] of taken) if (!Object.is(own[name], v)) no_module(`an export that changes, ${name}`); };
  // Gives the next script as [its text, its name], or null when the page is whole.
  window.__open = (html) => { if (!/^\s*(<!--[^]*?-->\s*)*<!doctype\s+html\s*>/i.test(html)) missing("HTML", "a page without <!doctype html>"); document.$put([made("html")]); late = []; modules = new Map(); names = {}; left = reading(html, document.documentElement); };
  window.__next = () => {
    for (;;) {
      const { value: s, done } = left.next(); if (done) { document.currentScript = null; return late.shift() ?? null; }
      const type = s.type.toLowerCase(); if (type === "importmap") { Object.assign(names, JSON.parse(s.textContent).imports); continue; } if (type && type !== "module" && !/javascript|ecmascript/.test(type)) continue;
      document.currentScript = s; const src = s.getAttribute("src"); if (src !== null) { const b = file(src); if (!b) { console.error(`cannot load ${src}`); continue; } } const text = src === null ? s.textContent : new TextDecoder().decode(file(src)), name = src ?? "index.html";
      if (type === "module") { module(__powers(text), src === null ? `index.html#${++pages}` : module_at(src.startsWith("/") || /^[a-z]+:/i.test(src) ? src : `./${src}`, "")); continue; } if (src !== null && s.hasAttribute("defer")) { late.push([__powers(text), name]); continue; } return [__powers(text), name];
    }
  };
  window.__ready = () => { same_still(); inside.moment++; document.readyState = "interactive"; document.dispatchEvent(new Event("DOMContentLoaded", { bubbles: true })); document.readyState = "complete"; inside.fonts_settle(); window.dispatchEvent(new Event("load")); inside.fonts_settle(); if (typeof window.onload === "function" && !window.$heard) void 0; };
})();
