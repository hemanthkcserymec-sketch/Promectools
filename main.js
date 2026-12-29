/**
 * RADIAN EXR — MASTER ANIMATION & MOTION CONTROLLER
 * Upgraded with Zajno Motion, Apple Product Scroller & Codrops UI Animation Architectures.
 */

document.addEventListener("DOMContentLoaded", () => {
  const MEDIA_CDN_BASE = (
    document.querySelector('meta[name="promec-media-cdn"]')?.getAttribute("content") ||
    window.PROMEC_MEDIA_CDN_URL ||
    ""
  ).trim().replace(/\/+$/, "");

  const R2_VIDEO_PATH_MAP = {
    "Logo_Removal_Final_Render_V1.mp4": "assets/Logo_Removal_Final_Render_V1.mp4",
    "Aquaforce_Anim_Final.mp4": "assets/Aquaforce_Anim_Final.mp4",
    "Untitled video.mp4": "assets/Untitled%20video.mp4",
    "Untitled%20video.mp4": "assets/Untitled%20video.mp4",
    "pressure_washer_rotation-D--FSftX.mp4": "assets/pressure_washer_rotation-D--FSftX.mp4",
    "asmr_promec_laptop.mp4": "assets/asmr_promec_laptop.mp4",
    "asmr_promec_laptop.webm": "assets/asmr_promec_laptop.webm",
  };

  function resolveCdnMediaSrc(rawSrc) {
    if (!MEDIA_CDN_BASE || !rawSrc || /^https?:\/\//i.test(rawSrc)) return rawSrc;
    const cleaned = rawSrc.replace(/^\.\//, "").replace(/^\//, "");
    const dehashed = cleaned.replace(/-[A-Za-z0-9_-]{8}(\.(?:mp4|webm|webp|jpg|jpeg|png))$/i, "$1");
    const file = dehashed.split("/").pop() || "";
    if (R2_VIDEO_PATH_MAP[file]) return `${MEDIA_CDN_BASE}/${R2_VIDEO_PATH_MAP[file]}`;
    if (/^reel_\d+(?:_full)?\.mp4$/i.test(file)) return `${MEDIA_CDN_BASE}/assets/reels/${file}`;
    if (/^cust_\d+(?:_full)?\.mp4$/i.test(file)) return `${MEDIA_CDN_BASE}/assets/customer-videos/${file}`;
    return `${MEDIA_CDN_BASE}/${dehashed}`;
  }

  if (MEDIA_CDN_BASE) {
    const videosToReload = new Set();
    document.querySelectorAll("video[src], video source[src], video[poster], [data-full-video], [data-bunny-lightbox-src]").forEach((el) => {
      if (el.hasAttribute("src")) {
        el.setAttribute("src", resolveCdnMediaSrc(el.getAttribute("src")));
        const vid = el.tagName === "VIDEO" ? el : el.closest("video");
        if (vid) videosToReload.add(vid);
      }
      if (el.hasAttribute("poster")) el.setAttribute("poster", resolveCdnMediaSrc(el.getAttribute("poster")));
      if (el.hasAttribute("data-full-video")) el.setAttribute("data-full-video", resolveCdnMediaSrc(el.getAttribute("data-full-video")));
      if (el.hasAttribute("data-bunny-lightbox-src")) el.setAttribute("data-bunny-lightbox-src", resolveCdnMediaSrc(el.getAttribute("data-bunny-lightbox-src")));
    });
    videosToReload.forEach((vid) => {
      if (vid.getAttribute("preload") !== "none") vid.load();
    });
  }

  // -------------------------------------------------------------
  // 1. GSAP & EASING INITIALIZATION
  // -------------------------------------------------------------
  if (typeof gsap === "undefined") {
    console.error("GSAP not found");
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (typeof CustomEase !== "undefined") {
    gsap.registerPlugin(CustomEase);
    CustomEase.create("uncommon", "0.625, 0.05, 0, 1");
    CustomEase.create("smoothOut", "0.16, 1, 0.3, 1");
    gsap.defaults({ ease: "uncommon", duration: 0.7 });
  }

  // -------------------------------------------------------------
  // 2. LENIS SMOOTH MOMENTUM SCROLLING WITH VELOCITY TRACKING
  // -------------------------------------------------------------
  let lenis = null;
  let scrollVelocity = 0;
  const skewTargets = document.querySelectorAll(".velocity-skew-target, .draggable-marquee__list");

    const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.innerWidth <= 991);

  if (typeof Lenis !== "undefined" && !isTouchDevice) {
    if (window.lenis && typeof window.lenis.destroy === "function") {
      try { window.lenis.destroy(); } catch (_) {}
    }
    if (window.UNCOMMON?.lenis && typeof window.UNCOMMON.lenis.destroy === "function" && window.UNCOMMON.lenis !== window.lenis) {
      try { window.UNCOMMON.lenis.destroy(); } catch (_) {}
    }

    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.5,
    });

    const skewSetters = Array.from(skewTargets).map((target) =>
      gsap.quickTo(target, "skewY", { duration: 0.25, ease: "power1.out" })
    );
    let lastSkewVal = 0;

    lenis.on("scroll", (e) => {
      ScrollTrigger.update();
      scrollVelocity = e.velocity || 0;

      // Zajno velocity-based subtle skew via cached quickTo (zero per-frame tween allocation)
      if (skewSetters.length > 0) {
        const nextSkew = Math.abs(scrollVelocity) > 0.1
          ? Math.max(-3.5, Math.min(3.5, scrollVelocity * 0.035))
          : 0;
        if (Math.abs(nextSkew - lastSkewVal) > 0.06 || (nextSkew === 0 && lastSkewVal !== 0)) {
          lastSkewVal = nextSkew;
          for (let i = 0; i < skewSetters.length; i++) {
            skewSetters[i](nextSkew);
          }
        }
      }
    });

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    // Ensure scrolling is active and unlocked
    const guaranteePageScrollable = () => {
      if (window.UNCOMMON?.scrollLock) {
        window.UNCOMMON.homeHeroIntroScrollLocked = false;
        if (typeof window.UNCOMMON.scrollLock.unlock === "function") {
          try { window.UNCOMMON.scrollLock.unlock(); } catch (_) {}
        }
      }
      document.documentElement.style.overflow = "";
      document.documentElement.style.overflowY = "";
      document.documentElement.style.overflowX = "clip";
      document.body.style.overflow = "";
      document.body.style.overflowY = "";
      document.body.style.overflowX = "clip";
      document.body.style.touchAction = "auto";
      document.body.style.position = "static";
      document.documentElement.classList.remove("lenis-stopped", "is-locked");
      document.body.classList.remove("lenis-stopped", "is-locked");

      if (lenis && typeof lenis.start === "function") {
        lenis.start();
      }
    };

    guaranteePageScrollable();
    window.addEventListener("load", guaranteePageScrollable);
    setTimeout(guaranteePageScrollable, 200);
    setTimeout(guaranteePageScrollable, 800);

    window.lenis = lenis;
    window.UNCOMMON = window.UNCOMMON || {};
    window.UNCOMMON.lenis = lenis;
  }

  // -------------------------------------------------------------
  // 3. CURSOR MODE: NATIVE BROWSER CURSOR
  // -------------------------------------------------------------
  const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // -------------------------------------------------------------
  // 4. ZAJNO MAGNETIC BUTTON ATTRACTION PHYSICS
  // -------------------------------------------------------------
  const magneticButtons = document.querySelectorAll("[data-magnetic]");
  if (hasFinePointer) {
    magneticButtons.forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const rect = btn.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const deltaX = (e.clientX - centerX) * 0.35;
        const deltaY = (e.clientY - centerY) * 0.35;

        gsap.to(btn, {
          x: deltaX,
          y: deltaY,
          duration: 0.3,
          ease: "power2.out",
          overwrite: "auto",
        });
      });

      btn.addEventListener("mouseleave", () => {
        gsap.to(btn, {
          x: 0,
          y: 0,
          duration: 0.6,
          ease: "elastic.out(1.1, 0.4)",
          overwrite: "auto",
        });
      });
    });
  }

  // -------------------------------------------------------------
  // 5. CODROPS 3D PERSPECTIVE HOVER TILT
  // -------------------------------------------------------------
  const tiltCards = document.querySelectorAll("[data-tilt]");
  if (hasFinePointer) {
    tiltCards.forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;

        gsap.to(card, {
          rotateY: x * 12,
          rotateX: -y * 12,
          scale: 1.02,
          transformPerspective: 1000,
          duration: 0.25,
          ease: "power2.out",
          overwrite: "auto",
        });
      });

      card.addEventListener("mouseleave", () => {
        gsap.to(card, {
          rotateY: 0,
          rotateX: 0,
          scale: 1,
          duration: 0.6,
          ease: "power2.out",
          overwrite: "auto",
        });
      });
    });
  }

  // -------------------------------------------------------------
  // 6. APPLE-STYLE PRECISION METRIC COUNTERS
  // -------------------------------------------------------------
  const metricCounters = document.querySelectorAll("[data-counter]");
  if (metricCounters.length > 0) {
    ScrollTrigger.create({
      trigger: "#metrics-strip",
      start: "top 80%",
      once: true,
      onEnter: () => {
        metricCounters.forEach((counter) => {
          const targetVal = parseFloat(counter.getAttribute("data-counter"));
          const obj = { val: 0 };

          gsap.to(obj, {
            val: targetVal,
            duration: 1.8,
            ease: "power3.out",
            onUpdate: () => {
              counter.textContent = Math.round(obj.val).toLocaleString();
            },
          });
        });
      },
    });
  }

  // -------------------------------------------------------------
  // 7. TOAST NOTIFICATION UTILITY
  // -------------------------------------------------------------
  const toastEl = document.getElementById("radianToast");
  function showToast(message, duration = 3500) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-show");
    setTimeout(() => {
      toastEl.classList.remove("is-show");
    }, duration);
  }

  // -------------------------------------------------------------
  // 8. TOP NAV 01/09 ODOMETER & ANCHORED DROPDOWN
  // -------------------------------------------------------------
  const odometerGroup = document.querySelector("[data-odometer-group]");
  // -------------------------------------------------------------
  // 8. PROMEC CUSTOM NAVIGATION (HOME, SOLUTIONS, ABOUT US, CONTACT US)
  // -------------------------------------------------------------
  const customNavLinks = document.querySelectorAll("[data-nav-target]");

  function setActiveNavLink(targetName) {
    customNavLinks.forEach((link) => {
      const match = link.getAttribute("data-nav-target") === targetName;
      link.classList.toggle("is-active", match);
    });
  }

  customNavLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      const target = link.getAttribute("data-nav-target");
      if (!target) return;

      const href = link.getAttribute("href");
      if (href && (href.startsWith("http://") || href.startsWith("https://") || (!href.startsWith("#") && href.length > 1))) {
        return;
      }

      e.preventDefault();

      if (target === "home") {
        setActiveNavLink("home");
        if (typeof lenis !== "undefined" && lenis) {
          lenis.scrollTo(0, { duration: 1.0 });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } else if (target === "features") {
        setActiveNavLink("features");
        const el = document.getElementById("washer-rotation") || document.getElementById("why-aquaforce");
        if (el) {
          if (typeof lenis !== "undefined" && lenis) {
            lenis.scrollTo(el, { offset: -60, duration: 1.0 });
          } else {
            el.scrollIntoView({ behavior: "smooth" });
          }
        }
      } else if (target === "how-it-works") {
        setActiveNavLink("how-it-works");
        const el = document.getElementById("engineering") || document.getElementById("portfolio-scatter");
        if (el) {
          if (typeof lenis !== "undefined" && lenis) {
            lenis.scrollTo(el, { offset: -60, duration: 1.0 });
          } else {
            el.scrollIntoView({ behavior: "smooth" });
          }
        }
      } else if (target === "solutions" || target === "category") {
        setActiveNavLink("solutions");
        const el = document.getElementById("applications") || document.getElementById("engineering");
        if (el) {
          const navOffset = getApplicationsScrollOffset(el);
          if (typeof lenis !== "undefined" && lenis) {
            lenis.scrollTo(el, { offset: navOffset, duration: 1.0 });
          } else {
            const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY + navOffset);
            window.scrollTo({ top, behavior: "smooth" });
          }
        }
      } else if (target === "about") {
        setActiveNavLink("about");
        const el = document.getElementById("overview");
        if (el) {
          if (typeof lenis !== "undefined" && lenis) {
            lenis.scrollTo(el, { offset: 0, duration: 1.0 });
          } else {
            el.scrollIntoView({ behavior: "smooth" });
          }
        }
      } else if (target === "contact") {
        setActiveNavLink("contact");
        const el = document.querySelector(".aqua-footer") || document.getElementById("email-form");
        if (el) {
          if (typeof lenis !== "undefined" && lenis) {
            lenis.scrollTo(el, { offset: 0, duration: 1.2 });
          } else {
            el.scrollIntoView({ behavior: "smooth" });
          }
        }
      } else {
        const href = link.getAttribute("href");
        if (href && href.startsWith("#") && href.length > 1) {
          setActiveNavLink(target);
          const el = document.querySelector(href);
          if (el) {
            if (typeof lenis !== "undefined" && lenis) {
              lenis.scrollTo(el, { offset: -40, duration: 1.0 });
            } else {
              el.scrollIntoView({ behavior: "smooth" });
            }
          }
        }
      }

      // Close mobile menu if open
      const navWrap = document.querySelector(".navigation");
      const mobileBackdropEl = document.getElementById("promecMobileBackdrop");
      const navContent = document.querySelector(".nav__content");
      if (navWrap && navWrap.getAttribute("data-menu-open") === "true") {
        navWrap.setAttribute("data-menu-open", "false");
        if (navContent) navContent.classList.remove("is-active");
        if (mobileBackdropEl) mobileBackdropEl.classList.remove("is-active");
        document.body.style.overflow = "";
      }
    });
  });

  // Smooth scroll for CTA hash links (e.g. Buy Now -> #applications)
  function getApplicationsScrollOffset(targetEl) {
    if (!targetEl || targetEl.id !== "applications") return -60;
    const isMob = window.innerWidth <= 768;
    if (isMob) return -92;
    const navBarEl = document.querySelector(".nav__bar");
    const navHeight = navBarEl ? navBarEl.getBoundingClientRect().height : 64;
    // Leave generous breathing room below the floating pill navbar so the entire
    // "ONE SYSTEM / MULTIPLE / POSSIBILITIES" heading and all 4 cards sit cleanly in view.
    return -Math.max(118, Math.round(navHeight + 56));
  }

  let autocareHighlightTimer = null;
  let autocareClearTimer = null;

  function triggerAutocareAutoHighlight() {
    const autocareCard = document.getElementById("category-autocare");
    if (!autocareCard) return;

    if (autocareHighlightTimer) clearTimeout(autocareHighlightTimer);
    if (autocareClearTimer) clearTimeout(autocareClearTimer);

    autocareCard.classList.remove("is-auto-highlighted");
    void autocareCard.offsetWidth;

    autocareHighlightTimer = setTimeout(() => {
      autocareCard.classList.add("is-auto-highlighted");
      autocareClearTimer = setTimeout(() => {
        autocareCard.classList.remove("is-auto-highlighted");
      }, 5000);
    }, 450);
  }

  document.querySelectorAll(".promec-possibilities__card").forEach((card) => {
    card.addEventListener("mouseenter", () => {
      if (card.id !== "category-autocare") {
        const autocareCard = document.getElementById("category-autocare");
        if (autocareCard) autocareCard.classList.remove("is-auto-highlighted");
      }
    });
  });

  // Capture-phase click handler prevents Webflow/hash default scrolling from overriding navbar clearance
  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('.promec-hero__btn-primary[href^="#"], .aqua-cta-card__btn[href^="#"], a[href="#applications"]') : null;
    if (!btn) return;
    const href = btn.getAttribute("href");
    if (!href || href.length <= 1) return;
    const targetEl = document.querySelector(href);
    if (!targetEl) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    // Close mobile dropdown card if triggered from inside mobile navigation
    const openNavWrap = document.querySelector('.navigation[data-menu-open="true"]');
    if (openNavWrap) {
      openNavWrap.setAttribute("data-menu-open", "false");
      document.querySelector(".nav__content")?.classList.remove("is-active");
      document.getElementById("promecMobileBackdrop")?.classList.remove("is-active");
      document.body.style.overflow = "";
    }

    const offset = getApplicationsScrollOffset(targetEl);
    if (typeof lenis !== "undefined" && lenis) {
      lenis.scrollTo(targetEl, { offset, duration: 1.0 });
    } else {
      const top = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY + offset);
      window.scrollTo({ top, behavior: "smooth" });
    }
    if (href === "#applications") {
      triggerAutocareAutoHighlight();
    }
  }, true);

  // Categories Dropdown click toggle (for mobile / accessibility)
  const catDropdown = document.getElementById("promec-categories-dropdown");
  if (catDropdown) {
    const toggleBtn = catDropdown.querySelector(".promec-nav-dropdown-toggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = catDropdown.classList.toggle("is-open");
        toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
    }
    document.addEventListener("click", (e) => {
      if (!catDropdown.contains(e.target)) {
        catDropdown.classList.remove("is-open");
        const tb = catDropdown.querySelector(".promec-nav-dropdown-toggle");
        if (tb) tb.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Features ScrollTrigger
  const washerRotationSec = document.getElementById("washer-rotation") || document.getElementById("why-aquaforce");
  if (washerRotationSec && typeof ScrollTrigger !== "undefined") {
    ScrollTrigger.create({
      trigger: washerRotationSec,
      start: "top 60%",
      end: "bottom 40%",
      onEnter: () => setActiveNavLink("features"),
      onLeaveBack: () => setActiveNavLink("home")
    });
  }

  // Section active navigation links are dynamically synchronized in updateNavScrollState() below

  const showcaseSec = document.getElementById("solutions-showcase");
  if (showcaseSec && typeof ScrollTrigger !== "undefined") {
    ScrollTrigger.create({
      trigger: showcaseSec,
      start: "top 60%",
      end: "bottom 40%",
      onEnter: () => setActiveNavLink("solutions"),
      onLeaveBack: () => setActiveNavLink("solutions")
    });
  }

  const engineeringSec = document.getElementById("engineering");
  if (engineeringSec && typeof ScrollTrigger !== "undefined") {
    ScrollTrigger.create({
      trigger: engineeringSec,
      start: "top 60%",
      end: "bottom 40%",
      onEnter: () => setActiveNavLink("about"),
      onLeaveBack: () => setActiveNavLink("solutions")
    });
  }

  const testimonialsSec = document.getElementById("testimonials");
  if (testimonialsSec && typeof ScrollTrigger !== "undefined") {
    ScrollTrigger.create({
      trigger: testimonialsSec,
      start: "top 60%",
      end: "bottom 40%",
      onEnter: () => setActiveNavLink("about"),
      onLeaveBack: () => setActiveNavLink("about")
    });
  }

  const ctaBannerSec = document.getElementById("cta-banner");
  if (ctaBannerSec && typeof ScrollTrigger !== "undefined") {
    ScrollTrigger.create({
      trigger: ctaBannerSec,
      start: "top 60%",
      end: "bottom 40%",
      onEnter: () => setActiveNavLink("solutions"),
      onLeaveBack: () => setActiveNavLink("about")
    });
  }

  const footerSec = document.querySelector(".aqua-footer");
  if (footerSec && typeof ScrollTrigger !== "undefined") {
    ScrollTrigger.create({
      trigger: footerSec,
      start: "top 80%",
      onEnter: () => setActiveNavLink("contact"),
      onLeaveBack: () => setActiveNavLink("solutions")
    });
  }

  // -------------------------------------------------------------
  // 9. PRIMARY NAVIGATION & FLOATING MOBILE CARD MENU
  // -------------------------------------------------------------
  const navWrap = document.querySelector(".navigation");
  const navToggle = document.querySelector(".nav__toggle");
  const navContent = document.querySelector(".nav__content");
  const mobileBackdrop = document.getElementById("promecMobileBackdrop");
  const mobileCatToggle = document.getElementById("promecMobileCatToggle");
  const mobileCatList = document.getElementById("promecMobileCatList");

  if (mobileCatToggle && mobileCatList) {
    mobileCatToggle.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willExpand = !mobileCatList.classList.contains("is-open");
      mobileCatList.classList.toggle("is-open", willExpand);
      mobileCatToggle.classList.toggle("is-open", willExpand);
      mobileCatToggle.setAttribute("aria-expanded", willExpand ? "true" : "false");
    });
  }

  if (navToggle && navContent) {
    function toggleMenu(open) {
      const isCurrentlyOpen = navWrap?.getAttribute("data-menu-open") === "true";
      const willOpen = open !== undefined ? open : !isCurrentlyOpen;
      if (navWrap) navWrap.setAttribute("data-menu-open", willOpen ? "true" : "false");

      if (willOpen) {
        navContent.classList.add("is-active");
        if (mobileBackdrop) mobileBackdrop.classList.add("is-active");
        document.body.style.overflow = "hidden";
      } else {
        navContent.classList.remove("is-active");
        if (mobileBackdrop) mobileBackdrop.classList.remove("is-active");
        document.body.style.overflow = "";
      }
    }

    navToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMenu();
    });

    if (mobileBackdrop) {
      mobileBackdrop.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleMenu(false);
      });
    }

    document.querySelectorAll('[data-nav-close], .nav__close').forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleMenu(false);
      });
    });

    navContent.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        toggleMenu(false);
      });
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navWrap?.getAttribute("data-menu-open") === "true") {
        toggleMenu(false);
      }
    });
  }

  // Nav scroll background blur & floating pill transition
  // Stays completely transparent (Image 1) throughout the entire Hero section (including 360 rotation),
  // and only transitions to the floating pill bar once the user reaches #applications or #engineering.
  const navBar = document.querySelector(".nav__bar");
  const navNavigation = document.querySelector(".navigation");
  const nextSectionEl = document.getElementById("applications") || document.getElementById("engineering");

  let lastScrolledState = null;
  let lastNearTopState = null;

  function updateNavScrollState(e) {
    if (!navBar) return;
    const currentY =
      e && typeof e.scroll === "number"
        ? e.scroll
        : window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    const isScrolled = currentY > 30;
    if (lastScrolledState !== isScrolled) {
      lastScrolledState = isScrolled;
      navBar.classList.toggle("is-scrolled", isScrolled);
      if (navNavigation) navNavigation.classList.toggle("is-scrolled", isScrolled);
    }

    const nearTop = currentY < 180;
    if (nearTop && lastNearTopState !== true) {
      lastNearTopState = true;
      setActiveNavLink("home");
    } else if (!nearTop) {
      lastNearTopState = false;
    }
  }

  if (typeof lenis !== "undefined" && lenis) {
    lenis.on("scroll", updateNavScrollState);
  } else {
    window.addEventListener("scroll", updateNavScrollState, { passive: true });
  }
  updateNavScrollState();

  // -------------------------------------------------------------
  // 10. SECTION 1: HERO ENTRANCE ANIMATIONS & SMOOTH INTERACTIONS
  // -------------------------------------------------------------
  const heroSection = document.getElementById("overview") || document.querySelector(".promec-hero-section");
  const newHeroHeading = heroSection ? heroSection.querySelector(".promec-hero__heading") : null;
  const newHeroBadge = heroSection ? heroSection.querySelector(".promec-hero__model-badge") : null;
  const newHeroDesc = heroSection ? heroSection.querySelector(".promec-hero__description") : null;
  const newHeroActions = heroSection ? heroSection.querySelector(".promec-hero__actions") : null;
  const newHeroVisual = heroSection ? heroSection.querySelector(".promec-hero__visual-col") : null;
  const newFeatureItems = document.querySelectorAll(".promec-feature-item");

  if (newHeroHeading && typeof gsap !== "undefined") {
    const heroTl = gsap.timeline({
      delay: 0.15,
      onComplete: () => {
        gsap.set([newHeroHeading, newHeroBadge, newHeroDesc, newHeroActions, newHeroVisual, ...newFeatureItems].filter(Boolean), {
          clearProps: "transform,opacity"
        });
      }
    });
    heroTl
      .fromTo(newHeroHeading, { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: 0.75, ease: "power2.out" })
      .fromTo(newHeroBadge, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, "-=0.45")
      .fromTo(newHeroDesc, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" }, "-=0.35")
      .fromTo(newHeroActions, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" }, "-=0.35")
      .fromTo(newHeroVisual, { opacity: 0, scale: 0.94, y: 15 }, { opacity: 1, scale: 1, y: 0, duration: 0.85, ease: "power2.out" }, "-=0.6");

    if (newFeatureItems.length > 0) {
      if (typeof ScrollTrigger !== "undefined") {
        gsap.fromTo(
          newFeatureItems,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            stagger: 0.06,
            ease: "power2.out",
            scrollTrigger: {
              trigger: ".promec-features-bar",
              start: "top 90%",
              once: true
            }
          }
        );
      } else {
        heroTl.fromTo(
          newFeatureItems,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, ease: "power2.out" },
          "-=0.4"
        );
      }
    }
  }

  // -------------------------------------------------------------
  // 10A. HERO -> SECTION 2 CINEMATIC PRODUCT HANDOFF TRANSITION
  // Smoothly pulls back and scales the final 360° product frame from
  // full-screen into Section 2 Row 1's square card on the right,
  // creating one continuous, seamless cinematic scene.
  // -------------------------------------------------------------
  // -------------------------------------------------------------
  // 10A. SECTION 2 SETUP
  // -------------------------------------------------------------
  const storySection = document.getElementById("story");

  // -------------------------------------------------------------
  // 10B. AQUAFORCE APPLICATIONS STORY FLOW (SECTION 2)
  // Scroll-driven horizontal product frame traveler:
  // Card 01 (AUTOCARE): Right
  // Card 02 (HOME CARE): Travels RIGHT -> LEFT
  // Card 03 (SERVICE PARTNERS): Travels LEFT -> RIGHT
  // Card 04 (CORPORATE CARE): Travels RIGHT -> LEFT
  // Card 05 (FINAL CTA SUMMARY): Travels LEFT -> CENTER
  // Unpinned natural scrolling across black background
  // -------------------------------------------------------------
  if (storySection) {
    const storyRows = Array.from(storySection.querySelectorAll("[data-story-row]"));
    const journeySteps = Array.from(storySection.querySelectorAll("[data-journey-step]"));
    const productStage = storySection.querySelector("[data-story-product-stage]");
    const productTraveler = storySection.querySelector("[data-story-product-traveler]");

    // Category Image & Tag synchronization
    const storyProductImgs = storySection.querySelectorAll(".aqua-story__product-img");
    const storyTagText = storySection.querySelector("[data-story-tag-text]");
    const categoryTagLabels = ["AUTOCARE", "HOME CARE", "SOLAR CARE", "CORPORATE CARE"];

    let currentCategoryIdx = -1;

    function setActiveStoryCategory(index) {
      // Only switch active product image and tag label when settled at a section (index >= 0)
      // During transitions (index === -1), device remains visible as it travels across
      if (index >= 0) {
        if (storyProductImgs.length > 0) {
          storyProductImgs.forEach((img, i) => {
            if (i === index) {
              img.classList.add("is-active");
            } else {
              img.classList.remove("is-active");
            }
          });
        }
        if (storyTagText && categoryTagLabels[index]) {
          storyTagText.textContent = categoryTagLabels[index];
        }
      }

      if (currentCategoryIdx === index) return;
      currentCategoryIdx = index;

      // Automatically play video for active category row, and smoothly fade out inactive ones with overwrite auto
      storyRows.forEach((r, i) => {
        const video = r.querySelector(".aqua-story__row-bg-video");
        if (video) {
          if (i === index) {
            if (video.getAttribute("data-src") && !video.src) {
              video.src = video.getAttribute("data-src");
            }
            gsap.to(video, { opacity: 1, duration: 0.7, overwrite: "auto" });
            if (video.paused) {
              video.play().catch(() => {});
            }
          } else {
            gsap.to(video, { opacity: 0, duration: 0.5, overwrite: "auto" });
            if (!video.paused) {
              video.pause();
            }
          }
        }
      });
    }

    // Smooth horizontal travel for desktop view
    if (productStage && productTraveler) {

      const mm = gsap.matchMedia();
      mm.add("(min-width: 992px)", () => {
        // ---------------------------------------------------------------
        // PHASE 1: FIXED-POSITION BRIDGE — HERO → SECTION 2 ROW 1
        // Uses .usp__transition (position:fixed, z-index:55) to visually
        // carry the device from the hero canvas center into Section 2's
        // Row 1 product slot position.
        // ---------------------------------------------------------------
        const heroCanvasEl = document.querySelector(".hero__canvas");
        const bridgeEl = document.querySelector("[data-usp-transition]");
        const bridgeCard = bridgeEl ? bridgeEl.querySelector("[data-usp-transition-card]") : null;
        const productFrame = productTraveler.querySelector(".aqua-story__product-frame");
        const img1 = productFrame ? productFrame.querySelector('[data-story-img="1"]') : null;
        const img2 = productFrame ? productFrame.querySelector('[data-story-img="2"]') : null;
        const img3 = productFrame ? productFrame.querySelector('[data-story-img="3"]') : null;
        const img4 = productFrame ? productFrame.querySelector('[data-story-img="4"]') : null;

        // Dynamically compute the exact horizontal center of the target slot element
        // so the device lands directly in the designated column and never overlaps text.
        const getSlotX = (side) => {
          if (side === "right") {
            const row1 = document.querySelector('[data-story-row="1"]');
            const slot = row1 ? row1.querySelector('.aqua-story__slot') : null;
            if (slot) {
              const slotRect = slot.getBoundingClientRect();
              const screenCenterX = window.innerWidth / 2;
              return (slotRect.left + slotRect.width / 2) - screenCenterX;
            }
            return window.innerWidth * 0.25;
          } else {
            const row2 = document.querySelector('[data-story-row="2"]');
            const slot = row2 ? row2.querySelector('.aqua-story__slot') : null;
            if (slot) {
              const slotRect = slot.getBoundingClientRect();
              const screenCenterX = window.innerWidth / 2;
              return (slotRect.left + slotRect.width / 2) - screenCenterX;
            }
            return -(window.innerWidth * 0.25);
          }
        };

        // Initialize bridge as hidden
        if (bridgeEl) {
          gsap.set(bridgeEl, { autoAlpha: 0 });
          if (bridgeCard) {
            gsap.set(bridgeCard, {
              xPercent: -50,
              yPercent: -50,
              x: 0,
              y: 0,
              scale: 1.4,
              opacity: 0
            });
          }
        }

        // Initialize product stage hidden (will be revealed after bridge handoff)
        // Row 1 = device seated at lower-right floor ground (user marked pillar base)
        gsap.set(productStage, { autoAlpha: 0 });
        gsap.set(productTraveler, {
          xPercent: -50,
          yPercent: -50,
          x: () => 0.36 * window.innerWidth,
          y: () => 0.23 * window.innerHeight,
          scale: 0.82,
          opacity: 1
        });
        if (productFrame) gsap.set(productFrame, { rotateY: 0 });

        // Bridge element is disabled in favor of direct Section 2 productStage positioning
        if (bridgeEl) {
          gsap.set(bridgeEl, { autoAlpha: 0, display: "none" });
        }

        // Reveal productStage directly as user scrolls into Section 2
        ScrollTrigger.create({
          trigger: storySection,
          start: "top 75%",
          onEnter: () => {
            gsap.to(productStage, { autoAlpha: 1, duration: 0.4, overwrite: "auto" });
            setActiveStoryCategory(0);
          },
          onLeaveBack: () => {
            gsap.to(productStage, { autoAlpha: 0, duration: 0.3, overwrite: "auto" });
            setActiveStoryCategory(-1);
          }
        });

        // ---------------------------------------------------------------
        // PHASE 2: SECTION 2 INTERNAL ROW-TO-ROW TRAVEL
        // ---------------------------------------------------------------

        // Pin the product stage for the full Section 2 scroll
        ScrollTrigger.create({
          trigger: storySection,
          start: "top top",
          end: "bottom bottom",
          pin: productStage,
          pinSpacing: false,
          invalidateOnRefresh: true
        });

        // Use fixed positions during care phases and interpolate only during travel.
        // This makes Home and Solar true holds, independent of timeline easing.
        const deviceStops = [
          { x: 0.36, y: 0.23, scale: 0.82 },
          { x: -0.36, y: 0.24, scale: 0.85 },
          { x: 0.36, y: 0.23, scale: 0.82 },
          { x: -0.39, y: 0.26, scale: 0.80 }
        ];
        const deviceTravel = [
          { start: 0.12, end: 0.28, from: 0, to: 1 },
          { start: 0.43, end: 0.59, from: 1, to: 2 },
          { start: 0.76, end: 0.92, from: 2, to: 3 }
        ];

        const setDeviceAtProgress = (progress) => {
          const travel = deviceTravel.find((phase) => progress >= phase.start && progress < phase.end);
          let fromIndex;
          let toIndex;
          let t = 0;

          if (travel) {
            fromIndex = travel.from;
            toIndex = travel.to;
            const linearProgress = (progress - travel.start) / (travel.end - travel.start);
            t = 0.5 - Math.cos(Math.PI * linearProgress) / 2;
          } else if (progress >= 0.87) {
            fromIndex = toIndex = 3;
          } else if (progress >= 0.54) {
            fromIndex = toIndex = 2;
          } else if (progress >= 0.22) {
            fromIndex = toIndex = 1;
          } else {
            fromIndex = toIndex = 0;
          }

          const from = deviceStops[fromIndex];
          const to = deviceStops[toIndex];
          const mix = (a, b) => a + (b - a) * t;
          gsap.set(productTraveler, {
            x: mix(from.x, to.x) * window.innerWidth,
            y: mix(from.y, to.y) * window.innerHeight,
            scale: mix(from.scale, to.scale),
            force3D: true
          });
        };

        ScrollTrigger.create({
          trigger: storySection,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          snap: {
            snapTo: [0, 0.3333, 0.6667, 1],
            duration: { min: 0.35, max: 0.65 },
            delay: 0.12,
            ease: "power1.inOut"
          },
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            setDeviceAtProgress(p);

            let activeIdx = -1;
            if (p < 0.12) activeIdx = 0;
            else if (p >= 0.28 && p < 0.43) activeIdx = 1;
            else if (p >= 0.59 && p < 0.76) activeIdx = 2;
            else if (p >= 0.92) activeIdx = 3;
            setActiveStoryCategory(activeIdx);
          },
          onLeaveBack: () => {
            setActiveStoryCategory(-1);
          }
        });
      });
    }

    // Ensure all row background videos load data source and configure row scroll triggers
    storyRows.forEach((row, idx) => {
      const rowVideo = row.querySelector(".aqua-story__row-bg-video");
      if (rowVideo) {
        rowVideo.muted = true;
        rowVideo.playsInline = true;
        if (rowVideo.getAttribute("data-src") && !rowVideo.src) {
          rowVideo.src = rowVideo.getAttribute("data-src");
        }
      }

      ScrollTrigger.create({
        trigger: row,
        start: "top 65%",
        end: "bottom 35%",
        onEnter: () => {
          if (window.innerWidth < 992) setActiveStoryCategory(idx);
        },
        onEnterBack: () => {
          if (window.innerWidth < 992) setActiveStoryCategory(idx);
        }
      });

      if (idx === 0) return; // Row 1 is smoothly revealed during the Hero -> Section 2 handoff
      const textCol = row.querySelector(".aqua-story__text-col");
      const cardCol = row.querySelector(".aqua-story__card-col");

      if (textCol) {
        gsap.fromTo(textCol,
          { opacity: 0.3, y: 35 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: {
              trigger: row,
              start: "top 70%",
              end: "top 30%",
              scrub: 0.4
            }
          }
        );
      }
      if (cardCol) {
        gsap.fromTo(cardCol,
          { opacity: 0.35, scale: 0.95, y: 25 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: {
              trigger: row,
              start: "top 70%",
              end: "top 30%",
              scrub: 0.4
            }
          }
        );
      }
    });

    // Service Partners continuous customer mobility flow (Customer 1 -> 2 -> 3)
    const gigRow = storySection.querySelector('[data-story-row="3"]');
    if (gigRow && journeySteps.length > 0) {
      ScrollTrigger.create({
        trigger: gigRow,
        start: "top 60%",
        end: "bottom 40%",
        onUpdate: (self) => {
          const p = self.progress;
          const activeStep = p < 0.33 ? 1 : (p < 0.66 ? 2 : 3);
          journeySteps.forEach(step => {
            const stepNum = parseInt(step.getAttribute("data-journey-step"));
            if (stepNum <= activeStep) step.classList.add("is-active");
            else step.classList.remove("is-active");
          });
        }
      });
    }
  }


    // 11. PINNED USP FEATURE SHOWCASE & SYNCHRONIZED SCROLL SCRUBBER
  // -------------------------------------------------------------
  const uspSection = document.querySelector("[data-usp]");
  if (uspSection) {
    const uspList = uspSection.querySelector(".usp__list");
    const uspMask = uspSection.querySelector(".usp__list-mask") || uspList?.parentElement;
    const uspItems = Array.from(uspSection.querySelectorAll("[data-usp-item]"));
    const uspMedias = Array.from(uspSection.querySelectorAll("[data-usp-media]"));
    const reticles = Array.from(document.querySelectorAll(".hardware-reticle"));
    let currentUspIndex = -1;

    // Zoom presets per feature (Apple camera pans)
    const zoomPresets = {
      swap: { scale: 1.05, xPercent: -3, yPercent: -2, activeReticle: "battery" },
      power: { scale: 1.10, xPercent: 3, yPercent: -4, activeReticle: "motor" },
      storage: { scale: 1.06, xPercent: 0, yPercent: 2, activeReticle: null },
      silence: { scale: 1.05, xPercent: 2, yPercent: -2, activeReticle: null },
      maintenance: { scale: 1.08, xPercent: -2, yPercent: -3, activeReticle: "suspension" },
      personalities: { scale: 1.10, xPercent: -4, yPercent: 3, activeReticle: "cockpit" },
      design: { scale: 1.0, xPercent: 0, yPercent: 0, activeReticle: null }
    };

    function updateUspPosition(targetIndex, smooth = true) {
      if (!uspList || !uspItems[targetIndex]) return;
      const activeItem = uspItems[targetIndex];
      const maskHeight = uspMask ? uspMask.clientHeight : 380;
      const itemTop = activeItem.offsetTop;
      const itemHeight = activeItem.offsetHeight;

      // Smoothly center the active item in the viewing mask
      const targetY = (maskHeight / 2) - (itemTop + itemHeight / 2);

      if (smooth) {
        gsap.to(uspList, {
          y: targetY,
          duration: 0.5,
          ease: "power2.out",
          overwrite: "auto"
        });
      } else {
        gsap.set(uspList, { y: targetY });
      }
    }

    function setUspActiveIndex(index) {
      if (index < 0 || index >= uspItems.length) return;
      if (index === currentUspIndex) return;
      currentUspIndex = index;

      const activeItem = uspItems[index];
      const itemId = activeItem.getAttribute("data-usp-item");

      // 1. Text Items: Highlight active item, dim others
      uspItems.forEach((it, i) => {
        const isActive = i === index;
        it.classList.toggle("is-active", isActive);
      });

      // 2. Smoothly scroll/translate the left list to center the highlighted item
      updateUspPosition(index, true);

      // 3. Media Frame: Fixed in place, cross-fade to active media and image
      uspMedias.forEach((m) => {
        const isActive = m.getAttribute("data-usp-media") === itemId;
        m.classList.toggle("is-active", isActive);
        const vid = m.querySelector("video");
        if (vid) {
          if (isActive) vid.play().catch(() => {});
          else vid.pause();
        }

        // Apple-style camera zoom into active media
        if (isActive && zoomPresets[itemId]) {
          const target = m.querySelector("img, video");
          if (target) {
            gsap.fromTo(target, 
              { scale: 1.08 },
              {
                scale: zoomPresets[itemId].scale,
                xPercent: zoomPresets[itemId].xPercent,
                yPercent: zoomPresets[itemId].yPercent,
                duration: 0.8,
                ease: "uncommon",
              }
            );
          }
        }
      });

      // Highlight active reticle if present
      const activeReticleKey = zoomPresets[itemId]?.activeReticle;
      reticles.forEach((r) => {
        r.classList.toggle("is-active", r.getAttribute("data-reticle") === activeReticleKey);
      });
    }

    // Initialize with first item active and centered
    setUspActiveIndex(0);
    setTimeout(() => updateUspPosition(0, false), 150);

    // PINNED ScrollTrigger:
    // Section stays pinned until the user scrolls through all 7 features to the last one ("Confident by design")
    const pinDistance = (uspItems.length) * 650;

    const uspST = ScrollTrigger.create({
      trigger: uspSection,
      start: "top top",
      end: "+=" + pinDistance,
      pin: true,
      anticipatePin: 1,
      scrub: 0.4,
      onUpdate: (self) => {
        const progress = Math.max(0, Math.min(1, self.progress));
        const step = Math.min(uspItems.length - 1, Math.floor(progress * uspItems.length));
        setUspActiveIndex(step);
      },
      onLeave: () => {
        // When unpinning after the 7th item, ensure the 7th item ("Confident by design") stays locked active
        setUspActiveIndex(uspItems.length - 1);
      },
      onEnterBack: () => {
        setUspActiveIndex(uspItems.length - 1);
      }
    });

    // Clicking any item scrolls directly to that item in the pinned section
    uspItems.forEach((item, idx) => {
      item.addEventListener("click", () => {
        const targetProgress = idx / (uspItems.length - 1);
        const targetScroll = uspST.start + targetProgress * pinDistance;
        if (window.lenis) {
          window.lenis.scrollTo(targetScroll, { duration: 1.0 });
        } else {
          window.scrollTo({ top: targetScroll, behavior: "smooth" });
        }
      });
    });

    // Reticle click support
    reticles.forEach((reticle) => {
      reticle.addEventListener("click", () => {
        const key = reticle.getAttribute("data-reticle");
        let targetIdx = -1;
        if (key === "battery") targetIdx = 0;
        else if (key === "motor") targetIdx = 1;
        else if (key === "cockpit") targetIdx = 5;
        else if (key === "suspension") targetIdx = 4;
        
        if (targetIdx >= 0) {
          const targetProgress = targetIdx / (uspItems.length - 1);
          const targetScroll = uspST.start + targetProgress * pinDistance;
          if (window.lenis) {
            window.lenis.scrollTo(targetScroll, { duration: 1.0 });
          } else {
            window.scrollTo({ top: targetScroll, behavior: "smooth" });
          }
        }
      });
    });

    window.addEventListener("resize", () => {
      if (currentUspIndex >= 0) updateUspPosition(currentUspIndex, false);
    });
  }

  // -------------------------------------------------------------
  // 12. STORY TEASER ("SOME PEOPLE WAIT...") & COORDINATES
  // -------------------------------------------------------------
  const aboutSec = document.querySelector(".about");
  if (aboutSec) {
    const aboutTitle = aboutSec.querySelector(".heading-l");
    const drawPath = aboutSec.querySelector("[data-draw-scroll-path]");

    if (aboutTitle) {
      gsap.from(aboutTitle, {
        scrollTrigger: {
          trigger: aboutSec,
          start: "top 70%",
        },
        y: 40,
        opacity: 0,
        duration: 0.9,
      });
    }

    if (drawPath) {
      const pathLength = drawPath.getTotalLength ? drawPath.getTotalLength() : 1000;
      drawPath.style.strokeDasharray = pathLength;
      drawPath.style.strokeDashoffset = pathLength;

      gsap.to(drawPath, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: {
          trigger: aboutSec,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        }
      });
    }
  }

  // -------------------------------------------------------------
  // 13. SPLIT SECTIONS (BUILT FOR ENDURO / READY FOR RACING)
  // -------------------------------------------------------------
  const enduroImages = document.querySelectorAll(".enduro-content_img");
  enduroImages.forEach((imgWrap) => {
    const img = imgWrap.querySelector("img");
    if (!img) return;

    gsap.fromTo(
      img,
      { scale: 1.1, y: 20 },
      {
        scale: 1,
        y: -20,
        ease: "none",
        scrollTrigger: {
          trigger: imgWrap,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        }
      }
    );
  });

  // -------------------------------------------------------------
  // 14. DRAGGABLE MARQUEE FILMSTRIP
  // -------------------------------------------------------------
  const marqueeWrap = document.querySelector("[data-draggable-marquee-init]");
  if (marqueeWrap && typeof Draggable !== "undefined") {
    const marqueeList = marqueeWrap.querySelector("[data-draggable-marquee-list]");
    if (marqueeList) {
      Draggable.create(marqueeList, {
        type: "x",
        inertia: true,
        bounds: marqueeWrap,
        edgeResistance: 0.65,
        cursor: "grab",
        activeCursor: "grabbing",
      });

      // Track vertical scroll position with slight offset
      gsap.to(marqueeList, {
        xPercent: -20,
        ease: "none",
        scrollTrigger: {
          trigger: marqueeWrap,
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        }
      });
    }
  }

  // -------------------------------------------------------------
  // 15. 50-TICK SCROLL INDICATOR & 360 PRODUCT SPIN
  // -------------------------------------------------------------
  const linesContainer = document.getElementById("scrollLines");
  const scrollSec = document.querySelector("[data-scroll-indicator-section]");
  const indicatorLabelStart = document.querySelector(".parallax-scroll-indicator_label:first-child");

  if (linesContainer && scrollSec) {
    const count = 50;
    linesContainer.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const span = document.createElement("span");
      span.className = "scroll-indicator__line";
      linesContainer.appendChild(span);
    }
    const lines = Array.from(linesContainer.querySelectorAll(".scroll-indicator__line"));

    ScrollTrigger.create({
      trigger: scrollSec,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const activeIdx = Math.floor(self.progress * (count - 1));
        lines.forEach((l, i) => {
          l.classList.toggle("is-active", i <= activeIdx);
        });
        if (indicatorLabelStart) {
          const numStr = String(activeIdx + 1).padStart(2, "0");
          indicatorLabelStart.textContent = numStr + "/50";
        }
      }
    });
  }

  // -------------------------------------------------------------
  // 16. MULTI-LAYER PARALLAX HERO ("BE THE FIRST ON THE LINE")
  // -------------------------------------------------------------
  const parallaxLayers = document.querySelectorAll(".parallax__layer-group");
  if (parallaxLayers.length && scrollSec) {
    const speeds = [0.15, 0.4, 0.75, 1.15, 1.25];
    parallaxLayers.forEach((layer, idx) => {
      const speed = speeds[idx] || 0.5;
      gsap.fromTo(
        layer,
        { y: 0 },
        {
          y: -120 * speed,
          ease: "none",
          scrollTrigger: {
            trigger: scrollSec,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          }
        }
      );
    });
  }

  // -------------------------------------------------------------
  // 17. RELEASE VIDEO LIGHTBOX MODAL
  // -------------------------------------------------------------
  const lightbox = document.querySelector(".bunny-lightbox");
  const lightboxVideo = lightbox ? lightbox.querySelector("video") : null;
  const lightboxCloseBtns = document.querySelectorAll('[data-bunny-lightbox-control="close"], .bunny-lightbox__close');
  const videoCards = document.querySelectorAll('[data-bunny-lightbox-control="open"], .mini-showreel__card');
  const playPauseBtns = lightbox ? lightbox.querySelectorAll('[data-player-control="playpause"]') : [];
  const muteBtn = lightbox ? lightbox.querySelector('[data-player-control="mute"]') : null;
  const fullscreenBtn = lightbox ? lightbox.querySelector('[data-player-control="fullscreen"]') : null;
  const timeProgress = lightbox ? lightbox.querySelector("[data-player-time-progress]") : null;
  const timeDuration = lightbox ? lightbox.querySelector("[data-player-time-duration]") : null;
  const timelineProgress = lightbox ? lightbox.querySelector("[data-player-progress]") : null;
  const timelineBar = lightbox ? lightbox.querySelector(".bunny-lightbox-player__timeline, [data-player-timeline]") : null;

  const RELEASE_VIDEO_SRC = resolveCdnMediaSrc("assets/asmr_promec_laptop.mp4");

  function updatePlayPauseIcons(isPaused) {
    if (!lightbox) return;
    const pauseSvgs = lightbox.querySelectorAll(".bunny-pause-svg, .bunny-player__pause-svg");
    const playSvgs = lightbox.querySelectorAll(".bunny-play-svg, .bunny-player__play-svg");
    pauseSvgs.forEach((svg) => (svg.style.display = isPaused ? "none" : "block"));
    playSvgs.forEach((svg) => (svg.style.display = isPaused ? "block" : "none"));
  }

  function updateMuteIcons(isMuted) {
    if (!lightbox) return;
    const volUp = lightbox.querySelector(".bunny-volume-up-svg, .bunny-player__volume-up-svg");
    const volMute = lightbox.querySelector(".bunny-volume-mute-svg, .bunny-player__volume-mute-svg");
    if (volUp) volUp.style.display = isMuted ? "none" : "block";
    if (volMute) volMute.style.display = isMuted ? "block" : "none";
  }

  function openLightbox() {
    if (!lightbox || !lightboxVideo) return;
    if (!lightboxVideo.currentSrc && !lightboxVideo.src) {
      lightboxVideo.load();
    }
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";
    lightboxVideo.currentTime = 0;
    lightboxVideo.muted = false;
    updateMuteIcons(false);

    const playPromise = lightboxVideo.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          updatePlayPauseIcons(false);
        })
        .catch((err) => {
          console.warn("Autoplay with sound blocked by browser, trying muted play:", err);
          lightboxVideo.muted = true;
          updateMuteIcons(true);
          lightboxVideo.play().then(() => {
            updatePlayPauseIcons(false);
          }).catch(() => {
            updatePlayPauseIcons(true);
          });
        });
    }
  }

  function closeLightbox() {
    if (!lightbox || !lightboxVideo) return;
    lightbox.classList.remove("is-open");
    document.body.style.overflow = "";
    lightboxVideo.pause();
    updatePlayPauseIcons(true);
  }

  videoCards.forEach((card) => {
    card.addEventListener("click", (e) => {
      e.preventDefault();
      openLightbox();
    });
  });

  lightboxCloseBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeLightbox();
    });
  });

  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target.classList.contains("bunny-lightbox__dark") || e.target === lightbox) {
        closeLightbox();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox && lightbox.classList.contains("is-open")) {
      closeLightbox();
    }
  });

  playPauseBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!lightboxVideo) return;
      if (lightboxVideo.paused) {
        lightboxVideo.play();
      }
    });
  });

  if (lightboxVideo) {
    lightboxVideo.addEventListener("click", (e) => {
      e.stopPropagation();
      if (lightboxVideo.paused) {
        lightboxVideo.play().catch(() => {});
        updatePlayPauseIcons(false);
      } else {
        lightboxVideo.pause();
        updatePlayPauseIcons(true);
      }
    });

    lightboxVideo.addEventListener("volumechange", () => {
      updateMuteIcons(lightboxVideo.muted);
    });
  }

  if (muteBtn && lightboxVideo) {
    muteBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      lightboxVideo.muted = !lightboxVideo.muted;
      if (!lightboxVideo.muted && lightboxVideo.paused) {
        lightboxVideo.play().catch(() => {});
      }
      updateMuteIcons(lightboxVideo.muted);
    });
  }

  if (fullscreenBtn && lightboxVideo) {
    fullscreenBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (!fsEl) {
        if (typeof lightbox.requestFullscreen === "function") {
          lightbox.requestFullscreen().catch(() => {
            if (typeof lightboxVideo.webkitEnterFullscreen === "function") {
              lightboxVideo.webkitEnterFullscreen();
            }
          });
        } else if (typeof lightbox.webkitRequestFullscreen === "function") {
          lightbox.webkitRequestFullscreen();
        } else if (typeof lightboxVideo.webkitEnterFullscreen === "function") {
          lightboxVideo.webkitEnterFullscreen();
        } else if (typeof lightboxVideo.requestFullscreen === "function") {
          lightboxVideo.requestFullscreen().catch(() => {});
        }
      } else {
        if (typeof document.exitFullscreen === "function") {
          document.exitFullscreen().catch(() => {});
        } else if (typeof document.webkitExitFullscreen === "function") {
          document.webkitExitFullscreen();
        }
      }
    });
  }

  if (lightboxVideo) {
    function syncLightboxTimeline() {
      const curr = lightboxVideo.currentTime || 0;
      const dur = (lightboxVideo.duration && !isNaN(lightboxVideo.duration)) ? lightboxVideo.duration : 24;
      if (timeProgress) {
        const m = Math.floor(curr / 60);
        const s = Math.floor(curr % 60);
        timeProgress.textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
      }
      if (timeDuration) {
        const dm = Math.floor(dur / 60);
        const ds = Math.floor(dur % 60);
        timeDuration.textContent = String(dm).padStart(2, "0") + ":" + String(ds).padStart(2, "0");
      }
      if (timelineProgress) {
        const pct = Math.max(0, Math.min(100, (curr / dur) * 100));
        timelineProgress.style.width = pct + "%";
      }
    }

    lightboxVideo.addEventListener("loadedmetadata", syncLightboxTimeline);
    lightboxVideo.addEventListener("timeupdate", syncLightboxTimeline);

    if (timelineBar) {
      let isScrubbing = false;

      function seekFromClientX(clientX) {
        const rect = timelineBar.getBoundingClientRect();
        if (!rect.width) return;
        const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const dur = (lightboxVideo.duration && !isNaN(lightboxVideo.duration)) ? lightboxVideo.duration : 24;
        lightboxVideo.currentTime = pct * dur;
        syncLightboxTimeline();
      }

      timelineBar.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        isScrubbing = true;
        if (timelineBar.setPointerCapture) {
          try { timelineBar.setPointerCapture(e.pointerId); } catch (_) {}
        }
        seekFromClientX(e.clientX);
      });

      timelineBar.addEventListener("pointermove", (e) => {
        if (!isScrubbing) return;
        e.preventDefault();
        seekFromClientX(e.clientX);
      });

      const stopScrub = (e) => {
        if (!isScrubbing) return;
        isScrubbing = false;
        if (e && timelineBar.releasePointerCapture) {
          try { timelineBar.releasePointerCapture(e.pointerId); } catch (_) {}
        }
      };

      timelineBar.addEventListener("pointerup", stopScrub);
      timelineBar.addEventListener("pointercancel", stopScrub);
      timelineBar.addEventListener("click", (e) => {
        e.stopPropagation();
        seekFromClientX(e.clientX);
      });
    }
  }

  // -------------------------------------------------------------
  // 18. PRE-ORDER CONFIGURATOR DRAWER MODAL
  // -------------------------------------------------------------
  const configDrawer = document.getElementById("configuratorDrawer");
  const configCloseBtns = document.querySelectorAll("[data-config-close]");
  const configTriggers = document.querySelectorAll(
    'a[href="/pre-order"], .theme-yellow, [data-modal-target], [aria-label="Configure now"], [aria-label="Pre-order now"], [aria-label="Pre-order"]'
  );

  function openConfigurator() {
    if (!configDrawer) return;
    configDrawer.classList.add("is-open");
    configDrawer.setAttribute("aria-hidden", "false");
  }

  function closeConfigurator() {
    if (!configDrawer) return;
    configDrawer.classList.remove("is-open");
    configDrawer.setAttribute("aria-hidden", "true");
  }

  configTriggers.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const href = btn.getAttribute("href");
      if (href === "/pre-order" || btn.innerText.includes("Configure") || btn.innerText.includes("Pre-order")) {
        e.preventDefault();
        openConfigurator();
      }
    });
  });

  configCloseBtns.forEach((btn) => {
    btn.addEventListener("click", closeConfigurator);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeConfigurator();
      closeLightbox();
    }
  });

  // Livery & Battery option selection
  const liveryCards = document.querySelectorAll("[data-livery]");
  const bikeImg = document.getElementById("configBikeImg");

  liveryCards.forEach((card) => {
    card.addEventListener("click", () => {
      liveryCards.forEach((c) => c.classList.remove("is-selected"));
      card.classList.add("is-selected");
      const livery = card.getAttribute("data-livery");
      if (bikeImg) {
        if (livery === "stealth") {
          bikeImg.style.filter = "grayscale(100%) contrast(110%) brightness(85%)";
        } else {
          bikeImg.style.filter = "none";
        }
      }
    });
  });

  const batteryCards = document.querySelectorAll("[data-battery]");
  batteryCards.forEach((card) => {
    card.addEventListener("click", () => {
      batteryCards.forEach((c) => c.classList.remove("is-selected"));
      card.classList.add("is-selected");
    });
  });

  const addonCards = document.querySelectorAll("[data-addon]");
  addonCards.forEach((card) => {
    card.addEventListener("click", () => {
      card.classList.toggle("is-selected");
    });
  });

  // Configurator form submission
  const configSubmitBtn = document.getElementById("configSubmitBtn");
  const configFormBody = document.getElementById("configFormBody");
  const configFooter = document.getElementById("configFooter");
  const configConfirmation = document.getElementById("configConfirmation");
  const confirmUserName = document.getElementById("confirmUserName");
  const confirmOrderId = document.getElementById("confirmOrderId");

  if (configSubmitBtn) {
    configSubmitBtn.addEventListener("click", () => {
      const nameInput = document.getElementById("configName");
      const emailInput = document.getElementById("configEmail");

      if (!nameInput.value || !emailInput.value) {
        showToast("Please enter your name and email address.");
        nameInput.focus();
        return;
      }

      configSubmitBtn.textContent = "Processing...";
      configSubmitBtn.disabled = true;

      setTimeout(() => {
        configSubmitBtn.disabled = false;
        configSubmitBtn.textContent = "Reserve EXR";

        if (confirmUserName) confirmUserName.textContent = nameInput.value;
        if (confirmOrderId) {
          const rand = Math.floor(1000 + Math.random() * 9000);
          confirmOrderId.textContent = "RDN-2026-EXR-" + rand;
        }

        if (configFormBody) configFormBody.style.display = "none";
        if (configFooter) configFooter.style.display = "none";
        if (configConfirmation) configConfirmation.classList.add("is-active");

        showToast("Radian EXR reserved successfully!");
      }, 1000);
    });
  }

  // -------------------------------------------------------------
  // 19. NEWSLETTER FORM SUBMISSION
  // -------------------------------------------------------------
  const newsletterForm = document.getElementById("wf-form-Newsletter-footer");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = newsletterForm.querySelector('input[type="email"]');
      if (email && email.value) {
        showToast("You're in! We'll keep you updated on what's next.");
        email.value = "";
        const doneBox = document.querySelector(".form-notifcation.w-form-done");
        if (doneBox) doneBox.style.display = "flex";
      }
    });
  }

  // -------------------------------------------------------------
  // 19B. COMPREHENSIVE UNIVERSAL SECTION REVEAL ANIMATIONS
  // Delivers premium, coordinated scroll entrance reveals for
  // EACH AND EVERY section of the Promec AquaForce landing page.
  // -------------------------------------------------------------
  function initUniversalSectionReveals() {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Helper to safely clear inline transforms and opacity after reveal finishes
    const clearPropsOnDone = (elements) => {
      if (!elements) return;
      gsap.set(elements, { clearProps: "transform,opacity" });
    };

    // -----------------------------------------------------------
    // SECTION 2: MULTIPLE POSSIBILITIES (#applications)
    // -----------------------------------------------------------
    const appsSection = document.getElementById("applications");
    if (appsSection) {
      const headingCol = appsSection.querySelector(".promec-possibilities__heading-col");
      const infoCol = appsSection.querySelector(".promec-possibilities__info-col");
      const cards = appsSection.querySelectorAll(".promec-possibilities__card");

      const appsTl = gsap.timeline({
        scrollTrigger: {
          trigger: appsSection,
          start: "top 78%",
          once: true,
        }
      });

      if (headingCol || infoCol) {
        const headerEls = [headingCol, infoCol].filter(Boolean);
        appsTl.fromTo(
          headerEls,
          { opacity: 0, y: 35 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            stagger: 0.12,
            ease: "power2.out",
            onComplete: () => clearPropsOnDone(headerEls)
          }
        );
      }

      if (cards.length > 0) {
        appsTl.fromTo(
          cards,
          { opacity: 0, y: 45, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.8,
            stagger: 0.1,
            ease: "power2.out",
            onComplete: () => clearPropsOnDone(cards)
          },
          "-=0.45"
        );
      }
    }

    // -----------------------------------------------------------
    // SECTION 3: 360° WASHER ROTATION (#washer-rotation)
    // -----------------------------------------------------------
    const rotationSection = document.getElementById("washer-rotation");
    if (rotationSection) {
      const headline = rotationSection.querySelector(".promec-rotation-headline");
      const card = rotationSection.querySelector(".promec-rotation-card");

      const rotTl = gsap.timeline({
        scrollTrigger: {
          trigger: rotationSection,
          start: "top 75%",
          once: true,
        }
      });

      if (headline) {
        rotTl.fromTo(
          headline,
          { opacity: 0, y: 40 },
          { opacity: 1, y: 0, duration: 0.85, ease: "power2.out", onComplete: () => clearPropsOnDone(headline) }
        );
      }

      if (card) {
        rotTl.fromTo(
          card,
          { opacity: 0, y: 35, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: "power2.out", onComplete: () => clearPropsOnDone(card) },
          "-=0.5"
        );
      }
    }

    // -----------------------------------------------------------
    // SECTION 4: KEY FEATURES SHOWCASE (#why-aquaforce)
    // -----------------------------------------------------------
    const whySection = document.getElementById("why-aquaforce");
    if (whySection) {
      const kfLeft = whySection.querySelector(".promec-key-features__left");
      const kfRight = whySection.querySelector(".promec-key-features__right");

      if (kfLeft || kfRight) {
        const kfTl = gsap.timeline({
          scrollTrigger: {
            trigger: whySection,
            start: "top 78%",
            once: true,
          }
        });
        if (kfLeft) {
          kfTl.fromTo(
            kfLeft,
            { opacity: 0, x: -30 },
            { opacity: 1, x: 0, duration: 0.85, ease: "power2.out", onComplete: () => clearPropsOnDone(kfLeft) }
          );
        }
        if (kfRight) {
          kfTl.fromTo(
            kfRight,
            { opacity: 0, x: 30, scale: 0.98 },
            { opacity: 1, x: 0, scale: 1, duration: 0.85, ease: "power2.out", onComplete: () => clearPropsOnDone(kfRight) },
            "-=0.6"
          );
        }
      }
    }

    // -----------------------------------------------------------
    // SECTION 5: ENGINEERING & HERITAGE SHOWCASE (#engineering)
    // -----------------------------------------------------------
    const engSection = document.getElementById("engineering");
    if (engSection) {
      const marqueeWrap = engSection.querySelector(".aqua-engineering__marquee-wrap");
      const divider = engSection.querySelector(".aqua-engineering__divider");
      const heading = engSection.querySelector(".aqua-engineering__heading");
      const textCols = engSection.querySelectorAll(".aqua-engineering__text-col");

      if (heading || textCols.length > 0) {
        const narrativeEls = [heading, ...textCols].filter(Boolean);
        gsap.fromTo(
          narrativeEls,
          { opacity: 0, y: 35 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            stagger: 0.14,
            ease: "power2.out",
            scrollTrigger: {
              trigger: engSection,
              start: "top 80%",
              once: true,
            },
            onComplete: () => clearPropsOnDone(narrativeEls)
          }
        );
      }

      if (divider) {
        gsap.fromTo(
          divider,
          { scaleX: 0, transformOrigin: "left center" },
          {
            scaleX: 1,
            duration: 0.9,
            ease: "power2.out",
            scrollTrigger: {
              trigger: divider,
              start: "top 85%",
              once: true,
            }
          }
        );
      }

      if (marqueeWrap) {
        gsap.fromTo(
          marqueeWrap,
          { opacity: 0, y: 25 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: {
              trigger: marqueeWrap,
              start: "top 85%",
              once: true,
            },
            onComplete: () => clearPropsOnDone(marqueeWrap)
          }
        );
      }

      // Scroll-triggered highlight sweep for #engineering black text highlights
      const highlightSpans = Array.from(
        engSection.querySelectorAll(".aqua-engineering__lead-highlight")
      );
      if (highlightSpans.length > 0) {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const prepared = highlightSpans.map((span) => {
          const startPin = span.querySelector(".aqua-highlight-pin--start");
          const endPin = span.querySelector(".aqua-highlight-pin--end");

          // Extract text nodes inside span while keeping pins intact
          const textChunks = [];
          span.childNodes.forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE) {
              textChunks.push(node.textContent || "");
            }
          });
          const fullText = textChunks.join("");
          const tokens = fullText.match(/\S+\s*/g) || [fullText];

          span.innerHTML = "";
          if (startPin) span.appendChild(startPin);

          const wordEls = tokens.map((tok, idx) => {
            const w = document.createElement("span");
            w.className = "aqua-hl-word";
            if (idx === 0) w.classList.add("aqua-hl-word--first");
            if (idx === tokens.length - 1) w.classList.add("aqua-hl-word--last");
            w.textContent = tok;
            span.appendChild(w);
            return w;
          });

          if (endPin) span.appendChild(endPin);

          if (reducedMotion) {
            span.classList.add("is-hl-ready", "is-highlight-complete");
            if (startPin) startPin.classList.add("is-visible");
            if (endPin) endPin.classList.add("is-visible");
            wordEls.forEach((w) => w.classList.add("is-lit"));
          } else {
            span.classList.add("is-hl-ready");
          }

          return { span, startPin, endPin, wordEls };
        });

        if (!reducedMotion && "IntersectionObserver" in window) {
          let hasAnimated = false;
          const playHighlightSequence = () => {
            if (hasAnimated) return;
            hasAnimated = true;

            let offsetMs = 320;
            const stepMs = 68;

            prepared.forEach(({ span, startPin, endPin, wordEls }) => {
              const phraseStart = offsetMs;
              setTimeout(() => {
                if (startPin) startPin.classList.add("is-visible");
              }, Math.max(0, phraseStart - 40));

              wordEls.forEach((wordEl, idx) => {
                setTimeout(() => {
                  wordEl.classList.add("is-lit");
                }, phraseStart + idx * stepMs);
              });

              const phraseEnd = phraseStart + wordEls.length * stepMs + 160;
              setTimeout(() => {
                if (endPin) endPin.classList.add("is-visible");
                span.classList.add("is-highlight-complete");
              }, phraseEnd);

              offsetMs = phraseEnd + 110;
            });
          };

          const gridEl = engSection.querySelector(".aqua-engineering__grid") || engSection;
          const obs = new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  playHighlightSequence();
                  obs.disconnect();
                }
              });
            },
            { threshold: 0.2 }
          );
          obs.observe(gridEl);
        } else if (!reducedMotion) {
          prepared.forEach(({ span, startPin, endPin, wordEls }) => {
            span.classList.add("is-highlight-complete");
            if (startPin) startPin.classList.add("is-visible");
            if (endPin) endPin.classList.add("is-visible");
            wordEls.forEach((w) => w.classList.add("is-lit"));
          });
        }
      }
    }

    // -----------------------------------------------------------
    // SECTION 6: FLOATING TILES PORTFOLIO SCATTER (#portfolio-scatter)
    // -----------------------------------------------------------
    const scatterSection = document.getElementById("portfolio-scatter");
    if (scatterSection) {
      const tilesStage = scatterSection.querySelector(".promec-scatter__tiles-stage");
      const headlineWrap = scatterSection.querySelector(".promec-scatter__headline-wrap");
      const headlineLines = scatterSection.querySelectorAll(".promec-scatter__line");

      if (tilesStage) {
        gsap.fromTo(
          tilesStage,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 1.0,
            ease: "power2.out",
            scrollTrigger: {
              trigger: scatterSection,
              start: "top 82%",
              once: true,
            },
            onComplete: () => clearPropsOnDone(tilesStage)
          }
        );
      }

      if (headlineLines.length > 0) {
        gsap.fromTo(
          headlineLines,
          { opacity: 0, y: 40 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            stagger: 0.15,
            ease: "power2.out",
            scrollTrigger: {
              trigger: headlineWrap || scatterSection,
              start: "top 82%",
              once: true,
            },
            onComplete: () => clearPropsOnDone(headlineLines)
          }
        );
      }
    }

    // -----------------------------------------------------------
    // SECTION 7: TESTIMONIALS SHOWCASE (#testimonials)
    // -----------------------------------------------------------
    const testimonialsSection = document.getElementById("testimonials");
    if (testimonialsSection) {
      const leftCol = testimonialsSection.querySelector(".aqua-testimonials__left");
      const rightCol = testimonialsSection.querySelector(".aqua-testimonials__right");

      const testTl = gsap.timeline({
        scrollTrigger: {
          trigger: testimonialsSection,
          start: "top 76%",
          once: true,
        }
      });

      if (leftCol) {
        testTl.fromTo(
          leftCol,
          { opacity: 0, y: 40 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: "power2.out",
            onComplete: () => clearPropsOnDone(leftCol)
          }
        );
      }

      if (rightCol) {
        testTl.fromTo(
          rightCol,
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: "power2.out",
            onComplete: () => clearPropsOnDone(rightCol)
          },
          "-=0.55"
        );
      }
    }

    // -----------------------------------------------------------
    // SECTION 8: CTA PRODUCT BANNER (#cta-banner)
    // -----------------------------------------------------------
    const ctaSection = document.getElementById("cta-banner");
    if (ctaSection) {
      const ctaCard = ctaSection.querySelector(".aqua-cta-card");
      const ctaContentEls = ctaSection.querySelectorAll(
        ".aqua-cta-card__heading, .aqua-cta-card__desc, .aqua-cta-card__actions"
      );
      const ctaVisual = ctaSection.querySelector(".aqua-cta-card__visual, .aqua-cta-card__img");

      const ctaTl = gsap.timeline({
        scrollTrigger: {
          trigger: ctaSection,
          start: "top 78%",
          once: true,
        }
      });

      if (ctaCard) {
        ctaTl.fromTo(
          ctaCard,
          { opacity: 0, y: 40, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.8,
            ease: "power2.out",
            onComplete: () => clearPropsOnDone(ctaCard)
          }
        );
      }

      if (ctaContentEls.length > 0) {
        ctaTl.fromTo(
          ctaContentEls,
          { opacity: 0, y: 25 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.1,
            ease: "power2.out",
            onComplete: () => clearPropsOnDone(ctaContentEls)
          },
          "-=0.5"
        );
      }

      if (ctaVisual) {
        ctaTl.fromTo(
          ctaVisual,
          { opacity: 0, y: 45, scale: 0.9 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.9,
            ease: "power2.out",
            onComplete: () => clearPropsOnDone(ctaVisual)
          },
          "-=0.6"
        );
      }
    }

    // -----------------------------------------------------------
    // SECTION 9: AQUAFORCE DARK FOOTER (#footer)
    // -----------------------------------------------------------
    const footerSection = document.getElementById("footer") || document.querySelector(".aqua-footer");
    if (footerSection) {
      const footerCols = footerSection.querySelectorAll(".aqua-footer__col");
      if (footerCols.length > 0) {
        gsap.fromTo(
          footerCols,
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            stagger: 0.1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: footerSection,
              start: "top 88%",
              once: true,
            },
            onComplete: () => clearPropsOnDone(footerCols)
          }
        );
      }
    }
  }

  initUniversalSectionReveals();

  // -------------------------------------------------------------
  // 20. SECTION 3: SOLUTIONS SHOWCASE INTERACTIVE CAROUSEL
  // -------------------------------------------------------------
  const showcaseCard = document.querySelector("[data-showcase-card]");
  if (showcaseCard) {
    const slides = showcaseCard.querySelectorAll(".aqua-showcase__slide");
    const dots = showcaseCard.querySelectorAll(".aqua-showcase__dot");
    const counterCurrent = showcaseCard.querySelector("[data-counter-current]");
    let activeIdx = 0;
    let autoPlayTimer = null;
    const total = slides.length;

    function goToSlide(targetIdx, animate = true) {
      if (targetIdx === activeIdx && slides[activeIdx].classList.contains("is-active")) return;
      activeIdx = (targetIdx + total) % total;

      slides.forEach((slide, i) => {
        const isActive = i === activeIdx;
        slide.classList.toggle("is-active", isActive);

        if (isActive && animate && typeof gsap !== "undefined") {
          const title = slide.querySelector(".aqua-showcase__slide-title");
          const desc = slide.querySelector(".aqua-showcase__slide-desc");
          if (title) {
            gsap.fromTo(title, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power2.out" });
          }
          if (desc) {
            gsap.fromTo(desc, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, delay: 0.08, ease: "power2.out" });
          }
        }
      });

      dots.forEach((dot, i) => {
        dot.classList.toggle("is-active", i === activeIdx);
      });

      if (counterCurrent) {
        counterCurrent.textContent = String(activeIdx + 1).padStart(2, "0");
      }
    }

    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const target = parseInt(dot.getAttribute("data-dot"), 10);
        if (!isNaN(target)) {
          goToSlide(target);
          resetAutoPlay();
        }
      });
    });

    // Touch Swipe support
    let touchStartX = 0;
    let touchEndX = 0;
    showcaseCard.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    showcaseCard.addEventListener("touchend", (e) => {
      touchEndX = e.changedTouches[0].screenX;
      const diff = touchEndX - touchStartX;
      if (Math.abs(diff) > 45) {
        if (diff < 0) {
          goToSlide(activeIdx + 1);
        } else {
          goToSlide(activeIdx - 1);
        }
        resetAutoPlay();
      }
    }, { passive: true });

    function startAutoPlay() {
      stopAutoPlay();
      autoPlayTimer = setInterval(() => {
        goToSlide(activeIdx + 1);
      }, 3200);
    }

    function stopAutoPlay() {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
    }

    function resetAutoPlay() {
      stopAutoPlay();
      startAutoPlay();
    }

    showcaseCard.addEventListener("mouseenter", stopAutoPlay);
    showcaseCard.addEventListener("mouseleave", startAutoPlay);

    // Scroll-driven card reveal as section text reaches center viewport
    if (typeof ScrollTrigger !== "undefined") {
      ScrollTrigger.create({
        trigger: ".aqua-showcase",
        start: "top 60%",
        end: "bottom 30%",
        onUpdate: (self) => {
          if (!showcaseCard.matches(":hover")) {
            const targetIdx = Math.min(total - 1, Math.floor(self.progress * total));
            if (targetIdx !== activeIdx) {
              goToSlide(targetIdx);
              resetAutoPlay();
            }
          }
        }
      });
    }

    startAutoPlay();
  }

  // -------------------------------------------------------------
  // 21. FULL FOOTER PARALLAX & WATERMARK BOTTOM-TO-TOP REVEAL
  //     (Matches Corporatecare GigFooter sticky curtain + spring curve)
  // -------------------------------------------------------------
  function initFooterParallax() {
    const footer = document.querySelector(".aqua-footer");
    const container = document.querySelector(".aqua-footer__container");
    const watermarkSpan = footer ? footer.querySelector(".aqua-footer__watermark span") : null;
    if (!footer || !container) return;

    const rmQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (rmQuery.matches) {
      container.style.transform = "";
      container.style.opacity = "";
      if (watermarkSpan) watermarkSpan.style.transform = "";
      return;
    }

    const stiffness = 220;
    const damping = 32;
    const mass = 0.4;

    let targetProgress = 0;
    let currentProgress = 0;
    let velocity = 0;
    let rafId = 0;
    let lastTime = 0;

    function applyVisuals(p) {
      const isDesktop = window.innerWidth >= 992;
      const startY = isDesktop ? -50 : 25;
      const startOpacity = isDesktop ? 0.85 : 0.9;

      const y = startY * (1 - p);
      const opacity = startOpacity + (1 - startOpacity) * p;
      container.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      container.style.opacity = opacity.toFixed(3);

      if (watermarkSpan) {
        const wmP = Math.min(1, Math.max(0, (p - 0.2) / 0.8));
        const wmY = 110 * (1 - wmP);
        watermarkSpan.style.transform = `translate3d(0, ${wmY.toFixed(2)}%, 0)`;
      }
    }

    function computeTargetProgress() {
      const vh = window.innerHeight || 1;
      const footerRect = footer.getBoundingClientRect();
      const footerHeight = Math.max(footerRect.height, 1);
      const useStickyCurtain = window.innerWidth >= 992;
      const prevEl = footer.previousElementSibling;

      if (useStickyCurtain && prevEl) {
        const prevBottom = prevEl.getBoundingClientRect().bottom;
        const uncovered = vh - prevBottom;
        targetProgress = Math.min(1, Math.max(0, uncovered / footerHeight));
      } else {
        const startEdge = vh * 0.92;
        const totalDistance = Math.max(startEdge - (vh - footerHeight), 1);
        targetProgress = Math.min(1, Math.max(0, (startEdge - footerRect.top) / totalDistance));
      }
    }

    function stepSpring(now) {
      let remaining = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;

      while (remaining > 0) {
        const dt = Math.min(remaining, 0.008);
        const force = stiffness * (targetProgress - currentProgress) - damping * velocity;
        velocity += (force / mass) * dt;
        currentProgress += velocity * dt;
        remaining -= dt;
      }

      if (Math.abs(targetProgress - currentProgress) < 0.0005 && Math.abs(velocity) < 0.0005) {
        currentProgress = targetProgress;
        velocity = 0;
        applyVisuals(currentProgress);
        rafId = 0;
        lastTime = 0;
        return;
      }

      applyVisuals(currentProgress);
      rafId = window.requestAnimationFrame(stepSpring);
    }

    function onScrollOrResize() {
      computeTargetProgress();
      if (!rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(stepSpring);
      }
    }

    computeTargetProgress();
    currentProgress = targetProgress;
    applyVisuals(currentProgress);

    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    if (lenis && typeof lenis.on === "function") {
      lenis.on("scroll", onScrollOrResize);
    }
  }

  initFooterParallax();

  // Pause off-screen infinite CSS marquees (#engineering & #testimonials) to cut GPU compositing/paint work
  function initOffscreenMarqueePause() {
    if (!("IntersectionObserver" in window)) return;
    const targets = document.querySelectorAll(".aqua-engineering__marquee-wrap, .aqua-testimonials__marquee-wrap");
    if (!targets.length) return;
    targets.forEach((el) => el.classList.add("is-offscreen"));
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
        });
      },
      { rootMargin: "150px 0px", threshold: 0.01 }
    );
    targets.forEach((el) => obs.observe(el));
  }
  initOffscreenMarqueePause();

  // -------------------------------------------------------------
  // 22. IMMERSIVE FLOATING TILES SCATTER PARALLAX (WOLVERINE EDITORIAL EFFECT)
  // -------------------------------------------------------------
  function initScatterParallax() {
    const scatterSection = document.getElementById("portfolio-scatter");
    if (!scatterSection || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const isMobile = window.innerWidth <= 767;
    const tiles = scatterSection.querySelectorAll(".promec-scatter__tile");
    if (!tiles.length) return;

    const scatterTl = gsap.timeline({
      scrollTrigger: {
        trigger: scatterSection,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    tiles.forEach((tile) => {
      const rawSpeed = parseFloat(tile.getAttribute("data-scatter-speed")) || 1.0;
      const travel = (isMobile ? 24 : 44) * rawSpeed;
      scatterTl.fromTo(
        tile,
        { y: -travel * 0.45 },
        { y: travel * 0.55, ease: "none" },
        0
      );
    });

    const headline = scatterSection.querySelector(".promec-scatter__headline");
    if (headline) {
      scatterTl.fromTo(headline, { opacity: 0.85 }, { opacity: 1, ease: "none" }, 0);
    }
  }

  initScatterParallax();

  // 360° Hardware Rotation Video Playback Controller (viewport-gated)
  function initRotationVideo() {
    const video = document.querySelector('.promec-rotation-viewport__video');
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("loop", "");
    video.setAttribute("autoplay", "");

    const playVideo = () => {
      if (video.networkState === HTMLMediaElement.NETWORK_EMPTY) {
        video.load();
      }
      if (video.paused) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
      }
    };

    const pauseVideo = () => {
      if (!video.paused) {
        video.pause();
      }
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              playVideo();
            } else {
              pauseVideo();
            }
          });
        },
        { rootMargin: "250px 0px", threshold: 0.01 }
      );
      observer.observe(video);
    } else {
      playVideo();
    }
  }

  initRotationVideo();

  // -------------------------------------------------------------
  // 24. 360° ROTATION SECTION INTERACTIVE FEATURE TABS (IMAGE 1 + IMAGE 3)
  // -------------------------------------------------------------
  function initRotationFeatureTabs() {
    const card = document.querySelector("[data-rotation-card]");
    if (!card) return;

    const tabs = card.querySelectorAll(".promec-rotation-tab");
    const titleEl = card.querySelector(".promec-rotation-card-title");
    const descEl = card.querySelector(".promec-rotation-card-desc");

    const featureData = [
      {
        title: "POWERFUL BATTERY OPERATION",
        desc: "High-voltage lithium cells deliver constant output throughout every wash cycle."
      },
      {
        title: "3 HOURS CONTINUOUS USE",
        desc: "Extended runtime for multiple vehicle cleaning sessions without interruption."
      },
      {
        title: "BUILT-IN PRESSURE PUMP",
        desc: "Precision engineering delivers 1400 PSI directly from an integrated internal pump."
      },
      {
        title: "NO POWER SOCKET REQUIRED",
        desc: "Complete operational freedom anywhere without relying on external power sources."
      },
      {
        title: "VEHICLE OPTIMISED",
        desc: "Precision nozzle for targeted cleaning on wheels, panels, and tight crevices."
      },
      {
        title: "CORDLESS & PORTABLE",
        desc: "Zero cables, lightweight chassis for easy maneuvering and transport in any vehicle trunk."
      }
    ];

    let activeIndex = 0;
    let autoTimer = null;
    let isUserPaused = false;

    function setFeature(index, animate = true) {
      if (index < 0 || index >= featureData.length) return;
      activeIndex = index;

      tabs.forEach((tab, i) => {
        const isActive = i === activeIndex;
        tab.classList.toggle("is-active", isActive);
        tab.setAttribute("aria-selected", isActive ? "true" : "false");
      });

      const data = featureData[activeIndex];
      if (!data) return;

      if (animate && typeof gsap !== "undefined" && titleEl && descEl) {
        gsap.to([titleEl, descEl], {
          opacity: 0,
          y: -6,
          duration: 0.15,
          onComplete: () => {
            titleEl.textContent = data.title;
            descEl.textContent = data.desc;
            gsap.fromTo(
              [titleEl, descEl],
              { opacity: 0, y: 8 },
              { opacity: 1, y: 0, duration: 0.25, stagger: 0.05, ease: "power2.out" }
            );
          }
        });
      } else {
        if (titleEl) titleEl.textContent = data.title;
        if (descEl) descEl.textContent = data.desc;
      }
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const idx = parseInt(tab.getAttribute("data-tab-index"), 10);
        if (!isNaN(idx)) {
          setFeature(idx, true);
          isUserPaused = true;
          stopAuto();
          // Resume auto-cycle after 8s of inactivity
          setTimeout(() => { isUserPaused = false; startAuto(); }, 8000);
        }
      });
    });

    function nextFeature() {
      if (isUserPaused) return;
      const nextIdx = (activeIndex + 1) % featureData.length;
      setFeature(nextIdx, true);
    }

    function startAuto() {
      stopAuto();
      autoTimer = setInterval(nextFeature, 4500);
    }

    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    card.addEventListener("mouseenter", () => { isUserPaused = true; stopAuto(); });
    card.addEventListener("mouseleave", () => { isUserPaused = false; startAuto(); });

    // IntersectionObserver for video and auto-cycle
    const rotationSec = document.getElementById("washer-rotation");
    if (rotationSec && "IntersectionObserver" in window) {
      const secObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              startAuto();
            } else {
              stopAuto();
            }
          });
        },
        { threshold: 0.2 }
      );
      secObserver.observe(rotationSec);
    }
  }

  // -------------------------------------------------------------
  // 24B. AQUAFORCE KEY FEATURES AUTO-CHANGING SHOWCASE
  // -------------------------------------------------------------
  function initKeyFeaturesAutoChange() {
    const section = document.querySelector(".promec-key-features-section") || document.getElementById("why-aquaforce");
    if (!section) return;

    const items = section.querySelectorAll(".promec-kf-item");
    const slides = section.querySelectorAll(".promec-kf-slide");
    if (items.length === 0 || slides.length === 0) return;

    let currentIndex = 0;
    let autoTimer = null;
    const CYCLE_DURATION = 2000; // ms per slide (2 seconds)

    function activateSlide(index) {
      if (index < 0 || index >= items.length) return;
      currentIndex = index;

      items.forEach((item, i) => {
        const isActive = i === currentIndex;
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-selected", isActive ? "true" : "false");

        const fill = item.querySelector(".promec-kf-item__progress-fill");
        if (fill) {
          fill.style.transition = "none";
          fill.style.width = "0%";
          if (isActive) {
            void fill.offsetHeight; // force reflow
            fill.style.transition = `width ${CYCLE_DURATION}ms linear`;
            fill.style.width = "100%";
          }
        }
      });

      slides.forEach((slide, i) => {
        const isActive = i === currentIndex;
        slide.classList.toggle("is-active", isActive);
      });
    }

    function nextSlide() {
      const next = (currentIndex + 1) % items.length;
      activateSlide(next);
    }

    function startAuto() {
      stopAuto();
      autoTimer = setInterval(nextSlide, CYCLE_DURATION);
    }

    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    // Manual click selection
    items.forEach((item) => {
      item.addEventListener("click", (e) => {
        e.preventDefault();
        const idx = parseInt(item.getAttribute("data-kf-index"), 10);
        if (!isNaN(idx) && idx !== currentIndex) {
          activateSlide(idx);
          startAuto();
        }
      });
    });

    activateSlide(currentIndex);
    startAuto();
  }

  // -------------------------------------------------------------
  // PROMEC SHOWCASE: REELS & CUSTOMER VIDEOS (INSTANT LAZY LOADING & MODAL)
  // -------------------------------------------------------------
  function initPromecVideoShowcases() {
    const modal = document.getElementById("promec-reel-modal");
    const modalVideo = document.getElementById("promec-modal-video");
    const modalPlayBtn = document.getElementById("promec-modal-play-btn");
    const modalMuteBtn = document.getElementById("promec-modal-mute-btn");
    const modalProgress = document.getElementById("promec-modal-progress");
    const modalProgressFill = document.getElementById("promec-modal-progress-fill");
    const modalIgLink = document.getElementById("promec-modal-ig-link");
    const closeBtns = modal ? modal.querySelectorAll("[data-close-modal]") : [];
    const carouselControllers = [];

    // Shared modal open/close functions
    function openModal(fullVideoSrc, igUrl, posterSrc) {
      if (!modal || !modalVideo) return;
      modalVideo.src = fullVideoSrc || "";
      if (posterSrc) modalVideo.poster = posterSrc;

      if (modalIgLink) {
        if (igUrl) {
          modalIgLink.href = igUrl;
          modalIgLink.style.display = "inline-flex";
        } else {
          modalIgLink.style.display = "none";
        }
      }
      
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";

      // Pause all background carousel videos to dedicate GPU decoding to the modal video
      document.querySelectorAll(".promec-reel-card__video").forEach((v) => {
        if (!v.paused) v.pause();
      });

      modalVideo.muted = false;
      modalVideo.currentTime = 0;
      modalVideo.loop = true;
      modalVideo.play().then(() => {
        updateMuteIcons(false);
      }).catch(() => {
        modalVideo.muted = true;
        modalVideo.play().catch(() => {});
        updateMuteIcons(true);
      });
    }

    function closeModal() {
      if (!modal || !modalVideo) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      modalVideo.pause();
      modalVideo.removeAttribute("src");
      modalVideo.load();
      document.body.style.overflow = "";

      // Resume carousel autoscroll and visible preview videos
      carouselControllers.forEach((ctrl) => ctrl.resume());
    }

    function updatePlayIcons(isPlaying) {
      if (!modalPlayBtn) return;
      const pauseIcon = modalPlayBtn.querySelector(".icon-pause");
      const playIcon = modalPlayBtn.querySelector(".icon-play");
      if (pauseIcon) pauseIcon.style.display = isPlaying ? "block" : "none";
      if (playIcon) playIcon.style.display = isPlaying ? "none" : "block";
    }

    function updateMuteIcons(isMuted) {
      if (!modalMuteBtn) return;
      const volIcon = modalMuteBtn.querySelector(".icon-volume");
      const muteIcon = modalMuteBtn.querySelector(".icon-muted");
      if (volIcon) volIcon.style.display = isMuted ? "none" : "block";
      if (muteIcon) muteIcon.style.display = isMuted ? "block" : "none";
    }

    closeBtns.forEach((btn) => btn.addEventListener("click", closeModal));

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal && modal.classList.contains("is-open")) {
        closeModal();
      }
    });

    if (modalVideo) {
      modalVideo.addEventListener("click", () => {
        if (modalVideo.paused) {
          modalVideo.play().catch(() => {});
        }
      });
    }

    if (modalMuteBtn && modalVideo) {
      modalMuteBtn.addEventListener("click", () => {
        modalVideo.muted = !modalVideo.muted;
        updateMuteIcons(modalVideo.muted);
      });
    }

    if (modalVideo && modalProgressFill) {
      modalVideo.addEventListener("timeupdate", () => {
        if (modalVideo.duration) {
          const pct = (modalVideo.currentTime / modalVideo.duration) * 100;
          modalProgressFill.style.width = `${pct}%`;
        }
      });
    }

    if (modalProgress && modalVideo) {
      modalProgress.addEventListener("click", (e) => {
        const rect = modalProgress.getBoundingClientRect();
        const pos = (e.clientX - rect.left) / rect.width;
        if (modalVideo.duration) {
          modalVideo.currentTime = pos * modalVideo.duration;
        }
      });
    }

    // Helper to safely start playing a video element
    function ensureVideoPlays(vid) {
      if (!vid) return;
      vid.muted = true;
      vid.defaultMuted = true;
      vid.playsInline = true;
      vid.loop = true;
      vid.setAttribute("muted", "");
      vid.setAttribute("playsinline", "");
      vid.setAttribute("loop", "");
      if (vid.paused) {
        const p = vid.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {});
        }
      }
    }

    // Helper to configure a carousel section with active in-viewport video management
    function setupCarousel(sectionEl, maskSelector, trackSelector, prevBtnSelector, nextBtnSelector) {
      if (!sectionEl) return;
      const mask = sectionEl.querySelector(maskSelector);
      const track = sectionEl.querySelector(trackSelector);
      const prevBtn = sectionEl.querySelector(prevBtnSelector);
      const nextBtn = sectionEl.querySelector(nextBtnSelector);
      const cards = Array.from(sectionEl.querySelectorAll(".promec-reel-card"));
      let isSectionIntersecting = false;
      let rafId = null;
      let visibilityInterval = null;
      let arrowResumeTimer = null;
      let autoTickerId = null;
      let lastTickTime = 0;
      let autoScrollPos = 0;
      let isHovered = false;
      let isManualPaused = false;
      const halfCount = Math.floor(cards.length / 2);
      let cachedHalfWidth = 0;

      function measureHalfWidth() {
        if (halfCount <= 0 || !cards[0] || !cards[halfCount]) {
          cachedHalfWidth = 0;
          return 0;
        }
        cachedHalfWidth = cards[halfCount].offsetLeft - cards[0].offsetLeft;
        return cachedHalfWidth;
      }

      function getHalfWidth() {
        return cachedHalfWidth > 0 ? cachedHalfWidth : measureHalfWidth();
      }

      if (typeof ResizeObserver !== "undefined" && track) {
        const trackResizeObs = new ResizeObserver(() => {
          measureHalfWidth();
        });
        trackResizeObs.observe(track);
      } else {
        window.addEventListener("resize", measureHalfWidth, { passive: true });
      }

      function wrapScrollLeft() {
        if (!mask) return 0;
        const halfW = getHalfWidth();
        if (halfW <= 0) return 0;
        if (mask.scrollLeft >= halfW) {
          mask.scrollLeft = mask.scrollLeft % halfW;
          autoScrollPos = mask.scrollLeft;
        }
        return halfW;
      }

      function tickAutoscroll(now) {
        if (!mask || !isSectionIntersecting) {
          autoTickerId = null;
          lastTickTime = 0;
          return;
        }
        if (lastTickTime) {
          const dt = Math.min((now - lastTickTime) / 1000, 0.1);
          const isModalOpen = modal && modal.classList.contains("is-open");
          if (!isHovered && !isManualPaused && !isDown && !isModalOpen) {
            const halfW = getHalfWidth();
            if (halfW > 0) {
              autoScrollPos += 40 * dt;
              if (autoScrollPos >= halfW) autoScrollPos -= halfW;
              mask.scrollLeft = autoScrollPos;
            }
          }
        }
        lastTickTime = now;
        autoTickerId = requestAnimationFrame(tickAutoscroll);
      }

      function startTicker() {
        if (autoTickerId || !mask || !isSectionIntersecting) return;
        autoScrollPos = mask.scrollLeft;
        lastTickTime = 0;
        autoTickerId = requestAnimationFrame(tickAutoscroll);
      }

      function stopTicker() {
        if (autoTickerId) {
          cancelAnimationFrame(autoTickerId);
          autoTickerId = null;
          lastTickTime = 0;
        }
      }

      function resumeAutoscroll() {
        if (arrowResumeTimer) {
          clearTimeout(arrowResumeTimer);
          arrowResumeTimer = null;
        }
        isManualPaused = false;
        if (track) track.classList.remove("is-paused");
        if (mask) mask.classList.remove("is-dragging");
        wrapScrollLeft();
        if (mask) autoScrollPos = mask.scrollLeft;
        startTicker();
        scheduleUpdate();
      }

      function pauseTemporarily(delayMs) {
        isManualPaused = true;
        if (track) track.classList.add("is-paused");
        if (arrowResumeTimer) clearTimeout(arrowResumeTimer);
        arrowResumeTimer = setTimeout(() => {
          isManualPaused = false;
          if (track) track.classList.remove("is-paused");
          wrapScrollLeft();
          if (mask) autoScrollPos = mask.scrollLeft;
        }, delayMs);
      }

      carouselControllers.push({ resume: resumeAutoscroll });

      // Function to check which cards are currently visible and play only those (max 3 videos)!
      function updateVisibleVideos() {
        if (modal && modal.classList.contains("is-open")) {
          return;
        }
        if (!mask || !isSectionIntersecting) {
          // Section is off-screen: pause all videos to free hardware decoders
          cards.forEach((card) => {
            const vid = card.querySelector(".promec-reel-card__video");
            if (vid && !vid.paused) vid.pause();
          });
          return;
        }

        const maskRect = mask.getBoundingClientRect();
        let playingCount = 0;
        const maxPlaying = window.innerWidth <= 768 ? 1 : 2; // Keep concurrent video decoders light, especially on mobile

        cards.forEach((card) => {
          const vid = card.querySelector(".promec-reel-card__video");
          if (!vid || !vid.hasAttribute("src")) return;

          const rect = card.getBoundingClientRect();
          // Card is within horizontal viewport of the carousel mask
          const isHorizVisible = rect.right > maskRect.left && rect.left < maskRect.right;
          
          if (isHorizVisible && playingCount < maxPlaying) {
            playingCount++;
            if (vid.paused) ensureVideoPlays(vid);
          } else {
            if (!vid.paused) vid.pause();
          }
        });
      }

      function scheduleUpdate() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(updateVisibleVideos);
      }

      // Configure cards and hover/touch interaction
      cards.forEach((card) => {
        const vid = card.querySelector(".promec-reel-card__video");
        if (vid) {
          vid.muted = true;
          vid.defaultMuted = true;
          vid.playsInline = true;
          vid.loop = true;

          // Restrict preview playback on the card to the first 5 seconds only (5s teaser loop)
          // Full video plays only when clicked (via the full video lightbox modal)
          vid.addEventListener("timeupdate", () => {
            if (vid.currentTime >= 5) {
              vid.currentTime = 0;
              if (vid.paused) {
                vid.play().catch(() => {});
              }
            }
          });
        }
        card.addEventListener("mouseenter", () => {
          if (vid && vid.hasAttribute("src") && vid.paused) ensureVideoPlays(vid);
        });
      });

      // Update playing videos when mask scrolls horizontally
      if (mask) {
        mask.addEventListener("mouseenter", () => {
          isHovered = true;
        });
        mask.addEventListener("mouseleave", () => {
          isHovered = false;
          autoScrollPos = mask.scrollLeft;
        });
        mask.addEventListener("touchstart", () => {
          pauseTemporarily(2000);
        }, { passive: true });
        mask.addEventListener("touchend", () => {
          wrapScrollLeft();
          autoScrollPos = mask.scrollLeft;
        }, { passive: true });
        let lastMaskCheckAt = 0;
        mask.addEventListener("scroll", () => {
          if (isManualPaused || isDown || isHovered) {
            wrapScrollLeft();
            autoScrollPos = mask.scrollLeft;
            scheduleUpdate();
            return;
          }
          const now = performance.now();
          if (now - lastMaskCheckAt >= 320) {
            lastMaskCheckAt = now;
            scheduleUpdate();
          }
        }, { passive: true });

        // Wheel event: allow normal vertical page scroll, or handle horizontal trackpad scroll
        mask.addEventListener("wheel", (e) => {
          // If predominantly vertical scroll, DO NOT intercept! Let page scroll smoothly!
          if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
            return;
          }
          // If predominantly horizontal, scroll the carousel horizontally with infinite wrap
          e.preventDefault();
          const halfW = getHalfWidth();
          let nextLeft = mask.scrollLeft + e.deltaX;
          if (halfW > 0) {
            if (nextLeft < 0) nextLeft += halfW;
            if (nextLeft >= halfW) nextLeft -= halfW;
          }
          mask.scrollLeft = nextLeft;
          autoScrollPos = mask.scrollLeft;
          scheduleUpdate();
        }, { passive: false });
      }

      // Observe section vertically: only run checks when the section enters or leaves viewport
      if ("IntersectionObserver" in window) {
        const secObs = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            isSectionIntersecting = entry.isIntersecting;
            if (entry.isIntersecting) {
              resumeAutoscroll();
              if (!visibilityInterval) {
                visibilityInterval = setInterval(scheduleUpdate, 1200);
              }
            } else {
              // Offscreen: stop ticker, pause all videos, and reset paused flag
              stopTicker();
              if (visibilityInterval) {
                clearInterval(visibilityInterval);
                visibilityInterval = null;
              }
              isManualPaused = false;
              if (track) track.classList.remove("is-paused");
              cards.forEach((card) => {
                const vid = card.querySelector(".promec-reel-card__video");
                if (vid && !vid.paused) vid.pause();
              });
            }
          });
        }, { rootMargin: "100px 0px", threshold: 0.01 });
        secObs.observe(sectionEl);
      }

      // Touch / Mouse Drag interaction for the track
      let isDown = false;
      let startX = 0;
      let startY = 0;
      let scrollLeft = 0;
      let isDraggingHoriz = false;

      if (mask) {
        mask.addEventListener("mousedown", (e) => {
          isDown = true;
          isDraggingHoriz = false;
          startX = e.pageX;
          startY = e.pageY;
          wrapScrollLeft();
          scrollLeft = mask.scrollLeft;
        });

        window.addEventListener("mouseup", () => {
          if (!isDown) return;
          isDown = false;
          isDraggingHoriz = false;
          mask.classList.remove("is-dragging");
          if (track) track.classList.remove("is-paused");
          wrapScrollLeft();
          autoScrollPos = mask.scrollLeft;
          scheduleUpdate();
        });

        mask.addEventListener("mousemove", (e) => {
          if (!isDown) return;
          const dx = e.pageX - startX;
          const dy = e.pageY - startY;

          // If user hasn't dragged horizontally more than 6px, don't lock
          if (!isDraggingHoriz) {
            if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
              isDraggingHoriz = true;
              mask.classList.add("is-dragging");
            } else {
              return;
            }
          }

          e.preventDefault();
          const halfW = getHalfWidth();
          let target = scrollLeft - dx * 1.3;
          if (halfW > 0) {
            while (target < 0) {
              target += halfW;
              scrollLeft += halfW;
            }
            while (target >= halfW) {
              target -= halfW;
              scrollLeft -= halfW;
            }
          }
          mask.scrollLeft = target;
          autoScrollPos = target;
        });

        if (prevBtn) {
          prevBtn.addEventListener("click", () => {
            pauseTemporarily(1800);
            const halfW = getHalfWidth();
            if (halfW > 0 && mask.scrollLeft < 280) {
              mask.scrollLeft += halfW;
            }
            mask.scrollBy({ left: -260, behavior: "smooth" });
            setTimeout(() => {
              wrapScrollLeft();
              autoScrollPos = mask.scrollLeft;
              scheduleUpdate();
            }, 380);
          });
        }
        if (nextBtn) {
          nextBtn.addEventListener("click", () => {
            pauseTemporarily(1800);
            const halfW = getHalfWidth();
            if (halfW > 0 && mask.scrollLeft >= halfW) {
              mask.scrollLeft -= halfW;
            }
            mask.scrollBy({ left: 260, behavior: "smooth" });
            setTimeout(() => {
              wrapScrollLeft();
              autoScrollPos = mask.scrollLeft;
              scheduleUpdate();
            }, 380);
          });
        }
      }

      // Card click opens modal
      cards.forEach((card) => {
        card.addEventListener("click", (e) => {
          if (e.target.closest(".promec-reel-card__ig-badge")) {
            return;
          }
          if (isDraggingHoriz) {
            return;
          }
          const fullVideo = card.getAttribute("data-full-video");
          const igUrl = card.getAttribute("data-instagram-url");
          const title = card.getAttribute("data-title") || "";
          const vidElem = card.querySelector("video");
          const poster = vidElem ? vidElem.getAttribute("poster") : "";
          openModal(fullVideo, igUrl, poster, title);
        });
      });
    }

    // Initialize both sections
    setupCarousel(
      document.getElementById("our-works"),
      "[data-reels-mask]",
      "[data-reels-track]",
      "[data-reels-prev]",
      "[data-reels-next]"
    );

    setupCarousel(
      document.getElementById("customer-videos"),
      "[data-cust-mask]",
      "[data-cust-track]",
      "[data-cust-prev]",
      "[data-cust-next]"
    );
  }

  // -------------------------------------------------------------
  // LUXURY PROMEC PRELOADER CONTROLLER
  // -------------------------------------------------------------
  function initPromecPreloader() {
    const preloader = document.getElementById("promec-preloader");
    const fill = document.getElementById("promec-preloader-fill");
    if (!preloader || !fill) return;

    let progress = 0;
    const startTime = performance.now();
    const duration = 120; // Fast preloader reveal
    let dismissed = false;

    function dismissPreloader() {
      if (dismissed) return;
      dismissed = true;
      fill.style.width = "100%";

      if (typeof window.__dismissPromecPreloader === "function") {
        window.__dismissPromecPreloader();
        window.dispatchEvent(new Event("scroll"));
        return;
      }

      setTimeout(() => {
        preloader.classList.add("promec-preloader--loaded");
        document.body.classList.remove("promec-preloader-active");

        // Wake visible videos
        window.dispatchEvent(new Event("scroll"));

        // Cleanup preloader after transition
        setTimeout(() => {
          preloader.style.display = "none";
        }, 280);
      }, 20);
    }

    const interval = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const ratio = Math.min(elapsed / duration, 1);

      // Smooth ease-out progress curve: 0 -> 100%
      progress = Math.min(100, Math.round((1 - Math.pow(1 - ratio, 2.5)) * 100));
      fill.style.width = progress + "%";

      if (ratio >= 1) {
        clearInterval(interval);
        dismissPreloader();
      }
    }, 25);

    // Guaranteed fallback
    setTimeout(() => {
      clearInterval(interval);
      dismissPreloader();
    }, 550);
  }

  // -------------------------------------------------------------
  // 26. FOOTER CONTACT DETAILS DROPDOWN
  // -------------------------------------------------------------
  function initFooterContactDropdown() {
    const dropdown = document.getElementById("footerContactDropdown");
    const trigger = document.getElementById("footerContactTrigger");
    const menu = document.getElementById("footerContactMenu");
    if (!dropdown || !trigger || !menu) return;

    let closeTimer = null;
    let isHovering = false;
    const desktopHoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

    function isDesktopHoverMode() {
      return desktopHoverQuery.matches && window.innerWidth > 640;
    }

    function setOpen(open) {
      dropdown.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
      menu.setAttribute("aria-hidden", open ? "false" : "true");
    }

    dropdown.addEventListener("mouseenter", () => {
      if (!isDesktopHoverMode()) return;
      isHovering = true;
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      setOpen(true);
    });

    dropdown.addEventListener("mouseleave", () => {
      if (!isDesktopHoverMode()) return;
      isHovering = false;
      closeTimer = setTimeout(() => {
        setOpen(false);
      }, 140);
    });

    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isDesktopHoverMode() && isHovering) {
        setOpen(true);
        return;
      }
      const isOpen = dropdown.classList.contains("is-open");
      setOpen(!isOpen);
    });

    document.addEventListener("click", (e) => {
      if (!dropdown.contains(e.target)) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && dropdown.classList.contains("is-open")) {
        setOpen(false);
        trigger.focus();
      }
    });
  }

  initRotationFeatureTabs();
  initKeyFeaturesAutoChange();
  initPromecVideoShowcases();
  initPromecPreloader();
  initFooterContactDropdown();

  // Refresh ScrollTrigger after all pins and layouts are configured
  ScrollTrigger.refresh();

  console.log("Radian EXR upgraded motion controller (Zajno + Apple + Codrops) initialized.");
});
