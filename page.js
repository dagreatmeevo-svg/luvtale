const publicSupabase = window.createLuvtaleSupabase?.();
const publicPage = document.querySelector("[data-public-page]");
const publicEmpty = document.querySelector("[data-public-empty]");

const publicThemes = {
  velvet: "assets/themes/velvet-love-letter.png",
  friendship: "assets/themes/polaroid-friendship-picnic.png",
  gothic: "assets/themes/gothic-midnight-rose.png",
  ink: "assets/themes/ink-heart-noir.jpg",
  apology: "assets/themes/apology-rain-window.png",
  birthday: "assets/themes/birthday-aurora-glow.png",
  graduation: "assets/themes/golden-graduation-keepsake.png",
  cosmic: "assets/themes/cosmic-long-distance.png",
};

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value || "";
}

function formatCountdown(value) {
  if (!value) return "لا يوجد موعد محدد";
  const date = new Date(`${value}T23:59:59`);
  const diff = date.getTime() - Date.now();
  if (Number.isNaN(date.getTime())) return "لا يوجد موعد محدد";
  if (diff <= 0) return "اليوم هو الموعد";
  const days = Math.ceil(diff / 86400000);
  return days === 1 ? "باقي يوم واحد" : `باقي ${days} يوم`;
}

function normalizeSongLabel(value) {
  if (!value) return "لا توجد أغنية بعد";
  try {
    const url = new URL(value);
    return url.hostname.replace("www.", "");
  } catch {
    return value;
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

function showEmpty() {
  if (publicPage) publicPage.hidden = true;
  if (publicEmpty) publicEmpty.hidden = false;
}

function toggleSections(page) {
  const enabled = page.enabled_sections || {};
  ["occasion", "title", "message", "recipient", "song", "photos", "countdown", "timeline"].forEach((key) => {
    const section = document.querySelector(`[data-public-section="${key}"]`);
    if (section) section.hidden = enabled[key] === false;
  });
}

function renderPhotos(page) {
  const container = document.querySelector("[data-public-photos]");
  if (!container) return;
  const photos = Array.isArray(page.photo_urls) ? page.photo_urls : [];
  const positions = Array.isArray(page.photo_settings) ? page.photo_settings : [];
  const slots = Array.from(container.children);
  slots.forEach((slot, index) => {
    slot.innerHTML = "";
    if (photos[index]) {
      const image = document.createElement("img");
      image.src = photos[index];
      image.alt = "صورة من الصفحة";
      const position = positions[index] || { x: 50, y: 50 };
      image.style.objectPosition = `${position.x}% ${position.y}%`;
      slot.appendChild(image);
    }
  });
}

function renderTimeline(page) {
  const container = document.querySelector("[data-public-timeline]");
  if (!container) return;
  const items = Array.isArray(page.timeline) ? page.timeline : [];
  container.innerHTML = "";
  items.forEach((item) => {
    const line = document.createElement("p");
    line.textContent = item;
    container.appendChild(line);
  });
}

function renderPage(page) {
  if (Array.isArray(page.blocks)) {
    renderBlockPage(page);
    return;
  }

  const themeImage = publicThemes[page.theme] || publicThemes.velvet;
  document.body.style.backgroundImage = `linear-gradient(180deg, rgba(33, 23, 26, 0.18), rgba(33, 23, 26, 0.84)), url("${themeImage}")`;
  document.body.dataset.theme = page.theme || "velvet";
  document.body.dataset.fontStyle = page.font_style || "soft";
  document.body.dataset.colorPalette = page.color_palette || "rose";
  document.title = `${page.title || "Luvtale"} - Luvtale`;

  setText("[data-public-occasion]", page.occasion || "Luvtale");
  setText("[data-public-title]", page.title || "صفحة Luvtale");
  setText("[data-public-message]", page.message || "");
  setText("[data-public-recipient]", page.recipient || "شخص مميز");
  setText("[data-public-countdown]", formatCountdown(page.countdown_date));

  const song = document.querySelector("[data-public-song]");
  const player = document.querySelector("[data-public-song-player]");
  const embedUrl = getYouTubeEmbedUrl(page.song_url);
  if (song) {
    song.textContent = embedUrl ? "تشغيل داخل الصفحة" : normalizeSongLabel(page.song_url);
    song.hidden = Boolean(embedUrl);
    if (page.song_url) song.href = page.song_url;
  }
  if (player) {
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

  toggleSections(page);
  renderPhotos(page);
  renderTimeline(page);
}

function renderBlockPage(page) {
  const background = page.background || {};
  document.body.className = "published-body block-published-body";
  document.body.dataset.theme = page.theme || "velvet";
  document.title = `${page.title || "Luvtale"} - Luvtale`;
  applyBlockBackground(document.body, background);

  publicPage.hidden = false;
  publicPage.className = "published-block-page";
  applyBlockBackground(publicPage, background);
  publicPage.innerHTML = `
    <div class="published-brand">
      <a class="brand" href="index.html">
        <span class="brand-mark">L</span>
        <span>Luvtale</span>
      </a>
    </div>
    <div class="published-blocks" data-published-blocks></div>
  `;

  const container = document.querySelector("[data-published-blocks]");
  [...page.blocks]
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .forEach((block) => container.appendChild(renderPublicBlock(block)));
}

function applyBlockBackground(element, background = {}) {
  element.dataset.pattern = background.pattern || "none";
  element.dataset.animation = background.animation || "none";
  element.dataset.animationSpeed = background.animationSpeed || "slow";
  element.style.setProperty("--builder-bg-color", background.color || "#fffaf6");
  element.style.setProperty("--builder-bg-overlay", `${Number(background.overlayOpacity || 0) / 100}`);

  if (background.type === "gradient") {
    element.style.backgroundImage = background.gradient || "linear-gradient(135deg, #3b1420, #b24a5b)";
    element.style.backgroundColor = background.color || "#3b1420";
  } else if (background.image) {
    element.style.backgroundImage = `${background.gradient || "linear-gradient(180deg, rgba(33,23,26,.12), rgba(33,23,26,.7))"}, url("${background.image}")`;
    element.style.backgroundColor = background.color || "#3b1420";
  } else {
    element.style.backgroundImage = "none";
    element.style.backgroundColor = background.color || "#fffaf6";
  }
}

function renderPublicBlock(block) {
  const item = document.createElement("section");
  const content = block.content || {};
  const styles = block.styles || {};
  item.className = `page-block block-${block.type}`;
  item.dir = "rtl";

  if (styles.align) item.style.textAlign = styles.align;
  if (styles.color) item.style.color = styles.color;
  if (styles.fontFamily) item.style.fontFamily = `"${styles.fontFamily}", "Readex Pro", sans-serif`;
  if (styles.align) item.classList.add(`align-${styles.align}`);
  if (styles.lineHeight) item.style.lineHeight = mapLineHeight(styles.lineHeight);
  if (styles.letterSpacing) item.style.letterSpacing = mapLetterSpacing(styles.letterSpacing);

  if (block.type === "hero") {
    item.classList.add(`size-${styles.size || "large"}`, `weight-${styles.weight || "bold"}`);
    item.innerHTML = `<span class="block-eyebrow">${escapeHtml(content.eyebrow)}</span><h1>${escapeHtml(content.title)}</h1><p>${escapeHtml(content.text)}</p>`;
  } else if (block.type === "text") {
    item.classList.add(`text-${content.preset || "paragraph"}`, `size-${styles.size || "normal"}`, `weight-${styles.weight || "regular"}`);
    item.innerHTML = `<p>${escapeHtml(content.text).replace(/\n/g, "<br />")}</p>`;
  } else if (block.type === "image") {
    item.classList.add(`image-${styles.size || "medium"}`, `image-${styles.shape || "rounded"}`, `align-${styles.align || "center"}`);
    item.innerHTML = `<img src="${safeUrl(content.url)}" alt="${escapeHtml(content.alt || "")}" />`;
  } else if (block.type === "youtube") {
    const embed = getYouTubeEmbedUrl(content.url);
    item.classList.add(`media-${styles.size || "medium"}`);
    item.innerHTML = `<h2>${escapeHtml(content.caption || "فيديو يوتيوب")}</h2>${embed ? `<iframe src="${embed}" title="YouTube" loading="lazy" allowfullscreen></iframe>` : `<p>لا يوجد رابط يوتيوب صالح.</p>`}`;
  } else if (block.type === "gallery") {
    item.classList.add(`gallery-${styles.columns || "3"}`, `gap-${styles.gap || "normal"}`, `radius-${styles.radius || "soft"}`);
    item.innerHTML = (content.images || []).map((url) => `<img src="${safeUrl(url)}" alt="" />`).join("");
  } else if (block.type === "countdown") {
    item.classList.add(`countdown-${styles.variant || "premium"}`);
    item.innerHTML = `<span>${escapeHtml(content.label || "الموعد")}</span><strong>${formatCountdown(content.date)}</strong>`;
  } else if (block.type === "button") {
    item.classList.add(`button-${styles.variant || "filled"}`);
    item.style.textAlign = styles.align || "center";
    item.innerHTML = `<a href="${safeUrl(content.url)}" style="--button-color:${styles.color || "#b24a5b"}">${escapeHtml(content.text || "زر")}</a>`;
  } else if (block.type === "timeline") {
    item.innerHTML = `<div class="timeline-lines">${(content.items || []).map((line) => `<article><span>${escapeHtml(line.date || "")}</span><h3>${escapeHtml(line.title || "")}</h3><p>${escapeHtml(line.description || "")}</p></article>`).join("")}</div>`;
  } else if (block.type === "divider") {
    item.style.setProperty("--divider-color", styles.color || "rgba(255,255,255,.42)");
    item.style.setProperty("--divider-thickness", `${styles.thickness || 1}px`);
    item.classList.add(`divider-${styles.style || "solid"}`, `space-${styles.spacing || "normal"}`);
  } else if (block.type === "container") {
    item.style.background = styles.background || "rgba(255,255,255,.78)";
    item.style.color = styles.color || "#3b1420";
    item.classList.add(`pad-${styles.padding || "normal"}`, `radius-${styles.radius || "soft"}`, styles.border ? "has-border" : "");
    item.innerHTML = `<h2>${escapeHtml(content.title || "")}</h2><p>${escapeHtml(content.text || "").replace(/\n/g, "<br />")}</p>`;
  }

  return item;
}

function safeUrl(value) {
  return String(value || "").replace(/"/g, "%22");
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function mapLineHeight(value) {
  return { tight: "1.35", normal: "1.65", loose: "1.95" }[value] || "1.65";
}

function mapLetterSpacing(value) {
  return { tight: "-0.01em", normal: "0", wide: "0.04em" }[value] || "0";
}

document.addEventListener("pointermove", (event) => {
  if (document.body.dataset.theme !== "ink") return;
  const x = `${(event.clientX / window.innerWidth - 0.5) * 24}px`;
  const y = `${(event.clientY / window.innerHeight - 0.5) * 24}px`;
  document.body.style.setProperty("--pointer-x", x);
  document.body.style.setProperty("--pointer-y", y);
});

document.addEventListener("pointerleave", () => {
  document.body.style.setProperty("--pointer-x", "0px");
  document.body.style.setProperty("--pointer-y", "0px");
});

async function loadPublicPage() {
  const params = new URLSearchParams(window.location.search);
  const slug = params.get("slug");
  let page = null;

  if (slug && publicSupabase) {
    const { data } = await publicSupabase
      .from("luvtale_pages")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .eq("privacy", "public")
      .maybeSingle();
    page = data;
  }

  if (!page && slug) {
    const local = localStorage.getItem(`luvtale-local-page-${slug}`);
    if (local) page = JSON.parse(local);
  }

  if (!page) {
    const latest = localStorage.getItem("luvtale-local-draft");
    if (latest && !slug) page = JSON.parse(latest);
  }

  if (!page) {
    showEmpty();
    return;
  }

  renderPage(page);
}

loadPublicPage();
