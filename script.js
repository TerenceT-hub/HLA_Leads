// ====== CONFIGURE THESE THREE VALUES ======
const CONFIG = {
  WHATSAPP_NUMBER: "60126739328",        // country code + number, no + no spaces
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzlYCT8cpHeMeObstp4Au34hqVVkXmNgbBleWHCfFcrNzs5NrWZX3HmL7NeC3btm1cVbw/exec", // from Step 2 of README
  AGENT_NAME: "Terence"
};
// ===========================================

let flow = ["landing"];
let currentIndex = 0;

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  setupConditionals();
  setupProductCards();
  setupRadioPillStyling();
  bindNavigation();
  showStep("landing");
});

// ---------- THEME ----------
function initTheme() {
  const saved = localStorage.getItem("theme");
  const theme = saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  applyTheme(theme);
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });
}
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("theme", theme);
  document.getElementById("theme-toggle").textContent = theme === "dark" ? "☀️" : "🌙";
}

// ---------- PRODUCT CARDS ----------
function setupProductCards() {
  document.querySelectorAll('.product-card input[type="checkbox"]').forEach(cb => {
    cb.addEventListener("change", () => {
      cb.closest(".product-card").classList.toggle("is-selected", cb.checked);
    });
  });
}

// ---------- RADIO PILL STYLING ----------
function setupRadioPillStyling() {
  document.querySelectorAll(".radio-group").forEach(group => {
    group.querySelectorAll('input[type="radio"]').forEach(radio => {
      radio.addEventListener("change", () => {
        group.querySelectorAll(".radio-pill").forEach(p => p.classList.remove("is-checked"));
        radio.closest(".radio-pill").classList.add("is-checked");
      });
    });
  });
}

// ---------- CONDITIONAL FIELDS ----------
function setupConditionals() {
  document.querySelectorAll(".radio-group").forEach(group => {
    const fieldName = group.dataset.field;
    group.querySelectorAll('input[type="radio"]').forEach(radio => {
      radio.addEventListener("change", () => updateConditionals(fieldName));
    });
  });
}
function updateConditionals(fieldName) {
  const checked = document.querySelector(`input[name="${fieldName}"]:checked`);
  const value = checked ? checked.value : null;
  document.querySelectorAll(`.conditional[data-parent="${fieldName}"]`).forEach(block => {
    const show = block.dataset.value === value;
    block.classList.toggle("hidden", !show);
    block.querySelectorAll("input, textarea").forEach(input => {
      input.required = show;
      input.disabled = !show;
      if (!show) input.value = "";
    });
  });
}

// ---------- NAVIGATION ----------
function bindNavigation() {
  document.querySelectorAll('[data-action="next"]').forEach(btn => btn.addEventListener("click", goNext));
  document.querySelectorAll('[data-action="prev"]').forEach(btn => btn.addEventListener("click", goPrev));
  document.getElementById("submit-btn").addEventListener("click", handleSubmit);
}

function computeFlow() {
  const order = ["medical", "life", "savings", "pa"];
  const selected = order.filter(p => document.querySelector(`input[name="product"][value="${p}"]`).checked);
  return ["landing", ...selected, "personal", "disclaimer", "review"];
}

