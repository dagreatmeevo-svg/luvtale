const supabaseClient = window.createLuvtaleSupabase?.();
const builderForm = document.querySelector("[data-builder-form]");
const builderThemeCards = document.querySelectorAll(".builder-theme-card");
const builderPreview = document.querySelector("[data-builder-preview]");
const timelineInputs = document.querySelectorAll("[data-timeline-item]");
const builderPhotosInput = document.querySelector("[data-builder-photos]");
const publishButton = document.querySelector("[data-publish-button]");
const saveDraftButton = document.querySelector("[data-save-draft]");
const publishResult = document.querySelector("[data-publish-result]");
const publishLink = document.querySelector("[data-publish-link]");
const sessionLabel = document.querySelector("[data-session-label]");
const appStatus = document.querySelector("[data-app-status]");
const authLink = document.querySelector("[data-auth-link]");
const sectionToggles = document.querySelectorAll("[data-section-toggle]");

let builderPhotoUrls = [];
let activeUser = null;

const builderThemes = {
  velvet: {
    image: "assets/themes/velvet-love-letter.png",
    occasion: "رسالة حب",
  },
  friendship: {
    image: "assets/themes/polaroid-friendship-picnic.png",
    occasion: "صداقة",
  },
  gothic: {
    image: "assets/themes/gothic-midnight-rose.png",
    occasion: "حب داكن",
  },
  ink: {
    image: "assets/themes/ink-heart-noir.jpg",
    occasion: "رسالة حبر",
  },
  apology: {
    image: "assets/themes/apology-rain-window.png",
    occasion: "اعتذار",
  },
  birthday: {
    image: "assets/themes/birthday-aurora-glow.png",
    occasion: "عيد ميلاد",
  },
  graduation: {
    image: "assets/themes/golden-graduation-keepsake.png",
    occasion: "تخرج",
  },
  cosmic: {
    image: "assets/themes/cosmic-long-distance.png",
    occasion: "حب بعيد",
  },
};

function setStatus(message, isError = false) {
  if (!appStatus) return;
  appStatus.textContent = message;
  appStatus.classList.toggle("is-error", isError);
}

function getBuilderValue(name) {
  return builderForm?.querySelector(`[data-builder-field="${name}"]`)?.value.trim() || "";
}

function getSelectedBuilderTheme() {
  return builderForm?.querySelector('input[name="theme"]:checked')?.value || "velvet";
}

function formatBuilderDate(value) {
  if (!value) return "اختر تاريخا";

  const target = new Date(`${value}T23:59:59`);
  const diff = target.getTime() - Date.now();

  if (Number.isNaN(target.getTime())) return "اختر تاريخا";
  if (diff <= 0) return "اليوم هو الموعد";

  const days = Math.ceil(diff / 86400000);
  return days === 1 ? "باقي يوم واحد" : `باقي ${days} يوم`;
}

function normalizeSongLabel(value) {
  if (!value) return "أضف رابط الأغنية";

  try {
    const url = new URL(value);
    return url.hostname.replace("www.", "");
  } catch {
    return value.slice(0, 28);
  }
}

function makeSlug(value) {
  const latin = value
    .normalize("NFKD")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

  return latin || "story";
}

function getTimelineItems() {
  return Array.from(timelineInputs)
    .map((input) => input.value.trim())
    .filter(Boolean);
}

function getToggleState(key) {
  const toggle = document.querySelector(`[data-section-toggle="${key}"]`);
  return Boolean(toggle?.checked);
}

function updateBuilderPhotos() {
  const container = document.querySelector("[data-preview-photos]");
  if (!container) return;

  const slots = Array.from(container.children);
  slots.forEach((slot, index) => {
    slot.innerHTML = "";
    if (builderPhotoUrls[index]) {
      const image = document.createElement("img");
      image.src = builderPhotoUrls[index];
      image.alt = "صورة مضافة للصفحة";
      slot.appendChild(image);
    }
  });
}

function updateSectionVisibility() {
  sectionToggles.forEach((toggle) => {
    const target = document.querySelector(`[data-preview-section="${toggle.dataset.sectionToggle}"]`);
    if (target) target.hidden = !toggle.checked;
  });
}

function updateBuilderPreview() {
  if (!builderPreview) return;

  const selectedTheme = getSelectedBuilderTheme();
  const theme = builderThemes[selectedTheme] || builderThemes.velvet;
  const title = getBuilderValue("title") || "كل يوم معك حكاية";
  const message = getBuilderValue("message") || "اكتب رسالتك هنا";
  const recipient = getBuilderValue("recipient") || "شخص مميز";
  const occasion = getBuilderValue("occasion") || theme.occasion;
  const song = getBuilderValue("song");
  const date = getBuilderValue("date");
  const fontStyle = getBuilderValue("fontStyle");
  const revealStyle = getBuilderValue("revealStyle");

  builderPreview.style.backgroundImage = `linear-gradient(180deg, rgba(33, 23, 26, 0.12), rgba(33, 23, 26, 0.7)), url("${theme.image}")`;
  builderPreview.dataset.theme = selectedTheme;
  builderPreview.dataset.fontStyle = fontStyle;
  builderPreview.dataset.revealStyle = revealStyle;
  document.querySelector("[data-preview-title]").textContent = title;
  document.querySelector("[data-preview-message]").textContent = message;
  document.querySelector("[data-preview-recipient]").textContent = recipient;
  document.querySelector("[data-preview-occasion]").textContent = occasion;
  document.querySelector("[data-preview-song]").textContent = normalizeSongLabel(song);
  document.querySelector("[data-preview-countdown]").textContent = formatBuilderDate(date);

  const timelineContainer = document.querySelector("[data-preview-timeline]");
  if (timelineContainer) {
    timelineContainer.innerHTML = "";
    getTimelineItems().forEach((item) => {
      const line = document.createElement("p");
      line.textContent = item;
      timelineContainer.appendChild(line);
    });
  }

  builderThemeCards.forEach((card) => {
    const input = card.querySelector("input");
    card.classList.toggle("active", input?.value === selectedTheme);
  });

  updateSectionVisibility();
}

