import { searchStops } from "./api.js";
import { AMENITIES, icons } from "./icons.js";
import { h, stateBox, stopImage } from "./ui.js";

const root = document.getElementById("stops");
const countEl = document.getElementById("stops-count");
const searchForm = document.getElementById("stop-search");
const nameInput = document.getElementById("stop-name-search");
const propertyInputs = [...searchForm.querySelectorAll('input[name="property"]')];
const clearButton = document.getElementById("clear-stop-search");
const PAGE_SIZE = 24;
const SEARCH_DELAY = 250;

let debounceTimer;
let requestController;
let requestId = 0;
let visibleCount = 0;
let totalCount = 0;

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

function selectedProperties() {
  return propertyInputs.filter((input) => input.checked).map((input) => input.value);
}

function hasSearchCriteria() {
  return Boolean(nameInput.value.trim() || selectedProperties().length);
}

function updateCount() {
  if (visibleCount < totalCount) {
    setCount(
      `Showing ${visibleCount} of ${totalCount}${hasSearchCriteria() ? " matching" : ""} stops`,
    );
  } else if (hasSearchCriteria()) {
    setCount(`${totalCount} matching ${totalCount === 1 ? "stop" : "stops"}`);
  } else {
    setCount(`${totalCount} ${totalCount === 1 ? "stop" : "stops"} in the network`);
  }
}

function scheduleSearch() {
  clearTimeout(debounceTimer);
  requestId += 1;
  if (requestController) requestController.abort();
  debounceTimer = setTimeout(() => loadStops(), SEARCH_DELAY);
}

function showEmptyResults() {
  const hasCriteria = hasSearchCriteria();
  setCount(hasCriteria ? "No matching stops" : "No stops yet");
  root.replaceChildren(
    stateBox({
      title: hasCriteria ? "No stops match your search" : "No stops yet",
      text: hasCriteria
        ? "Try a different name or clear one or more property filters."
        : "The system doesn't hold any stops at the moment. Once stops are added, they will appear here.",
    }),
  );
}

function addLoadMoreButton() {
  const button = h(
    "button",
    { class: "btn btn--ghost stop-search__more", type: "button" },
    "Load more stops",
  );
  button.addEventListener("click", () => {
    button.disabled = true;
    loadStops({ append: true });
  });
  root.append(button);
}

async function loadStops({ append = false } = {}) {
  clearTimeout(debounceTimer);
  if (requestController) requestController.abort();

  const controller = new AbortController();
  requestController = controller;
  const currentRequestId = ++requestId;

  if (!append) {
    visibleCount = 0;
    totalCount = 0;
    root.replaceChildren(skeleton());
  }
  root.setAttribute("aria-busy", "true");
  try {
    const result = await searchStops(
      {
        name: nameInput.value.trim(),
        properties: selectedProperties(),
        limit: PAGE_SIZE,
        offset: append ? visibleCount : 0,
      },
      { signal: controller.signal },
    );
    if (currentRequestId !== requestId) return;

    totalCount = result.total;
    if (totalCount === 0) {
      showEmptyResults();
      return;
    }

    let list = append ? root.querySelector(".stop-grid") : null;
    if (!list) {
      list = h("ul", { class: "stop-grid" });
      root.replaceChildren(list);
      visibleCount = 0;
    } else {
      const oldLoadMore = root.querySelector(".stop-search__more");
      if (oldLoadMore) oldLoadMore.remove();
      const oldError = root.querySelector(".state");
      if (oldError) oldError.remove();
    }

    list.append(...result.items.map((stop, index) => stopCard(stop, visibleCount + index)));
    visibleCount += result.items.length;
    updateCount();
    if (visibleCount < totalCount) addLoadMoreButton();
  } catch (error) {
    if (controller.signal.aborted || currentRequestId !== requestId) return;
    console.error("Loading stops failed:", error);
    const retry = h("button", { class: "btn btn--primary", type: "button" }, "Try again");
    retry.addEventListener("click", () => loadStops({ append }));
    const errorState = stateBox({
      title: append ? "Couldn't load more stops" : "Couldn't load stops",
      text: "Something went wrong while loading the stops. Check your connection and try again.",
      action: retry,
    });
    if (append) {
      const oldLoadMore = root.querySelector(".stop-search__more");
      if (oldLoadMore) oldLoadMore.remove();
      root.append(errorState);
    } else {
      setCount("");
      root.replaceChildren(errorState);
    }
  } finally {
    if (currentRequestId === requestId) {
      root.removeAttribute("aria-busy");
      requestController = null;
    }
  }
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loadStops();
});
nameInput.addEventListener("input", scheduleSearch);
for (const input of propertyInputs) input.addEventListener("change", scheduleSearch);
clearButton.addEventListener("click", () => {
  nameInput.value = "";
  for (const input of propertyInputs) input.checked = false;
  loadStops();
});

loadStops();
