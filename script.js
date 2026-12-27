/* ═══════════════════════════════════════════════════════════
   Sunny Harbor Guest House — Interactive Timeline & UI Logic
   Vanilla ES6+, zero external dependencies, prefers-reduced-motion aware.
   ═══════════════════════════════════════════════════════════ */

document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Trigger subtle hero image settle
  const heroSection = document.getElementById("top");
  if (heroSection && !prefersReducedMotion) {
    requestAnimationFrame(() => heroSection.classList.add("is-ready"));
  }

  initMobileMenu();
  initScrollReveals(prefersReducedMotion);
  initCounters(prefersReducedMotion);
  initDaylightTimeline(prefersReducedMotion);
  initGalleryLightbox();
  initBookingForm();
});

/* ── 1. Mobile Slide-in Drawer ──────────────────────────── */
function initMobileMenu() {
  const toggleBtn = document.getElementById("menuToggle");
  const closeBtn = document.getElementById("drawerClose");
  const drawer = document.getElementById("mobileDrawer");
  const backdrop = document.getElementById("mobileBackdrop");
  const drawerLinks = drawer ? drawer.querySelectorAll("a") : [];

  if (!toggleBtn || !drawer || !backdrop) return;

  let lastFocused = null;

  const openMenu = () => {
    lastFocused = document.activeElement;
    backdrop.hidden = false;
    drawer.setAttribute("aria-hidden", "false");
    toggleBtn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";

    requestAnimationFrame(() => {
      backdrop.classList.add("is-open");
      drawer.classList.add("is-open");
      closeBtn?.focus();
    });
  };

  const closeMenu = () => {
    backdrop.classList.remove("is-open");
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    toggleBtn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";

    setTimeout(() => {
      backdrop.hidden = true;
    }, 420);

    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  };

  toggleBtn.addEventListener("click", openMenu);
  closeBtn?.addEventListener("click", closeMenu);
  backdrop.addEventListener("click", closeMenu);
  drawerLinks.forEach((link) => link.addEventListener("click", closeMenu));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && drawer.classList.contains("is-open")) {
      closeMenu();
    }
  });
}

/* ── 2. Scroll-Triggered Reveals (IntersectionObserver) ─── */
function initScrollReveals(prefersReducedMotion) {
  const elements = document.querySelectorAll(".reveal");
  if (!elements.length) return;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    elements.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
  );

  elements.forEach((el) => observer.observe(el));
}

/* ── 3. Animated Stat Counters in About Section ─────────── */
function initCounters(prefersReducedMotion) {
  const counters = document.querySelectorAll(".stat-number[data-count]");
  const statsContainer = document.getElementById("statsSection");
  if (!counters.length || !statsContainer) return;

  const setFinalValues = () => {
    counters.forEach((counter) => {
      const target = Number(counter.dataset.count || 0);
      const suffix = counter.dataset.suffix || "";
      counter.textContent = `${target}${suffix}`;
    });
  };

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    setFinalValues();
    return;
  }

  const animateCounter = (el) => {
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || "";
    const duration = 1200;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic curve for calm arrival
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * target);
      el.textContent = `${current}${suffix}`;

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  };

  let triggered = false;
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !triggered) {
          triggered = true;
          counters.forEach(animateCounter);
          obs.disconnect();
        }
      });
    },
    { threshold: 0.35 }
  );

  observer.observe(statsContainer);
}

