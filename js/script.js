document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  // ===== Animate On Scroll =====
  if (window.AOS) {
    AOS.init({ duration: 800, once: true, offset: 0, disable: reduceMotion });
  }

  // ===== Marquee (Swiper) =====
  if (window.Swiper) {
    const wrapper = document.querySelector(".marquee-swiper .swiper-wrapper");
    const items = Array.from(wrapper.children);

    // Wide screens par loop me gap na aaye, isliye slides duplicate
    for (let i = 0; i < 3; i++) {
      items.forEach((item) => {
        const copy = item.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        wrapper.appendChild(copy);
      });
    }

    new Swiper(".marquee-swiper", {
      slidesPerView: "auto",
      loop: true,
      speed: 4000,
      allowTouchMove: false,
      autoplay: reduceMotion
        ? false
        : { delay: 0, disableOnInteraction: false },
    });
  }

  // ===== Video autoplay fallback =====
  const video = document.querySelector(".hero-video");
  video.muted = true;
  video.play().catch(() => {
    document.addEventListener("touchstart", () => video.play(), { once: true });
  });
});

// ===== Why Choose Slider =====
document.addEventListener("DOMContentLoaded", () => {
  const el = document.querySelector(".why-swiper");
  if (!el || !window.Swiper) return;

  const desktop = window.matchMedia("(min-width: 768px)");
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  let slider;

  const common = {
    loop: false,
    speed: 700,
    autoplay: reduceMotion
      ? false
      : { delay: 3500, disableOnInteraction: false, pauseOnMouseEnter: true },
    navigation: { prevEl: ".why-prev", nextEl: ".why-next" },
  };

  // Desktop / tablet: fan design
  const fan = {
    ...common,
    effect: "creative",
    centeredSlides: true,
    grabCursor: true,
    slidesPerView: "auto",
    creativeEffect: {
      limitProgress: 2,
      prev: { translate: ["-52%", "3%", -1], rotate: [0, 0, -5] },
      next: { translate: ["52%", "3%", -1], rotate: [0, 0, 5] },
    },
  };

  // Mobile: simple swiper, ek time par ek card
  const simple = {
    ...common,
    effect: "slide",
    slidesPerView: 1,
    spaceBetween: 16,
  };

  const totalSlides = el.querySelectorAll(".swiper-slide").length;
  const dotsBox = document.querySelector(".why-dots");
  let dots = [];

  const renderDots = () => {
    dotsBox.innerHTML = "";
    dots = Array.from({ length: totalSlides }, (_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "why-dot";
      dot.setAttribute("aria-label", `Go to slide ${i + 1}`);
      dot.addEventListener("click", () => slider.slideTo(i));
      dotsBox.appendChild(dot);
      return dot;
    });
  };

  const updateDots = (swiper) => {
    dots.forEach((dot, i) =>
      dot.classList.toggle("active", i === swiper.activeIndex),
    );
  };

  const build = () => {
    // true, true = purane rotate / translate styles bhi hat jaayein
    if (slider) slider.destroy(true, true);

    renderDots();

    slider = new Swiper(el, {
      ...(desktop.matches ? fan : simple),
      on: { init: updateDots, slideChange: updateDots },
    });
  };

  build();
  desktop.addEventListener("change", build);
});

