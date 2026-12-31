import { getStop, getStopLines } from "./api.js";
import { AMENITIES } from "./icons.js";
import { h, stateBox, stopImage } from "./ui.js";

const root = document.getElementById("stop");
const titleEl = document.getElementById("stop-name");
const LINE_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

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

function stopLinesList(stop) {
  const list = h(
    "ul",
    { class: "stop-lines__list", "aria-label": `Lines serving ${stop.name}`, "aria-live": "polite" },
    h("li", { class: "stop-lines__status" }, "Loading lines…"),
  );
  loadStopLines(stop, list);
  return list;
}

async function loadStopLines(stop, list) {
  try {
    const lines = await getStopLines(stop.id);
    if (lines.length === 0) {
      list.replaceChildren(h("li", { class: "stop-lines__status" }, "No lines"));
      return;
    }

    list.replaceChildren(
      ...lines.map((line) => {
        const color = LINE_COLOR_PATTERN.test(line.color) ? line.color : "#0070bb";
        return h(
          "li",
          {},
          h(
            "a",
            {
              class: "stop-line",
              href: `/lines/${line.id}`,
              style: `--line-color: ${color}`,
              "aria-label": `Line ${line.number}: ${line.name}`,
            },
            h("span", { class: "stop-line__swatch", "aria-hidden": "true" }),
            h("span", {}, line.number),
          ),
        );
      }),
    );
  } catch (error) {
    console.error(`Loading lines for stop ${stop.id} failed:`, error);
    list.replaceChildren(h("li", { class: "stop-lines__status" }, "Lines unavailable"));
  }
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
        h(
          "div",
          { class: "detail__panels" },
          h("section", { class: "panel" }, h("h2", {}, "Amenities"), amenityList(stop)),
          h("section", { class: "panel" }, h("h2", {}, "Lines"), stopLinesList(stop)),
        ),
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
