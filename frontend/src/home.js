// Home page animations: scroll reveal + the big crest shrinking/fading as you scroll away.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The footer is rendered by layout.js (loaded first), so its thank-you line can reveal too.
document.querySelector(".site-footer__thanks")?.classList.add("reveal");

const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reduceMotion) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.2, rootMargin: "0px 0px -40px 0px" },
  );
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

const crest = document.getElementById("intro-crest");
if (crest && !reduceMotion) {
  let ticking = false;
  const update = () => {
    const progress = Math.min(window.scrollY / window.innerHeight, 1);
    crest.style.setProperty("--p", progress.toFixed(3));
    ticking = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  update();
}
