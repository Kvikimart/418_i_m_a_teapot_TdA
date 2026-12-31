import { getLines } from "./api.js";
import { h, stateBox } from "./ui.js";

const root = document.getElementById("lines");
const countEl = document.getElementById("lines-count");
const LINE_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

function lineTile(line) {
  const color = LINE_COLOR_PATTERN.test(line.color) ? line.color : "#0070bb";
  return h(
    "li",
    {},
    h(
      "a",
      {
        class: "line-tile",
        href: `/lines/${line.id}`,
        style: `--line-color: ${color}`,
      },
      h("span", { class: "line-tile__number" }, `Line ${line.number}`),
      h(
        "span",
        { class: "line-tile__identity" },
        h("span", { class: "line-tile__name" }, line.name),
        h("span", { class: "line-tile__type" }, line.type),
      ),
      h("span", { class: "line-tile__more", "aria-hidden": "true" }, "→"),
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
      { class: "line-grid", "aria-hidden": "true" },
      Array.from({ length: 3 }, () =>
        h(
          "li",
          {},
          h(
            "div",
            { class: "line-tile line-tile--skeleton" },
            h("div", { class: "skeleton skeleton--line" }),
            h("div", { class: "skeleton skeleton--chips" }),
          ),
        ),
      ),
    ),
  );

  try {
    const lines = await getLines();
    countEl.textContent = `${lines.length} ${lines.length === 1 ? "line" : "lines"} in the network`;
    if (lines.length === 0) {
      root.replaceChildren(
        stateBox({
          title: "No lines yet",
          text: "There are no transport lines in the network at the moment.",
        }),
      );
      return;
    }

    root.replaceChildren(h("ul", { class: "line-grid" }, lines.map(lineTile)));
  } catch (error) {
    console.error("Loading lines failed:", error);
    showError();
  } finally {
    root.removeAttribute("aria-busy");
  }
}

loadLines();