/* ── 4. Signature Interaction: Daylight Color Shift ─────── */
function initDaylightTimeline() {
  const header = document.getElementById("siteHeader");
  const activeTimeEl = document.getElementById("activeTimeLabel");
  const activeChapterEl = document.getElementById("activeChapterName");
  const dayRail = document.getElementById("dayRail");
  const railStops = document.querySelectorAll(".rail-stop");
  const navLinks = document.querySelectorAll(".nav-link");
  const chapters = Array.from(document.querySelectorAll(".day-chapter"));
  const root = document.documentElement;

  if (!chapters.length) return;

  // Color temperature keyframes from morning peach -> coastal sand -> sunset apricot
  const daylightStops = [
    { pos: 0.0, bg: [248, 239, 229], surface: [253, 249, 244], accent: [31, 87, 84] },   // 07:00 Morning peach linen
    { pos: 0.28, bg: [245, 239, 230], surface: [252, 248, 242], accent: [42, 111, 107] }, // 10:00 Coastal sand
    { pos: 0.52, bg: [247, 243, 236], surface: [255, 253, 249], accent: [35, 94, 91] },   // 13:30 Sunlit midday
    { pos: 0.74, bg: [245, 233, 221], surface: [253, 247, 240], accent: [184, 88, 56] },  // 16:30 Golden hour
    { pos: 1.0, bg: [238, 216, 200], surface: [249, 239, 230], accent: [168, 74, 44] }    // 19:00 Sunset apricot
  ];

  const lerp = (a, b, t) => Math.round(a + (b - a) * t);

  const samplePalette = (progress) => {
    const clamped = Math.max(0, Math.min(1, progress));
    let start = daylightStops[0];
    let end = daylightStops[daylightStops.length - 1];

    for (let i = 0; i < daylightStops.length - 1; i++) {
      if (clamped >= daylightStops[i].pos && clamped <= daylightStops[i + 1].pos) {
        start = daylightStops[i];
        end = daylightStops[i + 1];
        break;
      }
    }

    const span = end.pos - start.pos || 1;
    const localT = (clamped - start.pos) / span;

    const bg = start.bg.map((v, i) => lerp(v, end.bg[i], localT));
    const surface = start.surface.map((v, i) => lerp(v, end.surface[i], localT));
    const accent = start.accent.map((v, i) => lerp(v, end.accent[i], localT));

    return { bg, surface, accent };
  };

  let ticking = false;

  const updateDaylight = () => {
    const scrollY = window.scrollY;
    const docHeight = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const totalProgress = Math.max(0, Math.min(1, scrollY / docHeight));

    // Update fixed daylight rail sun position
    root.style.setProperty("--sun-progress", totalProgress.toFixed(4));

    // Map light-section span (from #about to #booking) to ambient daylight temperature
    const bookingEl = document.getElementById("booking");
    const aboutEl = document.getElementById("about");
    if (aboutEl && bookingEl) {
      const startY = aboutEl.offsetTop - window.innerHeight * 0.4;
      const endY = bookingEl.offsetTop - window.innerHeight * 0.55;
      const lightProgress = (scrollY - startY) / Math.max(endY - startY, 1);
      const { bg, surface, accent } = samplePalette(lightProgress);

      root.style.setProperty("--day-bg", `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`);
      root.style.setProperty("--day-surface", `rgb(${surface[0]}, ${surface[1]}, ${surface[2]})`);
      root.style.setProperty("--day-accent", `rgb(${accent[0]}, ${accent[1]}, ${accent[2]})`);
    }

    // Determine currently active chapter near upper-third of viewport
    const markerY = scrollY + window.innerHeight * 0.34;
    let activeChapter = chapters[0];

    for (const chapter of chapters) {
      if (chapter.offsetTop <= markerY) {
        activeChapter = chapter;
      }
    }

    const activeId = activeChapter.id;
    const activeTime = activeChapter.dataset.time || "06:30";
    const activeName = activeChapter.dataset.chapter || "Рассвет";
    const activeTheme = activeChapter.dataset.theme || "light";

    if (activeTimeEl) activeTimeEl.textContent = activeTime;
    if (activeChapterEl) activeChapterEl.textContent = activeName;

    // Header adaptive appearance on scroll
    if (header) {
      if (scrollY < 80 && activeId === "top") {
        header.dataset.headerTheme = "hero";
      } else if (activeTheme === "dark") {
        header.dataset.headerTheme = "dark";
      } else {
        header.dataset.headerTheme = "light";
      }
    }

    // Adapt daylight rail contrast over the dark indigo booking section
    if (dayRail) {
      dayRail.classList.toggle("is-dark", activeTheme === "dark" || activeId === "top");
    }

    // Highlight active stop on right rail
    railStops.forEach((stop) => {
      stop.classList.toggle("is-active", stop.dataset.target === activeId);
    });

    // Highlight active link in top navigation
    navLinks.forEach((link) => {
      const href = link.getAttribute("href");
      link.classList.toggle("is-active", href === `#${activeId}`);
    });

    ticking = false;
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateDaylight);
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  updateDaylight();
}