function showStep(stepId) {
  document.querySelectorAll(".step").forEach(s => s.classList.toggle("active", s.dataset.step === stepId));
  updateProgress();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateProgress() {
  const fill = document.getElementById("progress-fill");
  const pct = flow.length > 1 ? (currentIndex / (flow.length - 1)) * 100 : 0;
  fill.style.width = pct + "%";
}

function goNext() {
  const stepId = flow[currentIndex];

  if (stepId === "landing") {
    const anySelected = ["medical", "life", "savings", "pa"]
      .some(p => document.querySelector(`input[name="product"][value="${p}"]`).checked);
    document.getElementById("landing-error").classList.toggle("visible", !anySelected);
    if (!anySelected) return;
    flow = computeFlow();
  } else {
    const form = document.getElementById(`form-${stepId}`);
    if (form && !form.checkValidity()) {
      form.reportValidity();
      return;
    }
  }

  if (currentIndex < flow.length - 1) {
    currentIndex++;
    if (flow[currentIndex] === "review") buildReview();
    showStep(flow[currentIndex]);
  }
}

function goPrev() {
  if (currentIndex > 0) {
    currentIndex--;
    showStep(flow[currentIndex]);
  }
}

// ---------- DATA COLLECTION ----------
function getVal(name) {
  const el = document.querySelector(`[name="${name}"]:not(:disabled)`);
  if (!el) return "";
  return el.type === "checkbox" ? el.checked : el.value;
}
function getRadioVal(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : "";
}

const PRODUCT_LABELS = { medical: "Medical Card", life: "Life Insurance", savings: "Savings Plan", pa: "Personal Accident" };

function buildReview() {
  let html = "";
  const data = { personal: {} };

  flow.forEach(stepId => {
    if (["medical", "life", "savings", "pa"].includes(stepId)) {
      const existing = getRadioVal(`${stepId}-existing`);
      const entry = { existing };
      if (existing === "yes") {
        entry.coverage = getVal(`${stepId}-coverage`);
      } else if (existing === "no") {
        entry.budget = getVal(`${stepId}-budget`);
        if (stepId !== "savings") entry.expected = getVal(`${stepId}-expected`);
      }
      data[stepId] = entry;

      html += `<div class="review-block"><h3>${PRODUCT_LABELS[stepId]}</h3>`;
      html += `<p>Existing: ${existing === "yes" ? "Yes" : "No"}</p>`;
      if (existing === "yes") {
        html += `<p>Current coverage: ${entry.coverage || "-"}</p>`;
      } else {
        html += `<p>Budget: ${entry.budget || "-"}</p>`;
        if (entry.expected !== undefined) html += `<p>Expected coverage: ${entry.expected || "-"}</p>`;
      }
      html += `</div>`;
    }
  });

  data.personal = {
    name: getVal("name"),
    dob: getVal("dob"),
    gender: getVal("gender"),
    occupation: getVal("occupation")
  };

  html += `<div class="review-block"><h3>Personal Details</h3>
    <p>Name: ${data.personal.name}</p>
    <p>Date of Birth: ${data.personal.dob}</p>
    <p>Gender: ${data.personal.gender}</p>
    <p>Occupation: ${data.personal.occupation}</p>
  </div>`;

  document.getElementById("review-summary").innerHTML = html;
  window.collectedData = data;
}

// ---------- SUBMIT ----------
async function handleSubmit() {
  const btn = document.getElementById("submit-btn");
  const status = document.getElementById("submit-status");
  btn.disabled = true;
  btn.textContent = "Sending...";

  try {
    if (CONFIG.APPS_SCRIPT_URL && !CONFIG.APPS_SCRIPT_URL.includes("YOUR_")) {
      await fetch(CONFIG.APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(window.collectedData)
      });
    }
  } catch (err) {
    console.error("Sheet submission failed:", err);
  }

  const message = buildWhatsAppMessage(window.collectedData);
  const waUrl = `[wa.me](https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(message)})`;

  status.classList.remove("hidden");
  status.innerHTML = `Redirecting you to WhatsApp… If nothing happens, <a href="${waUrl}" target="_blank" rel="noopener">tap here</a>.`;

  setTimeout(() => { window.location.href = waUrl; }, 800);
}

function buildWhatsAppMessage(data) {
  const lines = [`Hi ${CONFIG.AGENT_NAME}, I'd like a quotation. Here are my details:`, ""];
  ["medical", "life", "savings", "pa"].forEach(p => {
    if (data[p]) {
      const d = data[p];
      lines.push(`*${PRODUCT_LABELS[p]}*`);
      lines.push(`Existing: ${d.existing === "yes" ? "Yes" : "No"}`);
      if (d.existing === "yes") {
        lines.push(`Coverage: ${d.coverage || "-"}`);
      } else {
        lines.push(`Budget: ${d.budget || "-"}`);
        if (d.expected !== undefined) lines.push(`Expected: ${d.expected || "-"}`);
      }
      lines.push("");
    }
  });
  lines.push("*My Details*");
  lines.push(`Name: ${data.personal.name}`);
  lines.push(`DOB: ${data.personal.dob}`);
  lines.push(`Gender: ${data.personal.gender}`);
  lines.push(`Occupation: ${data.personal.occupation}`);
  return lines.join("\n");
}