// ===== Curriculum Extension: + / - toggle =====
document.addEventListener("DOMContentLoaded", () => {
  const cards = document.querySelectorAll(".curri-card");

  const setOpen = (card, open) => {
    const button = card.querySelector(".curri-toggle");
    const name = card.querySelector(".curri-name").textContent;

    card.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute(
      "aria-label",
      `${open ? "Hide" : "Show"} details: ${name}`,
    );
    button.querySelector("i").className = open
      ? "bi bi-dash-lg"
      : "bi bi-plus-lg";
  };

  cards.forEach((card) => {
    card.querySelector(".curri-toggle").addEventListener("click", () => {
      const willOpen = !card.classList.contains("is-open");
      cards.forEach((other) => setOpen(other, false)); // ek time par ek hi card khula
      setOpen(card, willOpen);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") cards.forEach((card) => setOpen(card, false));
  });
});
/* Birla Open Minds – Admission Enquiry form
   Desktop (>= 992px): unchanged. Form opens in the right panel on page load,
           hides on scroll, "Fill the Form" opens it with a backdrop.
   Mobile: every enquiry button now scrolls to the form in the hero section
           and keeps it open (no side panel). */
document.addEventListener("DOMContentLoaded", function () {
  const API_URL = "https://crm.mediagarh.com/CRM/api/leads/create";
  const API_KEY =
    "b62d20f5cd5e82d3ee1cfe7fc85cccbbe43db37e36830923557c912602afe023";
  const FORM_ID = 122;
  const THANK_YOU_URL = "thankyou";
  const SCROLL_HIDE_AT = 120;
  const STREAM_CLASS = "Class XI";
  const NO_STREAM = "No Stream";

  const slot = document.getElementById("leadSlot");
  const panel = document.getElementById("leadPanel");
  const card = document.getElementById("leadCard");
  const form = document.getElementById("leadForm");
  if (!slot || !panel || !card || !form) return;

  const desktopMQ = window.matchMedia("(min-width: 992px)");
  const closeBtn = card.querySelector(".lead-close");
  const submitBtn = form.querySelector(".lead-submit");
  const statusEl = form.querySelector(".lead-status");
  const classSel = form.querySelector("#lead_class");
  const streamSel = form.querySelector("#lead_stream");
  const streamField = streamSel ? streamSel.closest(".lead-field") : null;
  const submitHTML = submitBtn ? submitBtn.innerHTML : "";

  /* ---------- Backdrop ---------- */
  const backdrop = document.createElement("div");
  backdrop.className = "lead-backdrop";
  document.body.appendChild(backdrop);

  /* ---------- State ---------- */
  let panelOpen = false; // desktop: opened via button (with backdrop)
  let autoOpen = false; // desktop: auto-open at top of page
  let heroDismissed = false; // mobile: user closed the hero form
  let desktopDismissed = false; // desktop: user closed the auto-open form
  let mobileKeepOpen = false; // mobile: button was tapped, keep form visible

  function moveCard(target) {
    if (card.parentElement !== target) target.appendChild(card);
  }

  /* ---------- Desktop auto-open (no backdrop) ---------- */
  function showAuto() {
    if (autoOpen) return;
    moveCard(panel);
    autoOpen = true;
    panel.classList.add("is-open", "is-auto");
    document.body.classList.add("lead-peek");
  }

  function hideAuto() {
    if (!autoOpen) return;
    autoOpen = false;
    panel.classList.remove("is-open", "is-auto");
    document.body.classList.remove("lead-peek");
  }

  function updateDesktopPanel() {
    if (!desktopMQ.matches || panelOpen) return;
    if (!desktopDismissed && window.scrollY <= SCROLL_HIDE_AT) showAuto();
    else hideAuto();
  }

  /* ---------- Desktop: open/close via button ---------- */
  function openPanel() {
    hideAuto();
    moveCard(panel);
    panelOpen = true;
    panel.classList.add("is-open");
    backdrop.classList.add("is-open");
    document.body.classList.add("lead-lock");
    const first = card.querySelector("input:not(.lead-hp), select");
    if (first)
      setTimeout(function () {
        first.focus({ preventScroll: true });
      }, 300);
  }

  function closePanel() {
    if (!panelOpen) return;
    panelOpen = false;
    panel.classList.remove("is-open");
    backdrop.classList.remove("is-open");
    document.body.classList.remove("lead-lock");

    if (desktopMQ.matches) {
      desktopDismissed = true;
    } else {
      setTimeout(function () {
        if (!panelOpen) moveCard(slot);
        updateHeroSlot();
      }, 350);
    }
  }

  /* ---------- Mobile hero slot ---------- */
  function updateHeroSlot() {
    if (desktopMQ.matches) return;

    // Form was opened by a button tap: keep it visible until the user
    // scrolls it fully out of view
    if (mobileKeepOpen) {
      const rect = slot.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        mobileKeepOpen = false;
      } else {
        slot.classList.remove("is-hidden");
        return;
      }
    }

    const hide = heroDismissed || window.scrollY > SCROLL_HIDE_AT;
    slot.classList.toggle("is-hidden", hide);
  }

  // Mobile: show the hero form and scroll to it
  function goToFormMobile() {
    // Make sure no leftover side panel / lock is active
    panelOpen = false;
    panel.classList.remove("is-open");
    backdrop.classList.remove("is-open");
    document.body.classList.remove("lead-lock");

    moveCard(slot);
    heroDismissed = false;
    mobileKeepOpen = true;
    slot.classList.remove("is-hidden");

    // Wait a moment so the slot has its real height before scrolling
    setTimeout(function () {
      const top = slot.getBoundingClientRect().top + window.scrollY - 12;
      window.scrollTo({ top: Math.max(top, 0), behavior: "smooth" });

      const first = card.querySelector("input:not(.lead-hp), select");
      if (first)
        setTimeout(function () {
          first.focus({ preventScroll: true });
        }, 600);
    }, 60);
  }

  function applyLayout() {
    if (desktopMQ.matches) {
      mobileKeepOpen = false;
      moveCard(panel);
      slot.classList.add("is-hidden");
      updateDesktopPanel();
    } else {
      hideAuto();
      if (!panelOpen) {
        moveCard(slot);
        updateHeroSlot();
      }
    }
  }

  // All enquiry buttons: "Fill the Form" + buttons that used #enquiryModal
  const OPEN_SELECTOR = '[data-open-form], [data-bs-target="#enquiryModal"]';
  document.querySelectorAll(OPEN_SELECTOR).forEach(function (btn) {
    btn.removeAttribute("data-bs-toggle");
    btn.removeAttribute("data-bs-target");
    btn.setAttribute("data-open-form", "");
    btn.setAttribute("aria-controls", desktopMQ.matches ? "leadPanel" : "leadSlot");

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (desktopMQ.matches) openPanel(); // desktop: unchanged
      else goToFormMobile(); // mobile: scroll to hero form
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", function () {
      if (panelOpen) {
        closePanel();
      } else if (autoOpen) {
        desktopDismissed = true;
        hideAuto();
      } else {
        heroDismissed = true;
        mobileKeepOpen = false;
        updateHeroSlot();
      }
    });
  }

  backdrop.addEventListener("click", closePanel);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (panelOpen) closePanel();
      else if (autoOpen) {
        desktopDismissed = true;
        hideAuto();
      }
    }
  });

  window.addEventListener(
    "scroll",
    function () {
      updateHeroSlot();
      updateDesktopPanel();
    },
    { passive: true },
  );
  if (desktopMQ.addEventListener)
    desktopMQ.addEventListener("change", applyLayout);
  else desktopMQ.addListener(applyLayout);
  applyLayout();

  /* ---------- Stream only for Class XI ---------- */
  function syncStream() {
    if (!streamSel) return;
    const needsStream = classSel && classSel.value === STREAM_CLASS;
    streamSel.disabled = !needsStream;
    if (!needsStream) streamSel.value = "";
    if (streamField) streamField.classList.toggle("is-hidden", !needsStream);
  }
  if (classSel) classSel.addEventListener("change", syncStream);
  syncStream();

  /* ---------- Phone: digits only ---------- */
  const phoneInput = form.querySelector("#lead_phone");
  if (phoneInput) {
    phoneInput.addEventListener("input", function () {
      phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 10);
    });
  }

  /* ---------- UTM params ---------- */
  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get("utm_source") || "";
  const utmMedium = params.get("utm_medium") || "";
  const utmCampaign = params.get("utm_campaign") || "";

  function setStatus(msg, type) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.classList.remove("is-error", "is-success");
    if (type) statusEl.classList.add("is-" + type);
  }

  function val(name) {
    const el = form.elements[name];
    return el ? String(el.value || "").trim() : "";
  }

  /* ---------- Submit ---------- */
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    setStatus("", null);

    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      form.reportValidity();
      return;
    }

    // Honeypot filled = bot; silently show success
    if (val("website")) {
      setStatus("Thank you! Our team will call you back shortly.", "success");
      form.reset();
      return;
    }

    const studentName = val("student_name");
    const parentName = val("parent_name");
    const phone = val("phone");
    const email = val("email");
    const admissionClass = val("class");
    const stream = admissionClass === STREAM_CLASS ? val("stream") : NO_STREAM;
    const city = val("city");

    const payload = {
      form_id: FORM_ID,
      first_name: studentName,
      last_name: "",
      email: email,
      phone: phone,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      landing_url: window.location.href,
      referrer_url: document.referrer || "",
      custom_fields: {
        field_field_1796987439846_grr0q: {
          label: "Parent's Name",
          type: "text",
          value: parentName,
          map_to: "parents_name",
        },
        field_field_1796987445278_vxvo0: {
          label: "Student's Name",
          type: "text",
          value: studentName,
          map_to: "student_full_name",
        },
        field_field_1796987448129_tzzsl: {
          label: "Phone Number",
          type: "phone",
          value: phone,
          map_to: "phone_number",
        },
        field_field_1796987451412_ayku4: {
          label: "Email Address",
          type: "email",
          value: email,
          map_to: "email",
        },
        field_field_1796987458412_rwxm3: {
          label: "Interested Admission Class",
          type: "select",
          value: admissionClass,
          map_to: "class",
        },
        field_field_1796987465829_cvv5j: {
          label: "Stream Selection",
          type: "select",
          value: stream,
          map_to: "stream_selection",
        },
        field_field_1796987469329_s6yxd: {
          label: "City",
          type: "text",
          value: city,
          map_to: "city",
        },
      },
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting...";
    }

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-API-KEY": API_KEY,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Server responded with " + res.status);

      form.reset();
      form.classList.remove("was-validated");
      syncStream();

      if (THANK_YOU_URL) {
        try {
          sessionStorage.setItem(
            "leadDetails",
            JSON.stringify({ name: studentName, email: email, phone: phone }),
          );
        } catch (storageErr) {
          // redirect still happens, details just won't show
        }
        window.location.href = THANK_YOU_URL;
        return;
      }
      setStatus("Thank you! Our team will call you back shortly.", "success");
    } catch (err) {
      console.error("Lead submission failed:", err);
      setStatus(
        "Unable to submit your enquiry right now. Please try again.",
        "error",
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = submitHTML;
      }
    }
  });
});