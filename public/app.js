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
const previewMode = location.protocol === "file:";
const pause = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));
let sending = false;
let temporaryRequestId;

// Opening index.html directly lets you preview the animations without a database.
if (previewMode) {
  document.querySelector(".letter .note").textContent =
    "Preview only — your name will not be saved.";
}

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

// Reuse the same identifier when retrying, so a failed response cannot duplicate a reply.
function getRequestId() {
  try {
    const existing = localStorage.getItem("christmas-rsvp-id");
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem("christmas-rsvp-id", id);
    return id;
  } catch {
    return (temporaryRequestId ??= crypto.randomUUID());
  }
}

async function saveReply(name) {
  if (previewMode) return;
  const session = await fetch("/api/session", {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!session.ok) throw new Error("Could not open RSVP session.");
  const { token } = await session.json();
  const response = await fetch("/api/rsvp", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-RSVP-Token": token },
    body: JSON.stringify({ name, requestId: getRequestId() }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Could not save RSVP.");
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
  statusMessage.textContent = previewMode
    ? "Preview complete — no RSVP has been saved."
    : "";
  document.querySelector("#confirmed-name").textContent = name;
  finalMessage.hidden = false;
  dismissButton.hidden = false;
  showConfetti();
  closeButton.focus();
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
  statusMessage.textContent = previewMode
    ? "Preparing your letter…"
    : "Saving your RSVP…";
  try {
    await saveReply(name);
    nameInput.blur();
    await animateLetter(name);
  } catch {
    statusMessage.textContent =
      "Your RSVP could not be saved. Please try again.";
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
closeButton.addEventListener("click", () => letterDialog.close());
