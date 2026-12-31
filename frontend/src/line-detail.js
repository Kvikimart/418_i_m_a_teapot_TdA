import { getLine } from "./api.js";
import { h, stateBox } from "./ui.js";

const root = document.getElementById("line-detail");
const titleEl = document.getElementById("line-name");
const LINE_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;
const id = window.location.pathname.replace(/\/+$/, "").split("/").pop();

function notFound() {
  titleEl.textContent = "Line not found";
  document.title = "Line not found · Think different Academy";
  root.replaceChildren(
    stateBox({
      title: "This line doesn't exist",
      text: "It may have been removed, or the link is wrong. Pick a line from the list instead.",
      action: h("a", { class: "btn btn--primary", href: "/lines/" }, "Browse all lines"),
    }),
  );
}

function routeStops(route, color) {
  if (route.stops.length === 0) {
    return h("p", { class: "line-route__empty" }, "No stops are listed for this direction yet.");
  }

  return h(
    "ol",
    { class: "line-route__stops", style: `--line-color: ${color}` },
    route.stops.map((stop, index) =>
      h(
        "li",
        {
          class: `line-route__stop${index === 0 || index === route.stops.length - 1 ? " line-route__stop--terminal" : ""}`,
        },
        h("span", { class: "line-route__station", "aria-hidden": "true" }),
        h("a", { href: `/stops/${stop.id}` }, stop.name),
      ),
    ),
  );
}

function routePanel(route, color) {
  const firstStop = route.stops[0]?.name;
  const lastStop = route.stops[route.stops.length - 1]?.name;
  const endpoints = firstStop && lastStop ? `${firstStop} → ${lastStop}` : "Route stops";
  return h(
    "section",
    { class: "line-detail__route", "aria-live": "polite" },
    h("h2", {}, `${route.direction === "outbound" ? "Outbound" : "Inbound"} route`),
    h("p", { class: "line-route__terminals" }, endpoints),
    routeStops(route, color),
  );
}

function renderLine(line) {
  const color = LINE_COLOR_PATTERN.test(line.color) ? line.color : "#0070bb";
  titleEl.textContent = line.name;
  document.title = `${line.name} · Think different Academy`;

  const routes = [...line.routes].sort(
    (left, right) => (left.direction === "outbound" ? -1 : 1) - (right.direction === "outbound" ? -1 : 1),
  );
  const routeContent = h("div", { class: "line-detail__route-content" });
  if (routes.length === 0) {
    routeContent.append(
      stateBox({
        title: "No directions yet",
        text: "Directions for this line haven't been added yet.",
      }),
    );
  } else {
    let activeRoute = routes[0];
    const activeRoutePanel = h("div", {}, routePanel(activeRoute, color));
    const directionButtons = h(
      "div",
      { class: "line-directions", role: "group", "aria-label": "Choose a direction" },
      routes.map((route) => {
        const label = route.direction === "outbound" ? "Outbound" : "Inbound";
        const button = h(
          "button",
          {
            class: `line-directions__button${route === activeRoute ? " line-directions__button--active" : ""}`,
            type: "button",
            "aria-pressed": String(route === activeRoute),
          },
          label,
        );
        button.addEventListener("click", () => {
          activeRoute = route;
          for (const directionButton of directionButtons.children) {
            const isActive = directionButton === button;
            directionButton.classList.toggle("line-directions__button--active", isActive);
            directionButton.setAttribute("aria-pressed", String(isActive));
          }
          activeRoutePanel.replaceChildren(routePanel(activeRoute, color));
        });
        return button;
      }),
    );
    routeContent.append(directionButtons, activeRoutePanel);
  }

  root.replaceChildren(
    h(
      "article",
      { class: "line-detail", style: `--line-color: ${color}` },
      h(
        "header",
        { class: "line-detail__header" },
        h("span", { class: "line-card__number" }, `Line ${line.number}`),
        h(
          "div",
          { class: "line-detail__identity" },
          h("span", { class: "line-tile__type" }, line.type),
        ),
      ),
      routeContent,
    ),
  );
}

async function loadLine() {
  if (!/^[1-9]\d*$/.test(id)) return notFound();
  root.setAttribute("aria-busy", "true");
  try {
    const line = await getLine(id);
    renderLine(line);
  } catch (error) {
    if (error.status === 404) return notFound();
    console.error("Loading line failed:", error);
    titleEl.textContent = "Line";
    const retry = h("button", { class: "btn btn--primary", type: "button" }, "Try again");
    retry.addEventListener("click", loadLine);
    root.replaceChildren(
      stateBox({
        title: "Couldn't load this line",
        text: "Something went wrong while loading the line. Check your connection and try again.",
        action: retry,
      }),
    );
  } finally {
    root.removeAttribute("aria-busy");
  }
}

loadLine();