function setDefaultBuilderDate() {
  const input = builderForm?.querySelector('[data-builder-field="date"]');
  if (!input || input.value) return;

  const date = new Date();
  date.setDate(date.getDate() + 7);
  input.value = date.toISOString().slice(0, 10);
}

function collectPayload(isPublished = false) {
  const slug = makeSlug(getBuilderValue("slug") || getBuilderValue("recipient"));

  return {
    slug,
    title: getBuilderValue("title"),
    recipient: getBuilderValue("recipient"),
    occasion: getBuilderValue("occasion"),
    message: getBuilderValue("message"),
    song_url: getBuilderValue("song"),
    countdown_date: getBuilderValue("date") || null,
    theme: getSelectedBuilderTheme(),
    font_style: getBuilderValue("fontStyle"),
    reveal_style: getBuilderValue("revealStyle"),
    privacy: getBuilderValue("privacy"),
    timeline: getTimelineItems(),
    enabled_sections: {
      song: getToggleState("song"),
      photos: getToggleState("photos"),
      countdown: getToggleState("countdown"),
      timeline: getToggleState("timeline"),
    },
    photo_urls: [],
    is_published: isPublished,
    published_at: isPublished ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}

async function savePage(isPublished = false) {
  const payload = collectPayload(isPublished);
  const publicUrl = new URL(`page.html?slug=${encodeURIComponent(payload.slug)}`, window.location.href).href;

  if (!activeUser || !supabaseClient) {
    localStorage.setItem("luvtale-local-draft", JSON.stringify(payload));
    localStorage.setItem(`luvtale-local-page-${payload.slug}`, JSON.stringify(payload));
    if (publishLink) publishLink.textContent = publicUrl;
    if (publishResult) publishResult.hidden = false;
    setStatus("تم الحفظ كتجربة محلية. سجّل الدخول لحفظها في Supabase.");
    return;
  }

  const { error } = await supabaseClient.from("luvtale_pages").upsert(
    {
      ...payload,
      user_id: activeUser.id,
    },
    { onConflict: "user_id,slug" }
  );

  if (error) {
    setStatus(error.message, true);
    return;
  }

  if (publishLink) publishLink.textContent = publicUrl;
  if (publishResult) publishResult.hidden = false;
  setStatus(isPublished ? "تم نشر الصفحة وحفظها في Supabase." : "تم حفظ المسودة في Supabase.");
}

async function hydrateSession() {
  if (!supabaseClient) {
    setStatus("Supabase غير متاح. يمكنك استخدام التجربة المحلية فقط.", true);
    return;
  }

  const { data } = await supabaseClient.auth.getSession();
  activeUser = data.session?.user || null;

  if (activeUser) {
    sessionLabel.textContent = activeUser.email || "مسجل الدخول";
    authLink.textContent = "الحساب متصل";
    authLink.removeAttribute("href");
  }
}

builderForm?.addEventListener("input", updateBuilderPreview);
builderForm?.addEventListener("change", updateBuilderPreview);
sectionToggles.forEach((toggle) => toggle.addEventListener("change", updateBuilderPreview));

builderPreview?.addEventListener("pointermove", (event) => {
  const rect = builderPreview.getBoundingClientRect();
  const x = `${((event.clientX - rect.left) / rect.width - 0.5) * 18}px`;
  const y = `${((event.clientY - rect.top) / rect.height - 0.5) * 18}px`;
  builderPreview.style.setProperty("--pointer-x", x);
  builderPreview.style.setProperty("--pointer-y", y);
});

builderPreview?.addEventListener("pointerleave", () => {
  builderPreview.style.setProperty("--pointer-x", "0px");
  builderPreview.style.setProperty("--pointer-y", "0px");
});

builderPhotosInput?.addEventListener("change", () => {
  builderPhotoUrls.forEach((url) => URL.revokeObjectURL(url));
  builderPhotoUrls = Array.from(builderPhotosInput.files || [])
    .slice(0, 3)
    .map((file) => URL.createObjectURL(file));
  updateBuilderPhotos();
});

saveDraftButton?.addEventListener("click", () => savePage(false));
publishButton?.addEventListener("click", () => savePage(true));

setDefaultBuilderDate();
updateBuilderPreview();
hydrateSession();
