import { getLine, getLines } from "./api.js";
import { h, stateBox } from "./ui.js";

const root = document.getElementById("lines");
const countEl = document.getElementById("lines-count");
const LINE_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

function stationList(stops, lineColor) {
  return h(
    "ol",
    { class: "line-route__stops", style: `--line-color: ${lineColor}` },
    stops.map((stop, index) =>
      h(
        "li",
        { class: `line-route__stop${index === 0 || index === stops.length - 1 ? " line-route__stop--terminal" : ""}` },
        h("span", { class: "line-route__station", "aria-hidden": "true" }),
        h("a", { href: `/stops/${stop.id}` }, stop.name),
      ),
    ),
  );
}

function routeSection(route, lineColor) {
  const isOutbound = route.direction === "outbound";
  return h(
    "section",
    { class: "line-route", "aria-label": isOutbound ? "Outbound route" : "Inbound route" },
    h(
      "h3",
      {},
      h("span", { class: "line-route__direction" }, isOutbound ? "Outbound" : "Inbound"),
      h(
        "span",
        { class: "line-route__terminals" },
        route.stops.length
          ? `${route.stops[0].name} → ${route.stops[route.stops.length - 1].name}`
          : "Route not available",
      ),
    ),
    route.stops.length
      ? stationList(route.stops, lineColor)
      : h("p", { class: "line-route__empty" }, "No stops are listed for this direction yet."),
  );
}

function lineCard(line) {
  const color = LINE_COLOR_PATTERN.test(line.color) ? line.color : "#0070bb";
  return h(
    "li",
    { class: "line-card", style: `--line-color: ${color}` },
    h(
      "header",
      { class: "line-card__header" },
      h("span", { class: "line-card__number" }, line.number),
      h(
        "div",
        { class: "line-card__identity" },
        h("h2", {}, line.name),
        h("span", { class: "line-card__type" }, line.type),
      ),
      h(
        "span",
        { class: "line-card__color" },
        h("span", { class: "line-card__swatch", "aria-hidden": "true" }),
        line.color,
      ),
    ),
    h(
      "div",
      { class: "line-card__routes" },
      line.routes.map((route) => routeSection(route, color)),
    ),
  );
}

function showError() {
  countEl.textContent = "";
  const retry = h("button", { class: "btn btn--primary", type: "button" }, "Try again");
  retry.addEventListener("click", loadLines);
  root.replaceChildren(
    stateBox({
      title: "Couldn't load lines",
      text: "Something went wrong while loading the transport lines. Check your connection and try again.",
      action: retry,
    }),
  );
}

async function loadLines() {
  root.setAttribute("aria-busy", "true");
  countEl.textContent = "Loading lines…";
  root.replaceChildren(
    h(
      "ul",
      { class: "lines-list", "aria-hidden": "true" },
      Array.from({ length: 3 }, () =>
        h(
          "li",
          { class: "line-card line-card--skeleton" },
          h("div", { class: "skeleton skeleton--line" }),
          h("div", { class: "skeleton skeleton--route" }),
        ),
      ),
    ),
  );

  try {
    const lines = await getLines();
    const details = await Promise.all(lines.map((line) => getLine(line.id)));
    countEl.textContent = `${details.length} ${details.length === 1 ? "line" : "lines"} in the network`;
    if (details.length === 0) {
      root.replaceChildren(
        stateBox({
          title: "No lines yet",
          text: "There are no transport lines in the network at the moment.",
        }),
      );
      return;
    }

    root.replaceChildren(
      h("ul", { class: "lines-list" }, details.map((line) => lineCard(line))),
    );
  } catch (error) {
    console.error("Loading lines failed:", error);
    showError();
  } finally {
    root.removeAttribute("aria-busy");
  }
}

loadLines();
