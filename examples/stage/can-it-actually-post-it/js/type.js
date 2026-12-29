// What the captions are made of: a piece of type, an ease, and the blurs.
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const out = (x, p = 3) => 1 - (1 - clamp(x)) ** p;

function put(cls, html, css = "") {
  const el = Object.assign(document.createElement("div"), { className: cls, innerHTML: html });
  el.style.cssText = css;
  return document.querySelector("#type").appendChild(el);
}
// Sets a piece of type so wide, with its line at `base`. `rise` is how far the line lies below the top of the box, in ems.
function set(el, left, width, base, rise) {
  el.style.fontSize = "100px";
  const size = (100 * width) / el.offsetWidth;
  Object.assign(el.style, { fontSize: `${size}px`, left: `${left}px`, top: `${base - size * rise}px` });
}
// A blur along one direction, as a fast thing has on film. x and y in pixels.
function smear(el, x, y = 0) {
  if (!el.smear) {
    const id = `smear${document.querySelectorAll("filter").length}`;
    document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0"><filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur/></filter></svg>`);
    el.smear = { id, blur: document.querySelector(`#${id} feGaussianBlur`) };
  }
  el.smear.blur.setAttribute("stdDeviation", `${x} ${y}`);
  el.style.filter = x > .4 || y > .4 ? `url(#${el.smear.id})` : "";
}
