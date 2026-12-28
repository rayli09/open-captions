// Finds what a page from the web is made of, for `grab`. It reads; the only thing it ever
// presses is a button that declines cookies.
(() => {
  if (window.__grab) return;
  const shown = (el) => el.checkVisibility({ visibilityProperty: true });
  const css = (el) => getComputedStyle(el);
  const clean = (text) => (text ?? "").replace(/\s+/g, " ").trim();
  const all = (what, from = document) => [...from.querySelectorAll(what)];
  // Also in the shadow roots, where many banners live.
  const deep = (what, from = document) => all("*", from).flatMap((el) => [
    ...(el.matches(what) ? [el] : []), ...(el.shadowRoot ? deep(what, el.shadowRoot) : [])]);

  // Most pages scroll as a whole, some only a part that fills them.
  let mover = null;
  function scroller() {
    if (mover?.isConnected) return mover;
    const root = document.scrollingElement ?? document.documentElement;
    const fits = (el) => el.scrollHeight > el.clientHeight * 1.2 && el.clientHeight > innerHeight * .6 && el.clientWidth > innerWidth * .6;
    mover = fits(root) ? root : all("body, body *").find((el) => fits(el) && /auto|scroll/.test(css(el).overflowY)) ?? root;
    return mover;
  }
  const whole = () => scroller() === document.scrollingElement || scroller() === document.documentElement;
  // A box in the whole page, whatever is in view.
  function place(box) {
    const el = scroller(), top = whole() ? 0 : el.getBoundingClientRect().top;
    return [box.left, box.top - top + el.scrollTop, box.width, box.height].map(Math.round);
  }
  const box = (el) => place(el.getBoundingClientRect());

  const extent = () => ({
    width: innerWidth, view: whole() ? innerHeight : scroller().clientHeight,
    top: whole() ? 0 : Math.round(scroller().getBoundingClientRect().top), height: scroller().scrollHeight,
  });
  function go(y) {
    const el = scroller();
    el.scrollTo({ top: y, behavior: "instant" });
    return el.scrollTop;
  }
  // The pictures in view have come, or it takes too long.
  const loaded = (most) => Promise.race([
    new Promise((done) => setTimeout(done, most)),
    Promise.all([document.fonts.ready, ...all("img").filter((img) => {
      const { top, bottom, width } = img.getBoundingClientRect();
      return width && bottom > 0 && top < innerHeight && !img.complete;
    }).map((img) => new Promise((done) => { img.addEventListener("load", done); img.addEventListener("error", done); }))]),
  ]).then(() => true);

  // Something in view is on its way to where it will stay. What runs in a loop never gets there.
  const arriving = () => document.getAnimations().some((it) => {
    const { endTime } = it.effect?.getComputedTiming() ?? {};
    if (it.playState !== "running" || !(it.timeline instanceof DocumentTimeline) || !(endTime < 1e4)) return false;
    const { top, bottom } = it.effect.target?.getBoundingClientRect() ?? {};
    return bottom > 0 && top < innerHeight;
  });

  const rest = () => dispatchEvent(new Event("oc-rest"));

  // --- What lies over the page ---

  const NO = [
    /^(reject|decline|deny|refuse|disagree|disallow|opt out)( to)?( all| of all)?( (the|optional|additional|other|unnecessary|non.?(essential|necessary|required)))?( (cookies|tracking))?( and close)?$/,
    /^(i )?(do not|don.?t) (accept|agree|consent|allow)( (all|cookies))*$/, /^no,? ?(thanks|thank you)?$/,
    /^((use|allow|accept|keep|continue with) )?(only )?(strictly )?(necessary|essential|required)( cookies)?( only)?$/, /^only (necessary|essential|required)/,
    /^continue without (accepting|agreeing|consent)/,
    /^(alle )?(cookies )?(ablehnen|verweigern)$/, /^alle(s)? ablehnen$/, /^(nur|ausschließlich) (technisch )?(notwendige|essenzielle|erforderliche)/, /^ablehnen und schließen$/,
    /^(tout |tous )?(refuser|rejeter)( tout| tous)?( les cookies)?$/, /^continuer sans accepter/,
    /^(rechazar|denegar)( todo| todas)?( las cookies)?$/, /^(solo|sólo) (las )?(necesarias|esenciales)/,
    /^(rifiuta|nega)( tutto| tutti)?( i cookie)?$/, /^(solo|usa solo) (i cookie )?(necessari|essenziali)/,
    /^(recusar|rejeitar)( tudo| todos)?( os cookies)?$/, /^(alles |alle )?(cookies )?(weigeren|afwijzen)$/,
    /^(avvisa|neka|avslå|afvis)( alla| alle)?$/, /^odrzuć( wszystkie)?$/, /^(すべて)?(拒否|拒否する)$/, /^(全部|全て)?拒绝(所有|全部)?$/, /^모두 거부$|^거부$/,
  ];
  const COOKIES = /cookie|consent|gdpr|einwilligung|datenschutz|trackers?\b|クッキー/i;
  const said = [];
  const tell = (what) => { if (!said.includes(what)) said.push(what); };
  const hide = (el) => el.style.setProperty("display", "none", "important");
  const name = (el) => clean(el.getAttribute("aria-label") || el.innerText || el.value || "");
  const over = (el) => {
    const { position } = css(el);
    return position === "fixed" || position === "sticky" || el.matches("dialog[open], [role=dialog], [role=alertdialog], [aria-modal=true]");
  };
  // The text of an element with its shadow roots.
  const words = (el) => clean([el.innerText, ...deep("*", el).filter((e) => e.shadowRoot).map((e) => all("*", e.shadowRoot).map((x) => x.innerText).find(Boolean))].join(" "));
  // The outermost thing around it that still lies over the page.
  function layer(el) {
    let out = null;
    for (let up = el; up && up !== document.body && up !== document.documentElement; up = up.parentElement ?? up.getRootNode().host) {
      if (over(up) || up.shadowRoot && up.children.length < 2) out = up;
    }
    return out;
  }
  // Declines cookies where there is a plain button for it, once each. Otherwise the banner is
  // left out of the pictures, and so is what asks for an address or waits in a corner.
  const pressed = new WeakSet();
  function clear() {
    let waits = false;
    const holds = (el) => el.contains(scroller()) || el.querySelector("main, h1") && !el.matches("dialog, [role=dialog], [aria-modal=true]") && !COOKIES.test(`${el.id} ${el.className}`);
    const lies = deep("*").filter((el) => over(el) && shown(el) && css(el).position !== "sticky" && !holds(el));
    const banners = [...lies, ...deep("[id*=cookie i], [class*=cookie i], [id*=consent i], [class*=consent i]").filter((el) => shown(el) && el.getBoundingClientRect().height > 30 && !holds(el) && deep("button, [role=button]", el).length)]
      .filter((el) => { const text = words(el); return COOKIES.test(text) && text.length < 6000 || el.matches("iframe") && COOKIES.test(`${el.src} ${el.title} ${el.id}`) || el.querySelector("iframe") && COOKIES.test(`${el.id} ${el.className}`); });
    for (const banner of banners) {
      if (!shown(banner)) continue;
      const buttons = [banner, ...(banner.shadowRoot ? [banner.shadowRoot] : [])].flatMap((from) => deep("button, [role=button], input[type=button], a:not([href]), a[href='#'], a[href^='javascript']", from));
      // A button that would send a form is not pressed.
      const no = buttons.find((el) => shown(el) && !(el.form && el.type === "submit") && NO.some((how) => how.test(name(el).toLowerCase().replace(/[.!→›>]+$/, "").trim())));
      if (no && !pressed.has(no)) {
        pressed.add(no);
        no.click();
        tell(`a cookie banner: declined with its button "${name(no).slice(0, 60)}"`);
        waits = true;
      } else if (!no || pressed.has(no)) {
        const top = layer(banner) ?? banner;
        hide(top.contains(scroller()) ? banner : top);
        if (!no) tell("a cookie banner without a button to decline: hidden for the pictures, nothing was pressed");
      }
    }
    for (const el of lies) {
      if (!shown(el)) continue;
      const { width, height, top, left } = el.getBoundingClientRect(), part = width * height / (innerWidth * innerHeight);
      const modal = el.matches("dialog, [role=dialog], [role=alertdialog], [aria-modal=true]") || el.querySelector("[role=dialog], [aria-modal=true]");
      const asks = el.querySelector("input[type=email], input[type=text], form");
      if (!width || !height || part < 1e-4) continue;
      if (modal && part > .05 || asks && part > .1 && top > 5) {
        tell(`something that lay over the page: "${words(el).slice(0, 80) || clean(el.id)}"`);
        hide(el);
      } else if (part < .12 && width < innerWidth * .5 && top > innerHeight * .5 && (left > innerWidth * .5 || left + width < innerWidth * .5)) {
        tell(`something that floats in a corner: "${words(el).slice(0, 80) || clean(el.id || el.title || el.className)}"`);
        hide(el);
      }
    }
    // What stopped the page from scrolling went with it.
    if (said.length) for (const el of [document.documentElement, document.body]) {
      if (/hidden|clip/.test(css(el).overflowY) && scroller().scrollHeight > innerHeight * 1.2) el.style.setProperty("overflow-y", "auto", "important");
      if (el === document.body && css(el).position === "fixed") el.style.setProperty("position", "static", "important");
    }
    return waits;
  }

  // Bars that stay while the page moves under them belong in the first picture alone.
  let barred = [];
  function bars(on) {
    for (const [el, was] of barred) el.style.visibility = was;
    barred = [];
    if (on) return;
    for (const el of deep("*")) {
      const { position } = css(el);
      if (position !== "fixed" && position !== "sticky" || !shown(el)) continue;
      const { top, bottom, height, width } = el.getBoundingClientRect();
      const stuck = position === "fixed" || Math.abs(top - (parseFloat(css(el).top) || 0)) < 2 && scroller().scrollTop > 0;
      const edge = top < innerHeight * .15 && bottom < innerHeight * .35 || top > innerHeight * .65;
      if (!stuck || !edge || !height || width < innerWidth * .4) continue;
      barred.push([el, el.style.visibility]);
      el.style.visibility = "hidden";
    }
  }

  // --- The parts of the page, from top to bottom ---

  // The headings, without those of menus and lists of contents.
  const titles = (from) => all("h1, h2, h3, h4, [role=heading]", from).filter((h) => shown(h) && clean(h.textContent) && !h.closest("nav, [role=navigation]"));
  let starts = [];
  function sections() {
    const view = innerHeight, wide = innerWidth, led = new Set(), tops = titles(document).map((h) => box(h)[1]);
    const kids = (el) => [...el.children].filter((kid) => {
      if (!shown(kid) || css(kid).position === "fixed") return false;
      const { width, height } = kid.getBoundingClientRect();
      return width > wide * .5 && height > 1;
    });
    // Where boxes do not follow each other, a long part goes by its main headings, each with as
    // much around it as is its own.
    function headed(el) {
      if (el.scrollHeight < view * 4) return [el];
      const heads = titles(el).filter((h) => level(h) < 3), marks = [...heads, ...all("footer", el)];
      const own = marks.map((mark) => {
        let up = mark;
        while (up.parentElement !== el && !marks.some((other) => other !== mark && up.parentElement.contains(other))) up = up.parentElement;
        return up;
      });
      const down = own.filter((part) => !/sticky|fixed/.test(css(part).position)).sort((a, b) => box(a)[1] - box(b)[1]);
      down.forEach((part) => led.add(part));
      return [el, ...down];
    }
    // Boxes that follow each other downwards and fill most of what is around them.
    function parts(el) {
      const tall = el.scrollHeight, found = kids(el).map((kid) => [kid, box(kid)]).sort((a, b) => a[1][1] - b[1][1]);
      if (found.length === 1 && found[0][1][3] > tall * .8) return parts(found[0][0]);
      const whole = el.matches("section, article, header, footer, [role=region]") && !el.querySelector("section, article");
      if (found.length < 2 || tall < view * (whole ? 4 : 1.4)) return headed(el);
      let end = -Infinity, sum = 0;
      for (const [, [, y, , h]] of found) {
        if (y < end - 40) return headed(el);
        end = y + h;
        sum += h;
      }
      return sum > tall * .6 ? found.flatMap(([kid]) => parts(kid)) : headed(el);
    }
    const top = whole() ? document.body : scroller();
    const found = parts(top).filter((el) => el.getBoundingClientRect().height > 1);
    // Small ones go with what follows them.
    starts = [];
    let y = 0;
    for (const el of found) {
      const [, at, , height] = box(el);
      if (starts.length && at + height - y < 160) continue;
      if (starts.length && at - y < 160) continue;
      // What stands above a heading belongs to it, a bar at the top of the page too.
      if ((starts.length === 1 || led.has(el)) && at - y < view && !tops.some((top) => top >= y && top < at)) continue;
      starts.push(el);
      y = starts.length === 1 ? 0 : at;
    }
    starts = starts.slice(0, 60);
    return starts.length;
  }
  function section(n) {
    const at = (n) => n === 0 ? 0 : n < starts.length ? box(starts[n])[1] : scroller().scrollHeight;
    const y = at(n), height = Math.max(0, at(n + 1) - y), el = starts[n];
    const heads = titles(document).map((h) => [h, box(h)[1]]);
    const head = heads.filter(([, top]) => top >= y - 2 && top < y + height).sort((a, b) => level(a[0]) - level(b[0]) || a[1] - b[1])[0];
    return { y, height, heading: head ? text(head[0]).slice(0, 200) : null, id: el.id || null, tag: /^(div|main|span)$/.test(el.localName) ? "part" : el.localName };
  }

  // --- Words ---

  const level = (h) => Number(h.getAttribute("aria-level") || h.localName.slice(1)) || 9;
  const BLOCKS = "h1, h2, h3, h4, h5, h6, [role=heading], button, [role=button], summary, label, option, blockquote p, figcaption, li, dt, dd, th, td, p";
  // Headings cut into letters or lines say what they are to readers, or are read piece by piece.
  function text(el) {
    const label = el.getAttribute("aria-label");
    if (label && ![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) return clean(label);
    let out = "", last = null;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode, parent = node.parentElement;
      if (parent.closest("script, style, noscript, template") || !shown(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = range.getClientRects()[0];
      if (rect && last && !/\s$/.test(out) && (rect.left - last.right > .15 * parseFloat(css(parent).fontSize) || rect.top > last.top + last.height / 2)) out += " ";
      out += node.data;
      if (rect) last = [...range.getClientRects()].at(-1);
    }
    return clean(out);
  }
  const hex = (() => {
    const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    const known = new Map();
    return (colour) => {
      if (!known.has(colour)) {
        pen.clearRect(0, 0, 1, 1);
        pen.fillStyle = "#0000";
        pen.fillStyle = colour;
        pen.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
        known.set(colour, { hex: "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join(""), alpha: a / 255 });
      }
      return known.get(colour);
    };
  })();
  const letters = (el) => {
    const { fontFamily, fontSize, fontWeight, fontStyle, color } = css(el);
    return `${fontFamily.split(",")[0].replace(/["']/g, "")} ${fontWeight}${fontStyle === "italic" ? " italic" : ""} ${Math.round(parseFloat(fontSize) * 10) / 10}px ${hex(color).hex}`;
  };
  const button = (el) => {
    if (el.matches("button, [role=button], input[type=submit], input[type=button]")) return true;
    const { backgroundColor, borderTopWidth, paddingLeft, backgroundImage } = css(el), { height } = el.getBoundingClientRect();
    return el.matches("a") && height > 24 && height < 100 && parseFloat(paddingLeft) >= 8 && (hex(backgroundColor).alpha > .05 || backgroundImage !== "none" || parseFloat(borderTopWidth) > 0);
  };
  const barLike = (el) => Boolean(el.closest("nav, footer, [role=navigation], [role=contentinfo]") || el.closest("header, [role=banner]") && !el.closest("main, article, section"));
  // What a click would unfold: answers to questions, other tabs. Nothing is clicked for it.
  function folded() {
    const panels = [...all("details:not([open])").flatMap((el) => [...el.children].filter((kid) => kid.localName !== "summary")),
      ...all("[aria-controls]").map((el) => document.getElementById(el.getAttribute("aria-controls"))).filter(Boolean)]
      .filter((el) => !shown(el) || el.getBoundingClientRect().height < 2).filter((el) => !barLike(el) && !el.closest("dialog, [role=dialog]"));
    const said = new Set();
    for (const el of new Set(panels)) {
      const copy = el.cloneNode(true);
      all("script, style, template, noscript, svg", copy).forEach((it) => it.remove());
      all("p, li, div, h1, h2, h3, h4, h5, h6, td, br", copy).forEach((it) => it.append(" "));
      const says = clean(copy.textContent).slice(0, 1500);
      if (says) said.add(says);
    }
    return [...said].slice(0, 80);
  }
  // The word above a column of links.
  function above(link) {
    for (let up = link.parentElement, n = 0; up && n < 5; up = up.parentElement, n++) {
      const copy = up.cloneNode(true);
      all("a, svg, script, style", copy).forEach((it) => it.remove());
      const says = clean(copy.textContent);
      if (says) return says.slice(0, 60);
    }
    return "";
  }
  // Where the page leads, also from menus that are closed. Some make their menus only when they
  // are opened, so what the foot lists under the product counts as one.
  function links() {
    const found = new Map();
    for (const el of deep("a[href]")) {
      if (typeof el.href !== "string" || !/^https?:/.test(el.href)) continue;
      const to = el.href.split(/[?#]/)[0];
      const place = el.closest("footer, [role=contentinfo]") ? /^(core |our )?(products?|features?|platform|solutions|use cases)\b/i.test(above(el)) ? "menu" : "foot" : barLike(el) ? "menu" : "page";
      const says = clean(el.getAttribute("aria-label") || el.textContent).slice(0, 80);
      const had = found.get(to);
      if (!had || place === "menu" && had.place !== "menu") found.set(to, { to, says, place });
      if (found.size > 1500) break;
    }
    return [...found.values()];
  }
  function texts() {
    const found = [], owners = new Set();
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const parent = walk.currentNode.parentElement;
      if (!walk.currentNode.data.trim() || parent.closest("script, style, noscript, template, svg") || !shown(parent)) continue;
      let owner = parent.closest("h1, h2, h3, h4, h5, h6, [role=heading], button, [role=button]");
      for (let up = parent; !owner && up && up !== document.body; up = up.parentElement) if (up.matches("a") && button(up)) owner = up;
      if (!owner) {
        owner = parent;
        while (!owner.matches(BLOCKS) && /^(inline|contents|ruby)/.test(css(owner).display) && owner.parentElement !== document.body) owner = owner.parentElement;
        // A row of links is so many links, not a sentence with links in it.
        const link = parent.closest("a[href]");
        if (link && owner.contains(link) && link !== owner) {
          const rest = all("a[href]", owner).reduce((left, a) => left.replace(a.textContent, ""), owner.textContent);
          if (!/[\p{L}\p{N}]/u.test(rest)) owner = link;
        }
      }
      owners.add(owner);
    }
    const rows = all("tr");
    [...owners].forEach((el, nth) => {
      const inner = [...owners].some((other) => other !== el && el.contains(other));
      // A list item that holds a heading of its own only says what is left of it.
      const says = inner ? clean([...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(" ")) : text(el);
      if (!says) return;
      const kind = el.matches("h1, h2, h3, h4, h5, h6, [role=heading]") ? `heading ${level(el)}` : button(el) ? "button"
        : el.closest("a") ? "link" : el.closest("blockquote") ? "quote" : el.closest("li") ? "list item" : el.matches("label") ? "label" : "text";
      const place = box(el), said = found.find((other) => other.text === says && other.kind === kind);
      // Rows that run in a loop, and menus made twice, say it once.
      if (said) { said.times = (said.times ?? 1) + 1; return; }
      const deepest = [el, ...all("*", el)].findLast((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) ?? el;
      const link = el.closest("a[href]")?.href;
      const row = rows.indexOf(el.closest("tr"));
      found.push({ kind, text: says, place, looks: letters(deepest), nth, bar: barLike(el), ...(row >= 0 && { row }), ...(link && { to: link }) });
    });
    return found.sort((a, b) => a.place[1] - b.place[1] || a.place[0] - b.place[0]).slice(0, 1500);
  }

  // --- Pictures ---

  const home = (el) => {
    const href = el.closest("a[href]")?.href;
    return Boolean(href) && new URL(href).origin === location.origin && /^\/([a-z]{2}(-[a-z]{2})?\/?)?$/i.test(new URL(href).pathname);
  };
  const hints = (el) => [el, el.parentElement, el.closest("a")].filter(Boolean).map((e) => `${e.id} ${typeof e.className === "string" ? e.className : e.className?.baseVal} ${e.getAttribute("aria-label") ?? ""} ${e.getAttribute("alt") ?? ""} ${e.getAttribute("title") ?? ""}`).join(" ");
  const label = (el) => clean(el.getAttribute("alt") || el.getAttribute("aria-label") || el.querySelector?.("title")?.textContent || el.closest("[aria-label]")?.getAttribute("aria-label") || (el.closest("a, button") ? text(el.closest("a, button")) : "")).slice(0, 200);
  // The heading that a thing without a name belongs to.
  function near(el) {
    for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
      const heads = all("h1, h2, h3, h4, h5, h6, [role=heading]", up).filter(shown);
      if (heads.length) return heads.length < 4 ? text(heads[0]).slice(0, 80) : null;
    }
    return null;
  }
  function why(el) {
    if (!el.closest("header, nav, footer, [role=banner]") && box(el)[1] > 200) return null;
    const where = el.closest("footer") ? "footer" : "header";
    if (home(el)) return `in the ${where}, links to the start page`;
    if (/\blogo|logo\b/i.test(hints(el))) return `in the ${where}, called a logo by the page`;
    const site = [document.querySelector("meta[property='og:site_name']")?.content, location.hostname.split(".").at(-2)];
    return site.some((name) => name && clean(name).toLowerCase() === label(el).toLowerCase()) ? `in the ${where}, has the site's name` : null;
  }
  function pictures() {
    const found = [];
    const add = (el, kind, url) => {
      if (!url || url.startsWith("about:")) return;
      const place = box(el);
      if (place[2] < 2 || place[3] < 2) return;
      const same = found.find((other) => other.from === url);
      if (same) { same.times = (same.times ?? 1) + 1; return; }
      found.push({ kind, from: url, says: label(el), logo: why(el), near: label(el) ? null : near(el), place });
    };
    for (const el of deep("*")) {
      if (!shown(el)) continue;
      if (el.localName === "img" && el.naturalWidth) add(el, "picture", el.currentSrc || el.src);
      if (el.localName === "video" && el.poster) add(el, "first picture of a video", el.poster);
      if (el.localName === "image") add(el, "picture", el.href?.baseVal && new URL(el.href.baseVal, document.baseURI).href);
      for (const pseudo of [null, "::before", "::after"]) {
        const { backgroundImage, maskImage, content } = getComputedStyle(el, pseudo);
        for (const [value, kind] of [[backgroundImage, "background"], [maskImage, "shape"], [pseudo ? content : "", "picture"]]) {
          for (const [, , url] of (value ?? "").matchAll(/url\((["']?)(.*?)\1\)/g)) if (!url.startsWith("#")) add(el, kind, new URL(url, document.baseURI).href);
        }
      }
    }
    return found;
  }

  // Drawings in the page itself, each made to stand alone: with the colours the page gives
  // it, the shapes it borrows, and nothing that runs.
  const HANDED_DOWN = ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "fill-opacity", "stroke-opacity", "fill-rule", "clip-rule", "visibility", "font-family", "font-size", "font-weight", "text-anchor"];
  const OWN = { opacity: "1", "stop-color": "rgb(0, 0, 0)", "stop-opacity": "1", display: "inline", transform: "none" };
  function alone(svg) {
    const copy = svg.cloneNode(true), { width, height } = svg.getBoundingClientRect();
    const paint = (from, to) => {
      const now = css(from), above = css(from.parentElement);
      for (const name of HANDED_DOWN) {
        const value = now.getPropertyValue(name);
        if (value !== above.getPropertyValue(name) || from.hasAttribute(name)) to.style.setProperty(name, value);
      }
      for (const [name, usual] of Object.entries(OWN)) {
        const value = now.getPropertyValue(name);
        if (value !== usual || from.hasAttribute(name)) to.style.setProperty(name, value);
      }
      if (now.transform !== "none") for (const name of ["transform-origin", "transform-box"]) to.style.setProperty(name, now.getPropertyValue(name));
    };
    const [olds, news] = [svg, copy].map((el) => [el, ...all("*", el)]);
    olds.forEach((old, n) => { if (old !== svg && !old.closest("defs, symbol") || old.localName === "stop") paint(old, news[n]); });
    const color = css(svg).color, handed = HANDED_DOWN.map((name) => [name, css(svg).getPropertyValue(name)]);
    for (const name of [...copy.getAttributeNames()]) if (!/^(viewbox|preserveaspectratio|fill|stroke.*)$/i.test(name)) copy.removeAttribute(name);
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    copy.setAttribute("width", Math.round(width * 100) / 100);
    copy.setAttribute("height", Math.round(height * 100) / 100);
    if (!copy.hasAttribute("viewBox")) copy.setAttribute("viewBox", `0 0 ${width} ${height}`);
    copy.style.color = color;
    const usual = { "stroke": "none", "stroke-width": "1px", "stroke-linecap": "butt", "stroke-linejoin": "miter", "stroke-dasharray": "none", "fill-opacity": "1", "stroke-opacity": "1", "fill-rule": "nonzero", "clip-rule": "nonzero", "visibility": "visible", "text-anchor": "start" };
    const written = svg.querySelector("text");
    for (const [name, value] of handed) if (value !== usual[name] && (written || !name.startsWith("font"))) copy.style.setProperty(name, value);
    // What it borrows from elsewhere in the page.
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs"), root = svg.getRootNode();
    for (let round = 0; round < 4; round++) {
      const text = copy.outerHTML + defs.outerHTML;
      const names = [...text.matchAll(/(?:href="#|url\((?:&quot;|["'])?#)([^"')&]+)/g)].map(([, id]) => id);
      let more = false;
      for (const id of new Set(names)) {
        const sel = `[id="${CSS.escape(id)}"]`;
        if (copy.querySelector(sel) || defs.querySelector(sel)) continue;
        const lent = root.querySelector(sel) ?? document.querySelector(sel);
        if (lent) { defs.append(lent.cloneNode(true)); more = true; }
      }
      if (!more) break;
    }
    if (defs.childNodes.length) copy.prepend(defs);
    for (const el of all("script, foreignObject, a, animate, set", copy)) el.localName === "a" ? el.replaceWith(...el.childNodes) : el.remove();
    for (const el of [copy, ...all("*", copy)]) for (const name of el.getAttributeNames()) if (/^on|^class$|^data-/i.test(name)) el.removeAttribute(name);
    return new XMLSerializer().serializeToString(copy);
  }
  function drawings() {
    const found = new Map();
    for (const svg of deep("svg")) {
      if (svg.parentElement?.closest("svg") || !shown(svg)) continue;
      const place = box(svg);
      if (place[2] < 8 || place[3] < 8) continue;
      const code = alone(svg);
      if (code.length > 2e6 || !/<(path|rect|circle|ellipse|line|poly|text|use|image)/.test(code)) continue;
      const same = found.get(code);
      if (same) same.times = (same.times ?? 1) + 1;
      else found.set(code, { code, says: label(svg), logo: why(svg), near: label(svg) ? null : near(svg), place });
    }
    return [...found.values()];
  }

  // --- Colours, films, and what the page says about itself ---

  function colours() {
    const used = new Map(), gradients = new Set();
    const add = (colour, how, much) => {
      const { hex: name, alpha } = hex(colour);
      if (alpha < .5) return;
      if (!used.has(name)) used.set(name, {});
      used.get(name)[how] = (used.get(name)[how] ?? 0) + much;
    };
    const page = innerWidth * scroller().scrollHeight;
    let letters = 0;
    for (const el of all("html, body, body *").slice(0, 12000)) {
      if (!shown(el)) continue;
      const now = css(el), [, , w, h] = box(el);
      if (w * h > 0) {
        add(now.backgroundColor, button(el) ? "buttons" : "background", button(el) ? 1 : w * h / page);
        if (/gradient/.test(now.backgroundImage) && now.backgroundImage.length < 600) gradients.add(now.backgroundImage);
      }
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).reduce((sum, n) => sum + n.data.trim().length, 0);
      if (own) { add(now.color, "letters", own); letters += own; }
      if (el instanceof SVGGeometryElement && !el.closest("defs, symbol") && now.fill.startsWith("rgb")) add(now.fill, "drawings", 1);
    }
    const names = {};
    for (const [name] of document.documentElement.computedStyleMap()) {
      if (!name.startsWith("--") || Object.keys(names).length >= 150) continue;
      const value = css(document.documentElement).getPropertyValue(name).trim();
      const colour = CSS.supports("color", value) ? value : /^[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%$/.test(value) ? `hsl(${value})` : null;
      if (colour && !/^(inherit|initial|unset|currentcolor|revert|transparent)$/i.test(colour)) names[name] = hex(colour).hex;
    }
    const weigh = (use) => (use.background ?? 0) + (use.letters ?? 0) / Math.max(1, letters) + (use.buttons ? .1 : 0) + (use.drawings ? .01 : 0);
    const round = (v) => Math.round(v * 1000) / 1000;
    return {
      used: [...used].sort((a, b) => weigh(b[1]) - weigh(a[1])).slice(0, 32).map(([colour, use]) => ({
        colour, ...(use.background && { background: round(Math.min(1, use.background)) }), ...(use.letters && { letters: round(use.letters / letters) }),
        ...(use.buttons && { buttons: use.buttons }), ...(use.drawings && { drawings: use.drawings }) })),
      gradients: [...gradients].slice(0, 24), names,
    };
  }
  const films = () => deep("video, iframe").filter(shown).map((el) => ({
    kind: el.localName === "video" ? "video" : "frame from another site", says: label(el), place: box(el),
    from: el.currentSrc || el.src || el.querySelector?.("source")?.src || "" })).filter(({ from, place }) => /^https?:/.test(from) && place[2] > 40 && place[3] > 40);
  function about() {
    const meta = (...names) => names.map((n) => document.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.content).find(Boolean) ?? null;
    const url = (v) => { try { return new URL(v, document.baseURI).href; } catch { return null; } };
    const icons = all("link[rel~=icon], link[rel=apple-touch-icon], link[rel=mask-icon]").map((l) => ({ from: l.href, what: `${l.rel} ${l.sizes?.value ?? ""}`.trim() }));
    if (!icons.length) icons.push({ from: url("/favicon.ico"), what: "icon" });
    const card = meta("og:image:secure_url", "og:image", "twitter:image");
    return { title: clean(document.title), site: meta("og:site_name", "application-name"), description: meta("description", "og:description"), language: document.documentElement.lang || null,
      theme: meta("theme-color"), icons, card: card && url(card), sign_in: Boolean(all("input[type=password]").find(shown)) };
  }
  // Asks for pictures the page only names, and gives their sizes.
  function ask(urls) {
    const sizes = urls.map(() => null);
    const all = urls.map((url, n) => new Promise((done) => {
      const img = new Image();
      img.onload = () => done(sizes[n] = [img.naturalWidth, img.naturalHeight]);
      img.onerror = done;
      img.src = url;
    }));
    return Promise.race([new Promise((done) => setTimeout(done, 8000)), Promise.all(all)]).then(() => sizes);
  }

  window.__grab = { extent, go, loaded, arriving, rest, clear, bars, sections, section, texts, pictures, drawings, colours, films, about, ask, folded, links, said: () => said };
})();
