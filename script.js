const navToggle = document.querySelector("[data-nav-toggle]");
const nav = document.querySelector("[data-nav]");
const header = document.querySelector("[data-header]");
const previewScreen = document.querySelector("[data-preview-screen]");
const previewButtons = document.querySelectorAll("[data-preview]");
const countdown = document.querySelector("[data-countdown]");
const revealItems = document.querySelectorAll("[data-reveal]");
const navLinks = document.querySelectorAll(".site-nav a[href^='#']");
const magneticButtons = document.querySelectorAll(".magnetic");
const heroVisual = document.querySelector(".hero-visual");
const mainPhone = document.querySelector(".main-phone");
const faqItems = document.querySelectorAll(".faq-list details");
const builderForm = document.querySelector("[data-builder-form]");
const builderThemeCards = document.querySelectorAll(".builder-theme-card");
const builderPreview = document.querySelector("[data-builder-preview]");
const builderFields = document.querySelectorAll("[data-builder-field]");
const timelineInputs = document.querySelectorAll("[data-timeline-item]");
const builderPhotosInput = document.querySelector("[data-builder-photos]");
const publishButton = document.querySelector("[data-publish-button]");
const publishResult = document.querySelector("[data-publish-result]");
const publishLink = document.querySelector("[data-publish-link]");

const previewContent = {
  romance: {
    title: "رومانسية ناعمة",
    line: "للشخص الذي يشبه البيت",
    message: "صنعت هذه الصفحة الصغيرة لأن بعض المشاعر تحتاج أكثر من رسالة عادية.",
  },
  birthday: {
    title: "وهج الميلاد",
    line: "صفحة كاملة ليومك المفضل",
    message: "صور، أغنية، عدّاد، وتفاصيل صغيرة مجمعة في مفاجأة ميلاد واحدة.",
  },
  letter: {
    title: "رسالة ليلية",
    line: "للكلمات التي تشعر أنها خاصة",
    message: "صفحة هادئة فيها أغنية، رسالة، والأجزاء التي تستحق أن تبقى من الحكاية.",
  },
};

const previewKeys = Object.keys(previewContent);
let activePreviewIndex = 0;
let previewTimer;
let builderPhotoUrls = [];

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

function closeNav() {
  document.body.classList.remove("nav-open");
  navToggle?.setAttribute("aria-expanded", "false");
}

function setPreview(key) {
  const content = previewContent[key];

  if (!previewScreen || !content) {
    return;
  }

  previewButtons.forEach((item) => item.classList.toggle("active", item.dataset.preview === key));
  previewScreen.classList.add("is-changing");
  previewScreen.classList.remove("birthday", "letter");

  if (key !== "romance") {
    previewScreen.classList.add(key);
  }

  window.setTimeout(() => {
    previewScreen.querySelector(".preview-hero span").textContent = content.title;
    previewScreen.querySelector(".preview-hero strong").textContent = content.line;
    previewScreen.querySelector(".preview-message").textContent = content.message;
    previewScreen.classList.remove("is-changing");
  }, 120);
}

function startPreviewRotation() {
  window.clearInterval(previewTimer);
  previewTimer = window.setInterval(() => {
    activePreviewIndex = (activePreviewIndex + 1) % previewKeys.length;
    setPreview(previewKeys[activePreviewIndex]);
  }, 4200);
}

function updateCountdown() {
  if (!countdown) {
    return;
  }

  const target = new Date();
  target.setDate(target.getDate() + 3);
  target.setHours(20, 30, 0, 0);

  const diff = Math.max(target.getTime() - Date.now(), 0);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);

  countdown.textContent = `${days.toString().padStart(2, "0")} أيام ${hours
    .toString()
    .padStart(2, "0")} ساعة ${minutes.toString().padStart(2, "0")} دقيقة`;
}

function getBuilderValue(name) {
  return builderForm?.querySelector(`[data-builder-field="${name}"]`)?.value.trim() || "";
}

function getSelectedBuilderTheme() {
  return builderForm?.querySelector('input[name="theme"]:checked')?.value || "velvet";
}

function formatBuilderDate(value) {
  if (!value) {
    return "اختر تاريخا";
  }

  const target = new Date(`${value}T23:59:59`);
  const diff = target.getTime() - Date.now();

  if (Number.isNaN(target.getTime())) {
    return "اختر تاريخا";
  }

  if (diff <= 0) {
    return "اليوم هو الموعد";
  }

  const days = Math.ceil(diff / 86400000);
  return days === 1 ? "باقي يوم واحد" : `باقي ${days} يوم`;
}

function normalizeSongLabel(value) {
  if (!value) {
    return "أضف رابط الأغنية";
  }

  try {
    const url = new URL(value);
    return url.hostname.replace("www.", "");
  } catch {
    return value.slice(0, 28);
  }
}

