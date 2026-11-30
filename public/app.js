// Page controls
const noButton = document.querySelector("#no");
const yesButton = document.querySelector("#yes");
const letterDialog = document.querySelector("#success");
const stage = document.querySelector("#letter-stage");
const form = document.querySelector("#letter-form");
const nameInput = document.querySelector("#guest-name");
const notesInput = document.querySelector("#guest-notes");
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
let currentPaper = 1;
const firstPaper = document.querySelector("#paper-one");
const secondPaper = document.querySelector("#paper-two");
const nextButton = document.querySelector("#next-paper");
const backButton = document.querySelector("#previous-paper");
let lastRequest = null;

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
  const burst = () => {
    for (let i = 0; i < 90; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-burst";
      piece.textContent = ["✦", "●", "■", "★", "❄"][i % 5];
      piece.style.color = ["#ffb1d1", "#ffe28a", "#fff", "#959bff", "#a2d7ab"][
        i % 5
      ];
      piece.style.fontSize = 9 + Math.random() * 18 + "px";
      piece.style.setProperty(
        "--dx",
        (Math.random() - 0.5) * innerWidth * 1.5 + "px",
      );
      piece.style.setProperty(
        "--dy",
        -(100 + Math.random() * innerHeight * 0.7) + "px",
      );
      piece.style.setProperty("--turn", (Math.random() - 0.5) * 1080 + "deg");
      piece.style.animationDuration = 1.7 + Math.random() * 1.2 + "s";
      document.body.append(piece);
      setTimeout(() => piece.remove(), 3200);
    }
  };
  burst();
  setTimeout(burst, 180);
  setTimeout(burst, 380);
}

function openLetter() {
  stage.className = "letter-stage";
  stage.hidden = false;
  finalMessage.hidden = true;
  statusMessage.textContent = "";
  form.reset();
  currentPaper = 1;
  firstPaper.hidden = false;
  secondPaper.hidden = true;
  nextButton.disabled = false;
  backButton.disabled = false;
  nameInput.setCustomValidity("");
  sendButton.disabled = false;
  nameInput.disabled = false;
  notesInput.disabled = false;
  document.querySelector("#connection-fallback").hidden = true;
  dismissButton.hidden = false;
  letterDialog.showModal();
  nameInput.focus();
}

function nextPaper() {
  if (!nameInput.value.trim()) {
    nameInput.setCustomValidity("Please enter your name.");
    nameInput.reportValidity();
    return;
  }
  if (!nameInput.reportValidity()) return;
  currentPaper = 2;
  firstPaper.hidden = true;
  secondPaper.hidden = false;
  document.querySelector("#notes-signature").textContent =
    nameInput.value.trim();
  notesInput.focus();
}
nextButton.addEventListener("click", nextPaper);
backButton.addEventListener("click", () => {
  if (sending) return;
  currentPaper = 1;
  firstPaper.hidden = false;
  secondPaper.hidden = true;
  nameInput.focus();
});

// POST sends the private reply. JSONP checks only a random receipt ID.
function readReceipt(endpoint, requestId) {
  return new Promise((resolve, reject) => {
    const callback = "rsvp_" + crypto.randomUUID().replaceAll("-", "");
    const script = document.createElement("script");
    const cleanup = () => {
      script.remove();
      delete window[callback];
      clearTimeout(timer);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("Receipt timed out."));
    }, 12000);
    window[callback] = (data) => {
      cleanup();
      resolve(data.status);
    };
    script.onerror = () => {
      cleanup();
      reject(new Error("Could not check receipt."));
    };
    const url = new URL(endpoint);
    url.searchParams.set("callback", callback);
    url.searchParams.set("requestId", requestId);
    url.searchParams.set("_", Date.now());
    script.src = url.toString();
    document.head.append(script);
  });
}

async function saveReply(name, notes) {
  const endpoint = window.RSVP_CONFIG?.scriptUrl?.trim();
  if (!endpoint) {
    const url = new URL(googleFormUrl);
    url.searchParams.set("usp", "pp_url");
    url.searchParams.set("entry.1637323259", name);
    url.searchParams.set("entry.1351902017", notes || "None");
    document.querySelector("#google-form-link").href = url.toString();
    document.querySelector("#connection-fallback").hidden = false;
    throw new Error(
      "Automatic sending is not connected yet. Use the RSVP form below.",
    );
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(endpoint))
    throw new Error("The RSVP connection needs to be configured.");
  const signature = JSON.stringify([name, notes]);
  if (!lastRequest || lastRequest.signature !== signature)
    lastRequest = { signature, id: crypto.randomUUID() };
  const requestId = lastRequest.id;
  const body = new URLSearchParams({ name, notes, requestId, website: "" });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    await fetch(endpoint, {
      method: "POST",
      mode: "no-cors",
      credentials: "omit",
      body,
      signal: controller.signal,
    });
  } catch {
    /* Check receipt even if the network response was lost. */
  } finally {
    clearTimeout(timeout);
  }
  for (let attempt = 0; attempt < 15; attempt++) {
    try {
      const status = await readReceipt(endpoint, requestId);
      if (status === "saved") return;
      if (status === "error")
        throw new Error(
          "RSVPs are currently closed. Please contact the organiser.",
        );
      if (status === "not_configured")
        throw new Error("The organiser needs to run the Google script setup.");
    } catch (error) {
      if (
        !error.message.includes("receipt") &&
        !error.message.includes("Receipt")
      )
        throw error;
    }
    await pause(1500);
  }
  throw new Error(
    "We could not confirm your RSVP yet. Please try again or contact the organiser.",
  );
}

// Fold the letter, slide it inside, seal the envelope, then fly away.
async function animateLetter(name) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (duration) => pause(reducedMotion ? 120 : duration);
  dismissButton.hidden = true;
  document.querySelector("#packed-name").textContent = name;
  document.querySelector("#packed-notes").textContent =
    notesInput.value.trim() ||
    "No special requests — just looking forward to the party!";
  stage.classList.add("packing");
  statusMessage.textContent = "Putting your letter and note together…";
  await wait(850);
  statusMessage.textContent = "Folding both papers…";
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
  document.querySelector("#confirmation-heading").focus();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (sending) return;
  if (currentPaper === 1) {
    nextPaper();
    return;
  }
  const name = nameInput.value.trim();
  if (!name) {
    nameInput.setCustomValidity("Please enter your name.");
    nameInput.reportValidity();
    return;
  }
  sending = true;
  sendButton.disabled = true;
  backButton.disabled = true;
  nameInput.disabled = true;
  notesInput.disabled = true;
  statusMessage.textContent = "Sending your RSVP…";
  try {
    await saveReply(name, notesInput.value.trim());
    nameInput.blur();
    await animateLetter(name);
  } catch (error) {
    statusMessage.textContent =
      error.message || "Your RSVP could not be saved. Please try again.";
    sendButton.disabled = false;
    backButton.disabled = false;
    nameInput.disabled = false;
    notesInput.disabled = false;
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
  requestAnimationFrame(() => showConfetti());
});
