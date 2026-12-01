// AdaOPD project page: the results chart, the trade-off weight demo and the BibTeX copy button.

// Keep both benchmarks readable when JavaScript is unavailable.

const tablist = document.querySelector('[role="tablist"]');
const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));

for (const tab of tabs) {
  const panel = document.getElementById(tab.getAttribute("aria-controls"));
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.tabIndex = 0;
  panel.querySelector("h4").hidden = true;
}

function showPanel(tab) {
  for (const other of tabs) {
    const panel = document.getElementById(other.getAttribute("aria-controls"));
    const selected = other === tab;
    other.setAttribute("aria-selected", selected);
    other.tabIndex = selected ? 0 : -1;
    panel.hidden = !selected;
  }
}

for (const tab of tabs) {
  tab.addEventListener("click", () => showPanel(tab));
}

tablist.addEventListener("keydown", (event) => {
  const index = tabs.indexOf(document.activeElement);
  const last = tabs.length - 1;
  const positions = {
    ArrowLeft: (index + last) % tabs.length,
    ArrowRight: (index + 1) % tabs.length,
    Home: 0,
    End: last,
  };
  if (!Object.hasOwn(positions, event.key)) return;
  event.preventDefault();
  const tab = tabs[positions[event.key]];
  showPanel(tab);
  tab.focus();
});

showPanel(tabs[0]);
tablist.hidden = false;

// Trade-off weight demo. The numbers are an example, not a run of the paper:
// tolerance of 1 nat, and a gap of 3 nats at the first training step.

const TAU = 1;
const INITIAL_GAP = 3;

// geometry of the plot, in the units of its viewBox
const PLOT_LEFT = 12;
const PLOT_BOTTOM = 124;
const UNITS_PER_NAT = 94;
const PLOT_HEIGHT = 100;

const slider = document.getElementById("gap");
const marker = document.getElementById("ramp-marker");
const drop = document.getElementById("ramp-drop");
const mix = document.getElementById("mix");
const gapValue = document.getElementById("gap-value");
const muValue = document.getElementById("mu-value");
const sftShare = document.getElementById("sft-share");
const opdShare = document.getElementById("opd-share");
const play = document.getElementById("play");
const playLabel = play.querySelector("span");

function weight(gap) {
  const mu = (gap - TAU) / Math.max(INITIAL_GAP - TAU, 1);
  return Math.min(Math.max(mu, 0), 1);
}

function showGap(gap) {
  const mu = weight(gap);
  const x = PLOT_LEFT + UNITS_PER_NAT * gap;
  const y = PLOT_BOTTOM - PLOT_HEIGHT * mu;

  marker.setAttribute("cx", x);
  marker.setAttribute("cy", y);
  drop.setAttribute("x1", x);
  drop.setAttribute("x2", x);
  drop.setAttribute("y1", y);

  mix.style.setProperty("--mu", mu);
  gapValue.textContent = gap.toFixed(2);
  muValue.textContent = mu.toFixed(2);
  const percent = Math.round(mu * 100);
  sftShare.textContent = percent + "%";
  opdShare.textContent = 100 - percent + "%";
  slider.setAttribute("aria-valuetext", `${gap.toFixed(2)} nats. SFT ${percent} percent. OPD ${100 - percent} percent.`);
}

let frame = 0;

function stopPlaying() {
  cancelAnimationFrame(frame);
  frame = 0;
  playLabel.textContent = "Play example";
}

// Lets the gap fall from its initial value to a small one, as it does during training.
function playGap() {
  const from = INITIAL_GAP;
  const to = 0.6;
  if (frame) {
    stopPlaying();
    return;
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    slider.value = to;
    showGap(Number(slider.value));
    return;
  }

  const duration = 3600;
  const started = performance.now();

  function step(now) {
    const t = Math.min((now - started) / duration, 1);
    const eased = t * t * (3 - 2 * t);
    const gap = from + (to - from) * eased;
    slider.value = gap;
    showGap(Number(slider.value));
    if (t < 1) {
      frame = requestAnimationFrame(step);
    } else {
      stopPlaying();
    }
  }

  playLabel.textContent = "Pause example";
  frame = requestAnimationFrame(step);
}

slider.addEventListener("input", () => {
  stopPlaying();
  showGap(Number(slider.value));
});

play.addEventListener("click", playGap);

showGap(Number(slider.value));
slider.disabled = false;
play.hidden = false;

// BibTeX copy button

const copyButton = document.querySelector(".copy");
const bibtex = document.querySelector(".citation code");
const copyStatus = document.getElementById("copy-status");
let copyTimeout;

function flash(label, announcement) {
  clearTimeout(copyTimeout);
  copyButton.textContent = label;
  copyStatus.textContent = announcement;
  copyTimeout = setTimeout(() => {
    copyButton.textContent = "Copy BibTeX";
    copyStatus.textContent = "";
  }, 1600);
}

function selectBibtex() {
  const range = document.createRange();
  range.selectNodeContents(bibtex);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  flash("Text selected", "BibTeX selected. Use your device’s copy command.");
}

copyButton.addEventListener("click", () => {
  if (!navigator.clipboard) {
    selectBibtex();
    return;
  }
  navigator.clipboard.writeText(bibtex.textContent)
    .then(() => flash("Copied", "BibTeX copied."), selectBibtex);
});
copyButton.hidden = false;
