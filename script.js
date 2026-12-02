import { VehiclePhysics } from "./js/vehiclePhysics.js";
import { AudioSystem } from "./js/audio.js";
import { Controls } from "./js/controls.js";
import { Dashboard } from "./js/dashboard.js";
import { ThreeScene } from "./js/threeScene.js";

const physics = new VehiclePhysics();
const audio = new AudioSystem();
const dashboard = new Dashboard();
const scene = new ThreeScene(document.querySelector("#three-stage"));
const controls = new Controls(physics, audio, dashboard);

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  physics.update(dt);
  dashboard.update(physics.state);
  audio.update(physics.state);
  scene.update(physics.state, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

const boot = document.querySelector("#boot");
const app = document.querySelector("#app");
setTimeout(() => {
  boot.classList.add("hidden");
  app.classList.remove("hidden");
}, 1750);

document.querySelector("#start-engine").addEventListener("click", async () => {
  await audio.unlock();
  const started = physics.toggleEngine();
  dashboard.startup(started);
  audio.startup(started);
});
document.querySelector("#sound-toggle").addEventListener("click", async e => {
  await audio.unlock();
  const muted = audio.toggleMute();
  e.currentTarget.textContent = muted ? "×" : "♫";
});
document.querySelector("#volume").addEventListener("input", e => audio.setVolume(Number(e.target.value)));
document.querySelector("#settings-open").addEventListener("click", () => document.querySelector("#settings").classList.remove("hidden"));
document.querySelector("#settings-close").addEventListener("click", () => document.querySelector("#settings").classList.add("hidden"));
document.querySelector("#brightness").addEventListener("input", e => document.documentElement.style.filter = `brightness(${e.target.value})`);
document.querySelector("#fullscreen").addEventListener("click", () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
});
document.querySelectorAll("[data-mode]").forEach(btn => btn.addEventListener("click", () => {
  physics.setMode(btn.dataset.mode);
  dashboard.message(`${btn.dataset.mode} MODE SELECTED`);
}));
document.querySelectorAll("[data-view]").forEach(btn => btn.addEventListener("click", () => {
  scene.setView(btn.dataset.view);
  document.querySelectorAll("[data-view]").forEach(b => b.classList.toggle("active", b === btn));
}));
document.querySelector("#gear-up-btn").addEventListener("click", () => controls.shiftGear(1));
document.querySelector("#gear-down-btn").addEventListener("click", () => controls.shiftGear(-1));
document.querySelector("#mobile-gear-up").addEventListener("click", () => controls.shiftGear(1));
document.querySelector("#mobile-gear-down").addEventListener("click", () => controls.shiftGear(-1));
document.querySelector("#left-btn").addEventListener("click", () => controls.toggleIndicator("left"));
document.querySelector("#right-btn").addEventListener("click", () => controls.toggleIndicator("right"));
document.querySelector("#hazard-btn").addEventListener("click", () => controls.toggleHazard());
document.querySelector("#handbrake-btn").addEventListener("click", () => physics.state.handbrake = !physics.state.handbrake);
document.querySelector("#clock").textContent = new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
setInterval(() => document.querySelector("#clock").textContent = new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}), 15000);

window.addEventListener("beforeunload", () => { audio.dispose(); scene.dispose(); });
