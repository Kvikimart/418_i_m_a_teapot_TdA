// Shared header + footer so every page reads as one product.
import { getHealth, getTeam } from "./api.js";

const NAV = [
  { href: "/", label: "Home", page: "home" },
  { href: "/stops/", label: "Stops", page: "stops" },
  { href: "/lines/", label: "Lines", page: "lines" },
];

function renderHeader() {
  const header = document.getElementById("site-header");
  if (!header) return;
  const current = document.body.dataset.page;
  header.className = "site-header site-header--on-blue";
  header.innerHTML = `
    <div class="container site-header__inner">
      <a class="brand" href="/" aria-label="Think different Academy — home">
        <img src="/assets/logo/crest-white.svg" alt="" width="37" height="40" />
        <span class="brand__name">Think different<small>Academy</small></span>
      </a>
      <nav class="site-nav" aria-label="Main">
        ${NAV.map(
          (item) =>
            `<a href="${item.href}"${item.page === current ? ' aria-current="page"' : ""}>${item.label}</a>`,
        ).join("")}
      </nav>
    </div>`;
}

function renderFooter() {
  const footer = document.getElementById("site-footer");
  if (!footer) return;
  footer.className = "site-footer";
  footer.innerHTML = `
    <div class="container">
      <img class="site-footer__crest" src="/assets/logo/crest.svg" alt="" width="40" height="44" />
      <p class="site-footer__thanks">Thank you for choosing us on your way in education.</p>
      <p class="site-footer__team">Website built by Team: <strong id="team-name">418 I'm a teapot</strong></p>
      <p class="site-footer__members" id="team-members"></p>
      <p class="status" id="health" data-state="pending">Checking status…</p>
    </div>`;
  loadTeam();
  loadHealth();
}

async function loadTeam() {
  try {
    const { name, members } = await getTeam();
    document.getElementById("team-name").textContent = name;
    const membersEl = document.getElementById("team-members");
    membersEl.replaceChildren(
      ...members.split(",").map((member) => {
        const span = document.createElement("span");
        span.textContent = member.trim();
        return span;
      }),
    );
  } catch {
    // keep the static team name
  }
}

async function loadHealth() {
  const el = document.getElementById("health");
  try {
    const { status } = await getHealth();
    el.textContent = `Status: ${status.toUpperCase()}`;
    el.dataset.state = status === "ok" ? "ok" : "down";
  } catch {
    el.textContent = "Status: unavailable";
    el.dataset.state = "down";
  }
}

renderHeader();
renderFooter();
