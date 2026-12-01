import { getStop } from "./api.js";
import { AMENITIES } from "./icons.js";
import { h, stateBox, stopImage } from "./ui.js";

const root = document.getElementById("stop");
const titleEl = document.getElementById("stop-name");

// Served for /stops/:id (see serve.json rewrites) — take the id from the URL.
const id = window.location.pathname.replace(/\/+$/, "").split("/").pop();

function amenityList(stop) {
  return h(
    "ul",
    { class: "amenities" },
    AMENITIES.map(({ key, label, icon }) =>
      h(
        "li",
        { class: `amenity${stop[key] ? " amenity--yes" : ""}` },
        h("span", { class: "amenity__icon", html: icon }),
        h("span", { class: "amenity__label" }, label),
        h("span", { class: "amenity__value" }, stop[key] ? "Yes" : "No"),
      ),
    ),
  );
}

function notFound() {
  titleEl.textContent = "Stop not found";
  document.title = "Stop not found · Think different Academy";
  root.replaceChildren(
    stateBox({
      title: "This stop doesn't exist",
      text: "It may have been removed, or the link is wrong. Pick a stop from the list instead.",
      action: h("a", { class: "btn btn--primary", href: "/stops/" }, "Browse all stops"),
    }),
  );
}

async function loadStop() {
  if (!/^\d+$/.test(id)) return notFound();
  root.setAttribute("aria-busy", "true");
  try {
    const stop = await getStop(id);
    titleEl.textContent = stop.name;
    document.title = `${stop.name} · Think different Academy`;
    root.replaceChildren(
      h(
        "div",
        { class: "detail" },
        h("div", { class: "detail__media" }, stopImage(stop, { eager: true })),
        h("section", { class: "panel" }, h("h2", {}, "Amenities"), amenityList(stop)),
      ),
    );
  } catch (error) {
    if (error.status === 404) return notFound();
    console.error("Loading stop failed:", error);
    titleEl.textContent = "Stop";
    const retry = h("button", { class: "btn btn--primary", type: "button" }, "Try again");
    retry.addEventListener("click", loadStop);
    root.replaceChildren(
      stateBox({
        title: "Couldn't load this stop",
        text: "Something went wrong while loading the stop. Check your connection and try again.",
        action: retry,
      }),
    );
  } finally {
    root.removeAttribute("aria-busy");
  }
}

loadStop();
