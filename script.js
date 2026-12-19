/* =========================================================
   宁瑞辰 · 小辰星成长日记
   Interactions: reveal, filters, lightbox, tiny lullaby
========================================================= */

(() => {
  "use strict";

  const body = document.body;
  const header = document.querySelector(".site-header");
  const progress = document.querySelector(".scroll-progress span");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Scroll progress + header ---------- */
  let ticking = false;

  function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    if (progress) progress.style.width = (ratio * 100).toFixed(2) + "%";
    if (header) header.classList.toggle("scrolled", window.scrollY > 24);
    ticking = false;
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      window.requestAnimationFrame(onScroll);
      ticking = true;
    }
  }, { passive: true });
  onScroll();

  /* ---------- Scroll reveal ---------- */
  const revealItems = [...document.querySelectorAll(".reveal")];

  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const item = entry.target;
        const siblings = [...(item.parentElement?.children || [])].filter((el) => el.classList.contains("reveal"));
        const index = Math.max(0, siblings.indexOf(item));
        item.style.transitionDelay = Math.min(index * 90, 360) + "ms";
        item.classList.add("is-visible");
        revealObserver.unobserve(item);
      });
    }, { threshold: 0.13, rootMargin: "0px 0px -35px" });

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  /* ---------- Active navigation ---------- */
  const navLinks = [...document.querySelectorAll(".site-nav a")];
  const watched = ["story", "timeline", "gallery", "music", "letter"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function setActiveNav(id) {
    navLinks.forEach((link) => {
      link.classList.toggle("is-current", link.getAttribute("href") === "#" + id);
    });
  }

  const navObserver = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
    if (visible.length) setActiveNav(visible[0].target.id);
  }, { rootMargin: "-38% 0px -48% 0px", threshold: [0.01, 0.2, 0.5] });

  watched.forEach((section) => navObserver.observe(section));

  /* ---------- Gentle hero parallax ---------- */
  const hero = document.querySelector(".hero");
  const heroArt = document.querySelector(".hero-art");
  const heroCards = [...document.querySelectorAll(".hero-card")];
  const baseTransforms = heroCards.map((card, i) => {
    const values = ["rotate(3.8deg)", "rotate(-8.2deg)", "rotate(5.5deg)"];
    return values[i] || "rotate(0deg)";
  });

  if (hero && heroArt && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", (event) => {
      if (window.innerWidth < 960) return;
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      heroCards.forEach((card, i) => {
        const depth = Number(card.dataset.float || 1);
        const moveX = (-x * 12 * depth).toFixed(2);
        const moveY = (-y * 10 * depth).toFixed(2);
        const lift = i === 0 ? -3 : 0;
        card.style.transform = `translate3d(${moveX}px, ${moveY + lift}px, 0) ${baseTransforms[i]}`;
      });
    });

    hero.addEventListener("pointerleave", () => {
      heroCards.forEach((card, i) => {
        card.style.transform = baseTransforms[i];
      });
    });
  }

  /* ---------- Gallery filtering ---------- */
  const gallery = document.querySelector(".gallery-grid");
  const galleryItems = [...document.querySelectorAll(".gallery-item")];
  const filters = [...document.querySelectorAll(".filter")];
  let activeFilter = "all";

  filters.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter || "all";
      filters.forEach((item) => {
        const current = item === button;
        item.classList.toggle("is-active", current);
        item.setAttribute("aria-pressed", current ? "true" : "false");
      });

      galleryItems.forEach((item, index) => {
        const categories = (item.dataset.cat || "").split(/\s+/);
        const show = activeFilter === "all" || categories.includes(activeFilter);
        item.classList.toggle("is-hidden", !show);
        if (show && !reduceMotion) {
          item.animate(
            [
              { opacity: 0, transform: "translateY(12px) scale(0.98)" },
              { opacity: 1, transform: "translateY(0) scale(1)" }
            ],
            { duration: 420, delay: Math.min(index * 18, 180), easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" }
          );
        }
      });
    });
  });

  /* ---------- Lightbox ---------- */
  const lightbox = document.querySelector(".lightbox");
  const lightboxImage = lightbox?.querySelector("img");
  const lightboxCaption = lightbox?.querySelector(".lightbox-caption");
  const lightboxDate = lightbox?.querySelector(".lightbox-date");
  const lightboxCount = lightbox?.querySelector(".lightbox-count");
  const lightboxClose = lightbox?.querySelector(".lightbox-close");
  const lightboxPrev = lightbox?.querySelector(".lightbox-nav.prev");
  const lightboxNext = lightbox?.querySelector(".lightbox-nav.next");

  let currentItems = [];
  let currentIndex = 0;
  let lastFocused = null;

  function visibleGalleryItems() {
    return galleryItems.filter((item) => !item.classList.contains("is-hidden"));
  }

  function paintLightbox() {
    if (!currentItems.length || !lightboxImage) return;
    const item = currentItems[currentIndex];
    const image = item.querySelector("img");
    lightboxImage.src = image?.getAttribute("src") || "";
    lightboxImage.alt = image?.alt || "";
    lightboxCaption.textContent = item.dataset.caption || "";
    lightboxDate.textContent = item.dataset.date || "";
    lightboxCount.textContent = String(currentIndex + 1).padStart(2, "0") + " / " + String(currentItems.length).padStart(2, "0");
  }

  function openLightbox(item) {
    currentItems = visibleGalleryItems();
    currentIndex = Math.max(0, currentItems.indexOf(item));
    lastFocused = document.activeElement;
    paintLightbox();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    body.classList.add("lightbox-open");
    window.setTimeout(() => lightboxClose?.focus(), 80);
  }

  function closeLightbox() {
    lightbox?.classList.remove("is-open");
    lightbox?.setAttribute("aria-hidden", "true");
    body.classList.remove("lightbox-open");
    if (lastFocused instanceof HTMLElement) lastFocused.focus();
  }

  function stepLightbox(direction) {
    if (!currentItems.length) return;
    currentIndex = (currentIndex + direction + currentItems.length) % currentItems.length;
    paintLightbox();
  }

  galleryItems.forEach((item) => {
    item.addEventListener("click", () => openLightbox(item));
  });

  lightboxClose?.addEventListener("click", closeLightbox);
  lightboxPrev?.addEventListener("click", () => stepLightbox(-1));
  lightboxNext?.addEventListener("click", () => stepLightbox(1));

  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  window.addEventListener("keydown", (event) => {
    if (!lightbox?.classList.contains("is-open")) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") stepLightbox(-1);
    if (event.key === "ArrowRight") stepLightbox(1);
  });

  /* ---------- 歌单播放器：猪猪侠 / 奇迹再现 ---------- */
  const soundButton = document.querySelector(".sound-toggle");
  const growthSong = document.getElementById("growthSong");
  const musicSection = document.getElementById("music");
  const trackToggle = document.getElementById("trackToggle");
  const trackProgress = document.getElementById("trackProgress");
  const trackBar = document.getElementById("trackBar");
  const trackCurrent = document.getElementById("trackCurrent");
  const trackDuration = document.getElementById("trackDuration");
  const trackName = document.getElementById("trackName");
  const trackArtist = document.getElementById("trackArtist");
  const trackPrev = document.getElementById("trackPrev");
  const trackNext = document.getElementById("trackNext");
  const playlistTracks = [...document.querySelectorAll(".playlist-track")];

  const TRACKS = [
    { title: "猪猪侠", artist: "陈洁丽 · 猪猪侠 主题曲", src: "assets/zhuzhuxia.mp3", dur: "03:31" },
    { title: "奇迹再现", artist: "毛华锋 · 迪迦奥特曼 主题曲", src: "assets/qiji-zaixian.mp3", dur: "03:56" }
  ];
  let currentTrack = 0;
  let musicPlaying = false;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }

  function paintTrackMeta() {
    const t = TRACKS[currentTrack];
    if (trackName) trackName.textContent = t.title;
    if (trackArtist) trackArtist.textContent = t.artist;
    if (trackDuration) trackDuration.textContent = t.dur;
    playlistTracks.forEach((el, i) => el.classList.toggle("is-active", i === currentTrack));
  }

  function loadTrack(index, play) {
    if (!growthSong) return;
    currentTrack = ((index % TRACKS.length) + TRACKS.length) % TRACKS.length;
    growthSong.src = TRACKS[currentTrack].src;
    paintTrackMeta();
    if (trackBar) trackBar.style.width = "0%";
    if (trackCurrent) trackCurrent.textContent = "00:00";
    growthSong.load();
    if (play) growthSong.play().catch(() => {});
  }

  function syncMusicUI() {
    if (!growthSong) return;
    musicPlaying = !growthSong.paused && !growthSong.ended;
    musicSection?.classList.toggle("is-playing", musicPlaying);
    soundButton?.classList.toggle("is-playing", musicPlaying);
    soundButton?.setAttribute("aria-pressed", musicPlaying ? "true" : "false");
    soundButton?.setAttribute("aria-label", musicPlaying ? "暂停背景音乐" : "播放背景音乐");
    trackToggle?.setAttribute("aria-pressed", musicPlaying ? "true" : "false");
    trackToggle?.setAttribute("aria-label", (musicPlaying ? "暂停" : "播放") + TRACKS[currentTrack].title);
  }

  async function toggleGrowthSong() {
    if (!growthSong) return;
    if (growthSong.paused) {
      try {
        await growthSong.play();
      } catch (error) {
        syncMusicUI();
      }
    } else {
      growthSong.pause();
    }
  }

  function stepTrack(dir) {
    const play = !!growthSong && !growthSong.paused && !growthSong.ended;
    loadTrack(currentTrack + dir, play);
  }

  soundButton?.addEventListener("click", toggleGrowthSong);
  trackToggle?.addEventListener("click", toggleGrowthSong);
  trackPrev?.addEventListener("click", () => stepTrack(-1));
  trackNext?.addEventListener("click", () => stepTrack(1));
  playlistTracks.forEach((el) => {
    el.addEventListener("click", () => {
      const idx = Number(el.dataset.index || 0);
      if (idx === currentTrack) {
        toggleGrowthSong();
      } else {
        loadTrack(idx, true);
      }
    });
  });

  growthSong?.addEventListener("play", syncMusicUI);
  growthSong?.addEventListener("pause", syncMusicUI);
  growthSong?.addEventListener("ended", () => { loadTrack(currentTrack + 1, true); });

  growthSong?.addEventListener("loadedmetadata", () => {
    if (trackDuration && Number.isFinite(growthSong.duration)) trackDuration.textContent = formatTime(growthSong.duration);
  });

  growthSong?.addEventListener("timeupdate", () => {
    if (!growthSong.duration) return;
    const ratio = Math.min(growthSong.currentTime / growthSong.duration, 1);
    if (trackBar) trackBar.style.width = (ratio * 100).toFixed(2) + "%";
    if (trackCurrent) trackCurrent.textContent = formatTime(growthSong.currentTime);
  });

  trackProgress?.addEventListener("click", (event) => {
    if (!growthSong?.duration) return;
    const rect = trackProgress.getBoundingClientRect();
    const ratio = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    growthSong.currentTime = ratio * growthSong.duration;
  });

  /* ---------- Autoplay with a graceful browser fallback ---------- */
  const musicPrompt = document.getElementById("musicPrompt");
  const musicPromptClose = document.getElementById("musicPromptClose");
  let autoplayTried = false;
  let autoplayBlocked = false;

  function showMusicPrompt() {
    if (!musicPrompt) return;
    musicPrompt.hidden = false;
    window.requestAnimationFrame(() => musicPrompt.classList.add("is-visible"));
  }

  function hideMusicPrompt() {
    if (!musicPrompt) return;
    musicPrompt.classList.remove("is-visible");
    window.setTimeout(() => {
      if (!musicPrompt.classList.contains("is-visible")) musicPrompt.hidden = true;
    }, 380);
  }

  async function attemptAutoplay() {
    if (!growthSong || autoplayTried) return;
    autoplayTried = true;
    growthSong.volume = 0.72;
    try {
      await growthSong.play();
      hideMusicPrompt();
    } catch (error) {
      autoplayBlocked = true;
      showMusicPrompt();
    }
  }

  window.addEventListener("load", () => window.setTimeout(attemptAutoplay, 280), { once: true });
  if (document.readyState === "complete") window.setTimeout(attemptAutoplay, 280);

  function unlockMusicOnFirstTouch() {
    if (!autoplayBlocked || !growthSong) return;
    autoplayBlocked = false;
    if (growthSong.paused) {
      growthSong.play().catch(() => {
        autoplayBlocked = true;
        showMusicPrompt();
      });
    }
  }

  document.addEventListener("pointerdown", unlockMusicOnFirstTouch, { capture: true, passive: true });

  musicPromptClose?.addEventListener("click", (event) => {
    event.stopPropagation();
    autoplayBlocked = false;
    hideMusicPrompt();
  });

  growthSong?.addEventListener("play", hideMusicPrompt);

  /* ---------- “兜兜” touch surprise ---------- */
  let lastDoudouTime = 0;

  document.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    const now = Date.now();
    if (now - lastDoudouTime < 90) return;
    lastDoudouTime = now;

    const pop = document.createElement("span");
    const tilt = (Math.random() * 14 - 7).toFixed(1) + "deg";
    pop.className = "doudou-pop";
    pop.textContent = "兜兜";
    pop.style.left = event.clientX + "px";
    pop.style.top = event.clientY + "px";
    pop.style.setProperty("--tilt", tilt);
    document.body.appendChild(pop);

    window.setTimeout(() => pop.remove(), 1200);
  }, { passive: true });

  /* ---------- Small niceties ---------- */
  // Keep the page from opening mid-way after reload.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  // Pause the lullaby when the tab is hidden.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && growthSong && !growthSong.paused) growthSong.pause();
  });

  // Soft fade-in that can never leave an image stuck invisible.
  document.querySelectorAll("img").forEach((image) => {
    const show = () => { image.style.opacity = "1"; };
    if (image.complete && image.naturalWidth > 0) { show(); return; }
    image.style.opacity = "0";
    image.style.transition = "opacity .55s ease";
    image.addEventListener("load", show, { once: true });
    image.addEventListener("error", show, { once: true });
    // Safety net: force-visible after a short delay even if the load event was missed.
    window.setTimeout(show, 2500);
  });
})();
