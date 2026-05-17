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
