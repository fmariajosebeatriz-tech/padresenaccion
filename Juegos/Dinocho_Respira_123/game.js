const game = document.querySelector(".game");
const startButton = document.querySelector("#startButton");
const autoButton = document.querySelector("#autoButton");
const againButton = document.querySelector("#againButton");
const resetButton = document.querySelector("#resetButton");
const recordButton = document.querySelector("#recordButton");
const fullscreenButton = document.querySelector("#fullscreenButton");
const soundButton = document.querySelector("#soundButton");
const stepButtons = [...document.querySelectorAll(".step-button")];
const roundLabel = document.querySelector("#roundLabel");
const mainTitle = document.querySelector("#mainTitle");
const messageText = document.querySelector("#messageText");
const calmFill = document.querySelector("#calmFill");
const orbNumber = document.querySelector("#orbNumber");
const orbLabel = document.querySelector("#orbLabel");
const sequence = document.querySelector(".sequence");

const phases = [
  { step: 1, label: "Inspiro", message: "El aire entra suave por la nariz." },
  { step: 2, label: "Pauso", message: "Me quedo quietito un momento." },
  { step: 3, label: "Suelto", message: "El aire sale despacito." },
];

let round = 1;
let phaseIndex = 0;
let calm = 0;
let isPlaying = false;
let isAuto = false;
let soundEnabled = true;
let audioContext;
let autoTimer;

function setScreen(screen) {
  game.dataset.screen = screen;
}

function setPhase(phase) {
  game.dataset.phase = String(phase);
  const current = phases.find((item) => item.step === phase) || phases[0];
  orbNumber.textContent = current.step;
  orbLabel.textContent = current.label;
}

function updateNextButton() {
  const expected = phases[phaseIndex].step;
  stepButtons.forEach((button) => {
    button.classList.toggle("is-next", Number(button.dataset.step) === expected && isPlaying);
  });
}

function updateHud() {
  roundLabel.textContent = `Ronda ${Math.min(round, 3)} de 3`;
  calmFill.style.width = `${calm}%`;
  updateNextButton();
}

function ensureAudio() {
  if (!soundEnabled) return null;
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

function playTone(step) {
  const context = ensureAudio();
  if (!context) return;

  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  const notes = { 1: 392, 2: 494, 3: 659 };

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(notes[step] || 392, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.36);
}

function startGame() {
  clearAuto();
  round = 1;
  phaseIndex = 0;
  calm = 0;
  isPlaying = true;
  mainTitle.textContent = "Respira 1 2 3";
  messageText.textContent = "Toca los números en orden y acompaña a Dinocho.";
  setScreen("play");
  setPhase(1);
  updateHud();
}

function finishGame() {
  isPlaying = false;
  clearAuto();
  calm = 100;
  mainTitle.textContent = "Dinocho está tranquilo";
  messageText.textContent = "Respirar le ayudó a volver a intentarlo con calma.";
  setPhase(1);
  setScreen("win");
  updateHud();
  playTone(3);
}

function markButton(step, className) {
  const button = stepButtons.find((item) => Number(item.dataset.step) === step);
  if (!button) return;
  button.classList.add(className);
  window.setTimeout(() => button.classList.remove(className), 360);
}

function softMiss() {
  messageText.textContent = "Probemos otra vez, sin apuro.";
  sequence.classList.remove("shake");
  void sequence.offsetWidth;
  sequence.classList.add("shake");
  markButton(phases[phaseIndex].step, "is-miss");
}

function nextStep(step) {
  if (!isPlaying) {
    startGame();
  }

  const expected = phases[phaseIndex].step;
  if (step !== expected) {
    softMiss();
    return;
  }

  const current = phases[phaseIndex];
  setPhase(step);
  messageText.textContent = current.message;
  markButton(step, "is-good");
  playTone(step);

  if (step === 3) {
    calm = Math.min(100, calm + 34);
    phaseIndex = 0;
    round += 1;

    if (round > 3) {
      window.setTimeout(finishGame, 620);
      updateHud();
      return;
    }

    window.setTimeout(() => {
      setPhase(1);
      messageText.textContent = "Muy bien. Vamos una vez más.";
      updateHud();
    }, 620);
  } else {
    phaseIndex += 1;
  }

  updateHud();
}

function clearAuto() {
  isAuto = false;
  autoButton.textContent = "Auto 1 2 3";
  if (autoTimer) {
    window.clearTimeout(autoTimer);
    autoTimer = null;
  }
}

function runAutoLoop() {
  if (!isAuto || game.dataset.screen === "win") return;
  const expected = phases[phaseIndex].step;
  nextStep(expected);
  autoTimer = window.setTimeout(runAutoLoop, expected === 3 ? 1050 : 820);
}

function toggleAuto() {
  if (!isPlaying) {
    startGame();
  }

  isAuto = !isAuto;
  autoButton.textContent = isAuto ? "Pausar auto" : "Auto 1 2 3";

  if (isAuto) {
    runAutoLoop();
  } else {
    clearAuto();
  }
}

function resetGame() {
  clearAuto();
  round = 1;
  phaseIndex = 0;
  calm = 0;
  isPlaying = false;
  mainTitle.textContent = "Respira con Dinocho";
  messageText.textContent = "Cuando aparece una emoción grande, Dinocho usa su respiración mágica.";
  setScreen("intro");
  setPhase(1);
  updateHud();
}

function toggleRecording() {
  const enabled = !game.classList.contains("is-recording");
  game.classList.toggle("is-recording", enabled);
  recordButton.setAttribute("aria-pressed", String(enabled));
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
}

startButton.addEventListener("click", startGame);
autoButton.addEventListener("click", toggleAuto);
againButton.addEventListener("click", startGame);
resetButton.addEventListener("click", resetGame);
recordButton.addEventListener("click", toggleRecording);
fullscreenButton.addEventListener("click", () => {
  toggleFullscreen().catch(() => {});
});
soundButton.addEventListener("click", toggleSound);

stepButtons.forEach((button) => {
  button.addEventListener("click", () => nextStep(Number(button.dataset.step)));
});

window.addEventListener("keydown", (event) => {
  if (event.key === "1" || event.key === "2" || event.key === "3") {
    nextStep(Number(event.key));
  }
  if (event.key === "Enter" && !isPlaying) {
    startGame();
  }
});

resetGame();