/* ── 5. Accessible Gallery Lightbox ─────────────────────── */
function initGalleryLightbox() {
  const items = Array.from(document.querySelectorAll(".gallery-item"));
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxCounter = document.getElementById("lightboxCounter");
  const closeBtn = document.getElementById("lightboxClose");
  const backdrop = document.getElementById("lightboxBackdrop");
  const prevBtn = document.getElementById("lightboxPrev");
  const nextBtn = document.getElementById("lightboxNext");

  if (!items.length || !lightbox || !lightboxImg) return;

  const slides = items.map((item) => {
    const img = item.querySelector("img");
    return {
      src: img ? img.currentSrc || img.src : "",
      alt: img ? img.alt : "",
      caption: item.dataset.caption || (img ? img.alt : "")
    };
  });

  let currentIndex = 0;
  let lastTrigger = null;

  const pad = (n) => String(n).padStart(2, "0");

  const renderSlide = (index) => {
    currentIndex = (index + slides.length) % slides.length;
    const slide = slides[currentIndex];
    lightboxImg.src = slide.src;
    lightboxImg.alt = slide.alt;
    if (lightboxCaption) lightboxCaption.textContent = slide.caption;
    if (lightboxCounter) lightboxCounter.textContent = `${pad(currentIndex + 1)} / ${pad(slides.length)}`;
  };

  const openLightbox = (index, trigger) => {
    lastTrigger = trigger;
    renderSlide(index);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    closeBtn?.focus();
  };

  const closeLightbox = () => {
    lightbox.hidden = true;
    document.body.style.overflow = "";
    lightboxImg.src = "";
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  };

  items.forEach((item, index) => {
    item.addEventListener("click", () => openLightbox(index, item));
  });

  closeBtn?.addEventListener("click", closeLightbox);
  backdrop?.addEventListener("click", closeLightbox);
  prevBtn?.addEventListener("click", () => renderSlide(currentIndex - 1));
  nextBtn?.addEventListener("click", () => renderSlide(currentIndex + 1));

  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") renderSlide(currentIndex - 1);
    if (event.key === "ArrowRight") renderSlide(currentIndex + 1);

    // Keep keyboard Tab focus trapped inside the active lightbox controls
    if (event.key === "Tab") {
      const focusable = [closeBtn, prevBtn, nextBtn].filter(Boolean);
      if (!focusable.length) return;
      const idx = focusable.indexOf(document.activeElement);
      if (event.shiftKey) {
        if (idx <= 0) {
          event.preventDefault();
          focusable[focusable.length - 1].focus();
        }
      } else if (idx === focusable.length - 1 || idx === -1) {
        event.preventDefault();
        focusable[0].focus();
      }
    }
  });
}

