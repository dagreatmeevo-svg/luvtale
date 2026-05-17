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
const photoSlots = document.querySelectorAll("[data-photo-index]");

let builderPhotoUrls = [];
let builderPhotoPositions = [];
let activePhotoDrag = null;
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

function getYouTubeEmbedUrl(value) {
  if (!value) return "";

  try {
    const url = new URL(value);
    let id = "";

    if (url.hostname.includes("youtu.be")) {
      id = url.pathname.split("/").filter(Boolean)[0] || "";
    } else if (url.searchParams.has("v")) {
      id = url.searchParams.get("v") || "";
    } else if (url.pathname.includes("/shorts/")) {
      id = url.pathname.split("/shorts/")[1]?.split("/")[0] || "";
    } else if (url.pathname.includes("/embed/")) {
      id = url.pathname.split("/embed/")[1]?.split("/")[0] || "";
    }

    return id ? `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1` : "";
  } catch {
    return "";
  }
}

function renderBuilderSong(value) {
  const label = document.querySelector("[data-preview-song]");
  const player = document.querySelector("[data-preview-song-player]");
  const embedUrl = getYouTubeEmbedUrl(value);

  if (label) label.textContent = embedUrl ? "تشغيل داخل الصفحة" : normalizeSongLabel(value);
  if (!player) return;

  player.innerHTML = "";
  player.hidden = !embedUrl;

  if (embedUrl) {
    const iframe = document.createElement("iframe");
    iframe.src = embedUrl;
    iframe.title = "YouTube music player";
    iframe.loading = "lazy";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    player.appendChild(iframe);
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

function getPhotoPosition(index) {
  return builderPhotoPositions[index] || { x: 50, y: 50 };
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
      const position = getPhotoPosition(index);
      image.style.objectPosition = `${position.x}% ${position.y}%`;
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
  const colorPalette = getBuilderValue("colorPalette") || "rose";
  const revealStyle = getBuilderValue("revealStyle");

  builderPreview.style.backgroundImage = `linear-gradient(180deg, rgba(33, 23, 26, 0.12), rgba(33, 23, 26, 0.7)), url("${theme.image}")`;
  builderPreview.dataset.theme = selectedTheme;
  builderPreview.dataset.fontStyle = fontStyle;
  builderPreview.dataset.colorPalette = colorPalette;
  builderPreview.dataset.revealStyle = revealStyle;
  document.querySelector("[data-preview-title]").textContent = title;
  document.querySelector("[data-preview-message]").textContent = message;
  document.querySelector("[data-preview-recipient]").textContent = recipient;
  document.querySelector("[data-preview-occasion]").textContent = occasion;
  renderBuilderSong(song);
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
    color_palette: getBuilderValue("colorPalette") || "rose",
    reveal_style: getBuilderValue("revealStyle"),
    privacy: getBuilderValue("privacy"),
    timeline: getTimelineItems(),
    enabled_sections: {
      occasion: getToggleState("occasion"),
      title: getToggleState("title"),
      message: getToggleState("message"),
      recipient: getToggleState("recipient"),
      song: getToggleState("song"),
      photos: getToggleState("photos"),
      countdown: getToggleState("countdown"),
      timeline: getToggleState("timeline"),
    },
    photo_urls: builderPhotoUrls,
    photo_settings: builderPhotoPositions,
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

function readImageFile(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => resolve(""));
    reader.readAsDataURL(file);
  });
}

builderPhotosInput?.addEventListener("change", async () => {
  const files = Array.from(builderPhotosInput.files || []).slice(0, 3);
  builderPhotoUrls = (await Promise.all(files.map(readImageFile))).filter(Boolean);
  builderPhotoPositions = builderPhotoUrls.map((_, index) => builderPhotoPositions[index] || { x: 50, y: 50 });
  updateBuilderPhotos();
});

photoSlots.forEach((slot) => {
  slot.addEventListener("pointerdown", (event) => {
    const index = Number(slot.dataset.photoIndex);
    if (!builderPhotoUrls[index]) return;
    activePhotoDrag = { index };
    slot.setPointerCapture(event.pointerId);
    slot.classList.add("is-dragging");
  });

  slot.addEventListener("pointermove", (event) => {
    if (!activePhotoDrag || activePhotoDrag.index !== Number(slot.dataset.photoIndex)) return;
    const rect = slot.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
    builderPhotoPositions[activePhotoDrag.index] = { x: Math.round(x), y: Math.round(y) };
    updateBuilderPhotos();
  });

  slot.addEventListener("pointerup", (event) => {
    slot.releasePointerCapture(event.pointerId);
    slot.classList.remove("is-dragging");
    activePhotoDrag = null;
  });

  slot.addEventListener("pointercancel", () => {
    slot.classList.remove("is-dragging");
    activePhotoDrag = null;
  });
});

saveDraftButton?.addEventListener("click", () => savePage(false));
publishButton?.addEventListener("click", () => savePage(true));

setDefaultBuilderDate();
updateBuilderPreview();
hydrateSession();