function makeSlug(value) {
  const map = {
    ا: "a",
    أ: "a",
    إ: "i",
    آ: "a",
    ب: "b",
    ت: "t",
    ث: "th",
    ج: "j",
    ح: "h",
    خ: "kh",
    د: "d",
    ذ: "th",
    ر: "r",
    ز: "z",
    س: "s",
    ش: "sh",
    ص: "s",
    ض: "d",
    ط: "t",
    ظ: "z",
    ع: "a",
    غ: "gh",
    ف: "f",
    ق: "q",
    ك: "k",
    ل: "l",
    م: "m",
    ن: "n",
    ه: "h",
    و: "w",
    ي: "y",
    ى: "a",
    ة: "h",
  };

  const slug = [...value]
    .map((char) => map[char] || char)
    .join("")
    .normalize("NFKD")
    .replace(/[\u064B-\u065F]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return slug || "story";
}

function updateBuilderPhotos() {
  const container = document.querySelector("[data-preview-photos]");

  if (!container) {
    return;
  }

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

function updateBuilderPreview() {
  if (!builderPreview) {
    return;
  }

  const selectedTheme = getSelectedBuilderTheme();
  const theme = builderThemes[selectedTheme] || builderThemes.velvet;
  const title = getBuilderValue("title") || "كل يوم معك حكاية";
  const message = getBuilderValue("message") || "اكتب رسالتك هنا";
  const recipient = getBuilderValue("recipient") || "شخص مميز";
  const occasion = getBuilderValue("occasion") || theme.occasion;
  const song = getBuilderValue("song");
  const date = getBuilderValue("date");

  builderPreview.style.backgroundImage = `linear-gradient(180deg, rgba(33, 23, 26, 0.14), rgba(33, 23, 26, 0.68)), url("${theme.image}")`;
  builderPreview.dataset.theme = selectedTheme;
  document.querySelector("[data-preview-title]").textContent = title;
  document.querySelector("[data-preview-message]").textContent = message;
  document.querySelector("[data-preview-recipient]").textContent = recipient;
  document.querySelector("[data-preview-occasion]").textContent = occasion;
  document.querySelector("[data-preview-song]").textContent = normalizeSongLabel(song);
  document.querySelector("[data-preview-countdown]").textContent = formatBuilderDate(date);

  const timelineContainer = document.querySelector("[data-preview-timeline]");
  const items = Array.from(timelineInputs)
    .map((input) => input.value.trim())
    .filter(Boolean);

  if (timelineContainer) {
    timelineContainer.innerHTML = "";
    items.forEach((item) => {
      const line = document.createElement("p");
      line.textContent = item;
      timelineContainer.appendChild(line);
    });
  }

  builderThemeCards.forEach((card) => {
    const input = card.querySelector("input");
    card.classList.toggle("active", input?.value === selectedTheme);
  });
}

function setDefaultBuilderDate() {
  const input = builderForm?.querySelector('[data-builder-field="date"]');

  if (!input || input.value) {
    return;
  }

  const date = new Date();
  date.setDate(date.getDate() + 7);
  input.value = date.toISOString().slice(0, 10);
}

function publishMockPage() {
  if (!publishResult || !publishLink) {
    return;
  }

  const recipient = getBuilderValue("recipient") || "story";
  const year = new Date().getFullYear();
  publishLink.textContent = `https://luvtale.co/${makeSlug(recipient)}-${year}`;
  publishResult.hidden = false;
}

navToggle?.addEventListener("click", () => {
  const isOpen = document.body.classList.toggle("nav-open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

nav?.addEventListener("click", (event) => {
  if (event.target instanceof HTMLAnchorElement) {
    closeNav();
  }
});

previewButtons.forEach((button, index) => {
  button.addEventListener("click", () => {
    activePreviewIndex = index;
    setPreview(button.dataset.preview);
    startPreviewRotation();
  });
});

builderForm?.addEventListener("input", updateBuilderPreview);
builderForm?.addEventListener("change", updateBuilderPreview);

builderPhotosInput?.addEventListener("change", () => {
  builderPhotoUrls.forEach((url) => URL.revokeObjectURL(url));
  builderPhotoUrls = Array.from(builderPhotosInput.files || [])
    .slice(0, 3)
    .map((file) => URL.createObjectURL(file));
  updateBuilderPhotos();
});

publishButton?.addEventListener("click", publishMockPage);

faqItems.forEach((item) => {
  item.addEventListener("toggle", () => {
    if (!item.open) {
      return;
    }

    faqItems.forEach((otherItem) => {
      if (otherItem !== item) {
        otherItem.removeAttribute("open");
      }
    });
  });
});

magneticButtons.forEach((button) => {
  button.addEventListener("pointermove", (event) => {
    const rect = button.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) * 0.12;
    const y = (event.clientY - rect.top - rect.height / 2) * 0.18;
    button.style.transform = `translate(${x}px, ${y}px)`;
  });

  button.addEventListener("pointerleave", () => {
    button.style.transform = "";
  });
});

heroVisual?.addEventListener("pointermove", (event) => {
  if (!mainPhone) {
    return;
  }

  const rect = heroVisual.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  mainPhone.style.transform = `rotate(${3 + x * 4}deg) rotateX(${-y * 4}deg) translateY(-4px)`;
});

heroVisual?.addEventListener("pointerleave", () => {
  if (mainPhone) {
    mainPhone.style.transform = "";
  }
});

window.addEventListener("scroll", () => {
  header?.classList.toggle("is-scrolled", window.scrollY > 24);
});

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.16 }
  );

  revealItems.forEach((item) => revealObserver.observe(item));

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        navLinks.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    },
    { rootMargin: "-42% 0px -48% 0px" }
  );

  document.querySelectorAll("section[id]").forEach((section) => sectionObserver.observe(section));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

updateCountdown();
window.setInterval(updateCountdown, 60000);
setDefaultBuilderDate();
updateBuilderPreview();
startPreviewRotation();