/* ── 6. Booking Form: Room Sync, Estimate & Validation ──── */
function initBookingForm() {
  const form = document.getElementById("bookingForm");
  const successBox = document.getElementById("bookingSuccess");
  const newBookingBtn = document.getElementById("newBookingBtn");

  const nameInput = document.getElementById("guestName");
  const phoneInput = document.getElementById("guestPhone");
  const checkInInput = document.getElementById("checkIn");
  const checkOutInput = document.getElementById("checkOut");
  const roomSelect = document.getElementById("roomSelect");
  const guestsSelect = document.getElementById("guestsCount");

  const estimateDetail = document.getElementById("estimateDetail");
  const estimateTotal = document.getElementById("estimateTotal");

  if (!form || !checkInInput || !checkOutInput || !roomSelect) return;

  // Parse YYYY-MM-DD strictly in local time (prevents UTC offset off-by-one bugs)
  const parseIsoDate = (iso) => {
    if (!iso) return null;
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  };

  // Format Date as YYYY-MM-DD in local time
  const toIsoDate = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const addDays = (date, days) => {
    const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    copy.setDate(copy.getDate() + days);
    return copy;
  };

  // Russian plural helper for "ночь / ночи / ночей"
  const pluralNights = (n) => {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return `${n} ночь`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} ночи`;
    return `${n} ночей`;
  };

  const formatRub = (amount) => `${new Intl.NumberFormat("ru-RU").format(amount)} ₽`;

  const formatReadableDate = (iso) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long"
    });
  };

  // Pre-fill default check-in (+7 days) and check-out (+10 days)
  const today = new Date();
  const minCheckIn = toIsoDate(today);
  const defaultIn = addDays(today, 7);
  const defaultOut = addDays(today, 10);

  checkInInput.min = minCheckIn;
  checkInInput.value = toIsoDate(defaultIn);
  checkOutInput.min = toIsoDate(addDays(today, 1));
  checkOutInput.value = toIsoDate(defaultOut);

  // Calculate and display live booking price estimate
  const updateEstimate = () => {
    const selectedOption = roomSelect.options[roomSelect.selectedIndex];
    const rate = Number(selectedOption?.dataset.rate || 0);
    const inDate = parseIsoDate(checkInInput.value);
    const outDate = parseIsoDate(checkOutInput.value);
    const guestLabel = guestsSelect?.options[guestsSelect.selectedIndex]?.textContent || "2 гостя";

    if (!inDate || !outDate || outDate <= inDate) {
      if (estimateDetail) estimateDetail.textContent = "Выберите корректные даты заезда и выезда";
      if (estimateTotal) estimateTotal.textContent = "—";
      return 0;
    }

    const nights = Math.round((outDate - inDate) / (1000 * 60 * 60 * 24));
    const total = nights * rate;

    if (estimateDetail) estimateDetail.textContent = `${pluralNights(nights)} · ${guestLabel} · завтрак включён`;
    if (estimateTotal) estimateTotal.textContent = formatRub(total);
    return nights;
  };

  // Pre-select room from any room card CTA and scroll smoothly to booking
  document.querySelectorAll(".js-select-room").forEach((btn) => {
    btn.addEventListener("click", () => {
      const roomKey = btn.dataset.room;
      if (roomKey && roomSelect) {
        roomSelect.value = roomKey;
        updateEstimate();
      }
      if (successBox && !successBox.hidden) {
        successBox.hidden = true;
        form.hidden = false;
      }
      document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => nameInput?.focus({ preventScroll: true }), 550);
    });
  });

  // Gentle Russian phone formatting helper (allows clearing cleanly)
  phoneInput?.addEventListener("input", (event) => {
    const raw = phoneInput.value;
    if (event.inputType === "deleteContentBackward" && raw.length <= 3) {
      phoneInput.value = "";
      return;
    }
    const digits = raw.replace(/\D/g, "");
    if (!digits) {
      phoneInput.value = "";
      return;
    }

    let normalized = digits;
    if (normalized.startsWith("8")) normalized = "7" + normalized.slice(1);
    if (!normalized.startsWith("7")) normalized = "7" + normalized;
    normalized = normalized.slice(0, 11);

    let formatted = "+7";
    if (normalized.length > 1) formatted += ` (${normalized.slice(1, 4)}`;
    if (normalized.length >= 4) formatted += ")";
    if (normalized.length > 4) formatted += ` ${normalized.slice(4, 7)}`;
    if (normalized.length > 7) formatted += `-${normalized.slice(7, 9)}`;
    if (normalized.length > 9) formatted += `-${normalized.slice(9, 11)}`;

    phoneInput.value = formatted;
  });

  const setError = (input, errorId, message) => {
    const errorEl = document.getElementById(errorId);
    if (!input || !errorEl) return;
    if (message) {
      input.setAttribute("aria-invalid", "true");
      errorEl.textContent = message;
    } else {
      input.removeAttribute("aria-invalid");
      errorEl.textContent = "";
    }
  };

  const validateField = (fieldName) => {
    if (fieldName === "name" && nameInput) {
      const val = nameInput.value.trim();
      if (val.length < 2) {
        setError(nameInput, "errorName", "Пожалуйста, укажите ваше имя (минимум 2 буквы).");
        return false;
      }
      setError(nameInput, "errorName", "");
      return true;
    }

    if (fieldName === "phone" && phoneInput) {
      const digits = phoneInput.value.replace(/\D/g, "");
      if (digits.length < 11) {
        setError(phoneInput, "errorPhone", "Введите номер полностью, например +7 (918) 462-17-40.");
        return false;
      }
      setError(phoneInput, "errorPhone", "");
      return true;
    }

    if (fieldName === "checkIn") {
      if (!checkInInput.value) {
        setError(checkInInput, "errorCheckIn", "Укажите дату заезда.");
        return false;
      }
      if (checkInInput.value < minCheckIn) {
        setError(checkInInput, "errorCheckIn", "Дата заезда не может быть в прошлом.");
        return false;
      }
      setError(checkInInput, "errorCheckIn", "");
      return true;
    }

    if (fieldName === "checkOut") {
      if (!checkOutInput.value) {
        setError(checkOutInput, "errorCheckOut", "Укажите дату выезда.");
        return false;
      }
      if (checkInInput.value && checkOutInput.value <= checkInInput.value) {
        setError(checkOutInput, "errorCheckOut", "Выезд должен быть позже даты заезда.");
        return false;
      }
      setError(checkOutInput, "errorCheckOut", "");
      return true;
    }

    return true;
  };

  // Clear inline errors dynamically as user updates inputs
  nameInput?.addEventListener("input", () => validateField("name"));
  phoneInput?.addEventListener("blur", () => validateField("phone"));

  checkInInput.addEventListener("change", () => {
    const parsedIn = parseIsoDate(checkInInput.value);
    if (parsedIn) {
      const nextDay = addDays(parsedIn, 1);
      checkOutInput.min = toIsoDate(nextDay);
      if (checkOutInput.value <= checkInInput.value) {
        checkOutInput.value = toIsoDate(addDays(parsedIn, 2));
      }
    }
    validateField("checkIn");
    validateField("checkOut");
    updateEstimate();
  });

  checkOutInput.addEventListener("change", () => {
    validateField("checkOut");
    updateEstimate();
  });

  const updateGuestHint = () => {
    const guests = Number(guestsSelect?.value || 2);
    const room = roomSelect.value;
    const errorEl = document.getElementById("errorGuests");
    if (!errorEl) return;
    if (guests >= 4 && room !== "family") {
      errorEl.textContent = "Для 4+ гостей удобнее «Семейный» номер или два номера — уточним при звонке.";
    } else {
      errorEl.textContent = "";
    }
  };

  roomSelect.addEventListener("change", () => {
    updateGuestHint();
    updateEstimate();
  });
  guestsSelect?.addEventListener("change", () => {
    updateGuestHint();
    updateEstimate();
  });

  // Initial estimate calculation
  updateEstimate();

  // Handle form submission
  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const validName = validateField("name");
    const validPhone = validateField("phone");
    const validIn = validateField("checkIn");
    const validOut = validateField("checkOut");

    if (!validName || !validPhone || !validIn || !validOut) {
      const firstInvalid = form.querySelector('[aria-invalid="true"]');
      firstInvalid?.focus();
      return;
    }

    const nights = updateEstimate();
    const selectedOption = roomSelect.options[roomSelect.selectedIndex];
    const roomLabel = selectedOption ? selectedOption.textContent.split("—")[0].trim() : "Номер";
    const rate = Number(selectedOption?.dataset.rate || 0);
    const total = formatRub(nights * rate);
    const refNumber = `SG-${Math.floor(1000 + Math.random() * 9000)}`;

    const codeEl = document.getElementById("bookingCode");
    const summaryText = document.getElementById("bookingSummaryText");
    const summaryMeta = document.getElementById("bookingSummaryMeta");

    if (codeEl) codeEl.textContent = `Заявка № ${refNumber}`;
    if (summaryText) {
      summaryText.textContent = `Спасибо, ${nameInput.value.trim()}! Мы получили заявку и перезвоним по номеру ${phoneInput.value.trim()} в течение 15 минут.`;
    }
    if (summaryMeta) {
      summaryMeta.innerHTML = "";
      const rows = [
        ["Номер", roomLabel],
        ["Даты", `${formatReadableDate(checkInInput.value)} — ${formatReadableDate(checkOutInput.value)}`],
        ["Срок", pluralNights(nights)],
        ["Гости", guestsSelect?.options[guestsSelect.selectedIndex]?.textContent || "2 гостя"],
        ["Итого (ориент.)", total]
      ];
      rows.forEach(([label, val]) => {
        const row = document.createElement("div");
        const k = document.createElement("span");
        const v = document.createElement("strong");
        k.textContent = label;
        v.textContent = val;
        row.append(k, v);
        summaryMeta.appendChild(row);
      });
    }

    form.hidden = true;
    if (successBox) {
      successBox.hidden = false;
      successBox.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });

  // Reset back to editable form
  newBookingBtn?.addEventListener("click", () => {
    if (successBox) successBox.hidden = true;
    form.hidden = false;
    nameInput?.focus();
  });
}
