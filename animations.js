/*
 * Scroll animations for CYC pages.
 * - Tags page elements with .reveal and fades them in when they scroll into view
 * - Counts up the numbers in the "Project Impact" box
 * Works on any page that includes this file + CSS/animations.css, no markup changes needed.
 * Add data-reveal="zoom" to any element to use the zoom variant, or
 * data-reveal="none" to skip it.
 */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  // [selector, animation type]
  const REVEAL_TARGETS = [
    [".paragraph > :not(.cards):not(.country-tags):not(.social-links)", "up"],
    [".cards > *", "up"],
    [".country-tags > *", "up"],
    [".social-links > *", "up"],
    [".text-content > *", "up"],
    [".about-highlight > img, .project-highlight > img", "zoom"],
    [".impact-box > h2", "up"],
    [".impact-box .topics-box > *", "up"],
    [".topics-box > .topic", "up"],
    [".join-us > *", "up"],
    [".project", "up"],
    [".section-title", "up"],
    ["fieldset", "up"],
  ];

  // Containers whose children appear one after another (seconds between items)
  const STAGGER_GROUPS = [
    [".cards", 0.14],
    [".country-tags", 0.04],
    [".social-links", 0.12],
    [".impact-box .topics-box", 0.15],
    [".topics-box", 0.15],
    [".text-content", 0.1],
    [".join-us", 0.1],
    [".paragraph", 0.08],
  ];

  function tagElements() {
    REVEAL_TARGETS.forEach(([selector, type]) => {
      document.querySelectorAll(selector).forEach((el) => {
        if (el.dataset.reveal === "none") return;
        el.classList.add("reveal");
        if (!el.dataset.reveal) el.dataset.reveal = type;
      });
    });

    STAGGER_GROUPS.forEach(([selector, step]) => {
      document.querySelectorAll(selector).forEach((group) => {
        let i = 0;
        Array.from(group.children).forEach((child) => {
          if (!child.classList.contains("reveal")) return;
          // cap the delay so long lists (e.g. 22 countries) don't drag
          const delay = Math.min(i * step, 0.7);
          child.style.setProperty("--reveal-delay", `${delay.toFixed(2)}s`);
          i += 1;
        });
      });
    });
  }

  function observeReveals() {
    const items = document.querySelectorAll(".reveal");

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    items.forEach((el) => observer.observe(el));
  }

  // "1.180+" -> counts 0 .. 1180 and keeps the "." separator and the "+"
  function setupCounters() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;

    const counters = [];

    document.querySelectorAll(".impact-box h3").forEach((el) => {
      const original = el.textContent.trim();
      const match = original.match(/^(\D*)(\d[\d.,\s]*)(\D*)$/);
      if (!match) return;

      const [, prefix, numberText, suffix] = match;
      const target = parseInt(numberText.replace(/\D/g, ""), 10);
      if (!target) return;

      const sepMatch = numberText.match(/[.,\s]/);
      const separator = sepMatch ? sepMatch[0] : "";
      const format = (n) => {
        const digits = String(Math.round(n));
        return prefix + (separator
          ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator)
          : digits) + suffix;
      };

      el.textContent = format(0);
      counters.push({ el, target, format, original });
    });

    if (!counters.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const counter = counters.find((c) => c.el === entry.target);
          observer.unobserve(entry.target);
          if (counter) runCounter(counter);
        });
      },
      { threshold: 0.6 },
    );

    counters.forEach((c) => observer.observe(c.el));
  }

  function runCounter({ el, target, format, original }) {
    const duration = 1800;
    const start = performance.now();
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);

    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      el.textContent = format(target * easeOut(progress));
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        el.textContent = original; // restore the exact original text
      }
    }
    requestAnimationFrame(frame);
  }

  function init() {
    tagElements();
    observeReveals();
    setupCounters();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
