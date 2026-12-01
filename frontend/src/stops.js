import { getStops } from "./api.js";
import { AMENITIES, icons } from "./icons.js";
import { h, stateBox, stopImage } from "./ui.js";

const root = document.getElementById("stops");
const countEl = document.getElementById("stops-count");

function amenityChips(stop) {
  return h(
    "ul",
    { class: "chips", "aria-label": "Amenities" },
    AMENITIES.map(({ key, label, icon }) =>
      h(
        "li",
        { class: `chip${stop[key] ? " chip--yes" : ""}`, html: `${stop[key] ? icon : icons.cross}` },
        h("span", {}, stop[key] ? label : `No ${label.toLowerCase()}`),
      ),
    ),
  );
}

function stopCard(stop, index) {
  return h(
    "li",
    {},
    h(
      "a",
      { class: "stop-card", href: `/stops/${stop.id}` },
      h("div", { class: "stop-card__media" }, stopImage(stop, { eager: index < 6 })),
      h(
        "div",
        { class: "stop-card__body" },
        h(
          "div",
          { class: "stop-card__title" },
          h("h2", {}, stop.name),
          h("span", { class: "stop-card__more", "aria-hidden": "true" }, "→"),
        ),
        amenityChips(stop),
      ),
    ),
  );
}

function skeleton(count = 6) {
  return h(
    "ul",
    { class: "stop-grid", "aria-hidden": "true" },
    Array.from({ length: count }, () =>
      h(
        "li",
        {},
        h(
          "div",
          { class: "stop-card" },
          h("div", { class: "skeleton skeleton--media" }),
          h(
            "div",
            { class: "stop-card__body" },
            h("div", { class: "skeleton skeleton--line" }),
            h("div", { class: "skeleton skeleton--chips" }),
          ),
        ),
      ),
    ),
  );
}

function setCount(text) {
  if (countEl) countEl.textContent = text;
}

async function loadStops() {
  root.setAttribute("aria-busy", "true");
  root.replaceChildren(skeleton());
  try {
    const stops = await getStops();
    if (stops.length === 0) {
      setCount("No stops yet");
      root.replaceChildren(
        stateBox({
          title: "No stops yet",
          text: "The system doesn't hold any stops at the moment. Once stops are added, they will appear here.",
        }),
      );
      return;
    }
    setCount(`${stops.length} ${stops.length === 1 ? "stop" : "stops"} in the network`);
    root.replaceChildren(h("ul", { class: "stop-grid" }, stops.map(stopCard)));
  } catch (error) {
    console.error("Loading stops failed:", error);
    setCount("");
    const retry = h("button", { class: "btn btn--primary", type: "button" }, "Try again");
    retry.addEventListener("click", loadStops);
    root.replaceChildren(
      stateBox({
        title: "Couldn't load stops",
        text: "Something went wrong while loading the stops. Check your connection and try again.",
        action: retry,
      }),
    );
  } finally {
    root.removeAttribute("aria-busy");
  }
}

loadStops();
