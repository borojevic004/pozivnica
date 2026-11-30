// Page controls
const noButton = document.querySelector("#no");
const yesButton = document.querySelector("#yes");
const letterDialog = document.querySelector("#success");
const stage = document.querySelector("#letter-stage");
const form = document.querySelector("#letter-form");
const nameInput = document.querySelector("#guest-name");
const statusMessage = document.querySelector("#mail-status");
const finalMessage = document.querySelector("#final-message");
const dismissButton = document.querySelector("#dismiss");
const sendButton = document.querySelector("#send-letter");
const closeButton = document.querySelector("#close");
const googleFormUrl =
  "https://docs.google.com/forms/d/e/1FAIpQLSdFFUB6-KQ4D2oZ20NPoj-7Gm8W5z22dP0hhu_rIIoTNvp3Tw/viewform";
const pause = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));
let sending = false;

// Keep the playful NO button away from the pointer and the YES button.
function moveNoButton(event) {
  event?.preventDefault();
  const width = noButton.offsetWidth;
  const height = noButton.offsetHeight;
  const padding = 14;
  const yesRect = yesButton.getBoundingClientRect();
  let x = padding;
  let y = padding;

  for (let attempt = 0; attempt < 80; attempt++) {
    x = padding + Math.random() * Math.max(0, innerWidth - width - padding * 2);
    y =
      padding + Math.random() * Math.max(0, innerHeight - height - padding * 2);
    const awayFromPointer =
      !event ||
      event.clientX == null ||
      Math.hypot(
        x + width / 2 - event.clientX,
        y + height / 2 - event.clientY,
      ) >
        width * 0.85;
    const clearOfYes =
      x + width + 20 < yesRect.left ||
      x > yesRect.right + 20 ||
      y + height + 20 < yesRect.top ||
      y > yesRect.bottom + 20;
    if (awayFromPointer && clearOfYes) break;
  }

  noButton.classList.add("moving");
  noButton.style.left = `${x}px`;
  noButton.style.top = `${y}px`;
}

for (const event of ["pointerenter", "pointerdown", "click", "focus"]) {
  noButton.addEventListener(event, moveNoButton);
}
noButton.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    moveNoButton(event);
    yesButton.focus();
  }
});
window.addEventListener("resize", () => {
  noButton.classList.remove("moving");
  noButton.style.left = "";
  noButton.style.top = "";
});

function showConfetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 60; i++) {
    const piece = document.createElement("span");
    piece.className = "spark";
    piece.textContent = ["✦", "❄", "★"][i % 3];
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.color = ["#f4d486", "#fff", "#8c94ff"][i % 3];
    piece.style.fontSize = `${12 + Math.random() * 20}px`;
    piece.style.animationDelay = `${Math.random() * 0.5}s`;
    document.body.append(piece);
    setTimeout(() => piece.remove(), 3500);
  }
}

function openLetter() {
  stage.className = "letter-stage";
  stage.hidden = false;
  finalMessage.hidden = true;
  statusMessage.textContent = "";
  form.reset();
  nameInput.setCustomValidity("");
  sendButton.disabled = false;
  nameInput.disabled = false;
  dismissButton.hidden = false;
  letterDialog.showModal();
  nameInput.focus();
}

// Google Forms handles submission. Prefill the same name without storing secrets.
function prepareGoogleForm(name) {
  const url = new URL(googleFormUrl);
  url.searchParams.set("usp", "pp_url");
  url.searchParams.set("entry.1637323259", name);
  document.querySelector("#google-form-link").href = url.toString();
  url.searchParams.set("embedded", "true");
  document.querySelector("#google-form-frame").src = url.toString();
}

// Fold the letter, slide it inside, seal the envelope, then fly away.
async function animateLetter(name) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (duration) => pause(reducedMotion ? 120 : duration);
  dismissButton.hidden = true;
  statusMessage.textContent = "Folding your festive promise…";
  stage.classList.add("folding");
  await wait(800);
  stage.classList.add("inserting");
  statusMessage.textContent = "Tucking it into an envelope…";
  await wait(800);
  stage.classList.add("sealed");
  statusMessage.textContent = "Sealed with Christmas spirit.";
  await wait(850);
  stage.classList.add("flying");
  statusMessage.textContent = "Off to the party!";
  await wait(1150);
  stage.hidden = true;
  statusMessage.textContent = "";
  document.querySelector("#confirmed-name").textContent = name;
  finalMessage.hidden = false;
  dismissButton.hidden = false;
  document.querySelector("#google-form-heading").focus();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (sending) return;
  const name = nameInput.value.trim();
  if (!name) {
    nameInput.setCustomValidity("Please enter your name.");
    nameInput.reportValidity();
    return;
  }
  sending = true;
  sendButton.disabled = true;
  nameInput.disabled = true;
  statusMessage.textContent = "Preparing your letter…";
  try {
    prepareGoogleForm(name);
    nameInput.blur();
    await animateLetter(name);
  } catch {
    statusMessage.textContent =
      "The form could not be opened. Please try again.";
    sendButton.disabled = false;
    nameInput.disabled = false;
  } finally {
    sending = false;
  }
});

yesButton.addEventListener("click", openLetter);
nameInput.addEventListener("input", () => nameInput.setCustomValidity(""));
letterDialog.addEventListener("cancel", (event) => {
  if (sending) event.preventDefault();
});
dismissButton.addEventListener("click", () => {
  if (!sending) letterDialog.close();
});
closeButton.addEventListener("click", () => {
  letterDialog.close();
  showConfetti();
});
