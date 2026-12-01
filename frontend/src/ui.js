// Small DOM helpers shared by the stops pages.
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key === "class") el.className = value;
    else if (key === "html") el.innerHTML = value; // only used with our own icon SVGs
    else el.setAttribute(key, value === true ? "" : value);
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

// Stop photo, or the brand crest on blue when there is none / it fails to load.
export function stopImage(stop, { eager = false } = {}) {
  const placeholder = () =>
    h("div", { class: "image-placeholder" }, h("img", { src: "/assets/logo/crest-white.svg", alt: "" }));

  if (!stop.image_url) return placeholder();
  const img = h("img", {
    src: stop.image_url,
    alt: `Stop ${stop.name}`,
    loading: eager ? "eager" : "lazy",
    decoding: "async",
  });
  img.addEventListener("error", () => img.replaceWith(placeholder()), { once: true });
  return img;
}

export function stateBox({ title, text, action }) {
  return h(
    "div",
    { class: "state", role: "status" },
    h("img", { src: "/assets/logo/crest.svg", alt: "" }),
    h("h2", {}, title),
    h("p", {}, text),
    action,
  );
}
