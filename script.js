"use strict";
/* =============================================
   AESTHERIA — script.js
   ============================================= */

/* ---------- Konfigurasi: ubah di sini saja ---------- */
const CONFIG = {
  serverId: "1514570689062113321",
  widgetRefreshMs: 30000,
  gameNight: { weekday: 5, hourWIB: 20 }, // 0 = Minggu ... 5 = Jumat
};

const WIB_OFFSET_HOURS = 7;
const PALETTES = {
  purple: ["#8e7cc3", "#a899d6"],
  pink: ["#c47a9f", "#e0a3c3"],
  blue: ["#6aa3c9", "#9cc5e3"],
  gold: ["#c9a85c", "#e3c987"],
};
const STATUS_COLORS = { online: "#23a55a", idle: "#f0b232", dnd: "#f23f43" };

/* ---------- Helper ---------- */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const root = document.documentElement;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(pointer: fine)").matches;

const store = {
  get(key, fallback) {
    try {
      return localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* penyimpanan diblokir: abaikan */
    }
  },
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/* ---------- Tema, warna aksen, bahasa ---------- */
function initTheme() {
  const toggles = $$(".theme-toggle");

  function setTheme(theme) {
    root.dataset.theme = theme;
    store.set("aestheria-theme", theme);
    toggles.forEach((toggle) => {
      $(".toggle-light", toggle)?.classList.toggle("active", theme === "light");
      $(".toggle-dark", toggle)?.classList.toggle("active", theme === "dark");
    });
  }
  const flip = () => setTheme(root.dataset.theme === "dark" ? "light" : "dark");

  setTheme(store.get("aestheria-theme", "dark"));
  toggles.forEach((toggle) => toggle.addEventListener("click", flip));
  document.addEventListener("keydown", (e) => {
    if (e.key === "t" && !e.target.closest("input, textarea")) flip();
  });
}

function initPalette() {
  const dots = $$(".dot");

  function setAccent(name) {
    const [accent, light] = PALETTES[name] ?? PALETTES.purple;
    root.style.setProperty("--accent", accent);
    root.style.setProperty("--accent-light", light);
    dots.forEach((dot) => dot.classList.toggle("on", dot.dataset.c === name));
    store.set("aestheria-accent", name);
  }

  dots.forEach((dot) => {
    dot.style.background = PALETTES[dot.dataset.c][0];
    dot.addEventListener("click", () => setAccent(dot.dataset.c));
  });
  setAccent(store.get("aestheria-accent", "purple"));
}

function initLanguage() {
  const buttons = $$(".lang");

  function setLang(lang) {
    $$("[data-id]").forEach((node) => {
      node.dataset.en ??= node.textContent;
      node.textContent = lang === "id" ? node.dataset.id : node.dataset.en;
    });
    buttons.forEach((btn) => btn.classList.toggle("on", btn.dataset.l === lang));
    root.lang = lang;
    store.set("aestheria-lang", lang);
  }

  buttons.forEach((btn) => btn.addEventListener("click", () => setLang(btn.dataset.l)));
  setLang(store.get("aestheria-lang", "en"));
}

/* ---------- Navigasi & scroll ---------- */
function initScrollUI() {
  const navbar = $("#navbar");
  const scrollTop = $("#scrollTop");
  const progress = $("#progress");
  let ticking = false;

  function update() {
    const max = document.body.scrollHeight - innerHeight;
    navbar?.classList.toggle("scrolled", scrollY > 50);
    scrollTop?.classList.toggle("visible", scrollY > 500);
    if (progress && max > 0) progress.style.width = `${(scrollY / max) * 100}%`;
    ticking = false;
  }

  addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  scrollTop?.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
  update();
}

function initMobileMenu() {
  const button = $("#mobileMenuBtn");
  const menu = $("#mobileMenu");
  if (!button || !menu) return;

  const setOpen = (open) => {
    menu.classList.toggle("active", open);
    button.classList.toggle("active", open);
  };
  button.addEventListener("click", () => setOpen(!menu.classList.contains("active")));
  $$("a", menu).forEach((link) => link.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));
}

function initReveal() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("aos-animate");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -80px 0px", threshold: 0.1 },
  );
  $$("[data-aos]").forEach((node) => observer.observe(node));
}

/* ---------- Boot screen, marquee, counter ---------- */
function initBoot() {
  const boot = $("#boot");
  if (!boot) return;
  const hide = () => boot.classList.add("done");

  requestAnimationFrame(() => $(".boot-bar", boot)?.classList.add("go"));
  addEventListener("load", () => setTimeout(hide, 1500));
  setTimeout(hide, 3500); // fallback jika aset lambat dimuat
}

function initMarquee() {
  const track = $(".marquee-track");
  if (!track) return;
  track.append(...[...track.children].map((node) => node.cloneNode(true)));
}

function countUp(node, target) {
  const start = performance.now();
  const frame = (now) => {
    const t = Math.min((now - start) / 1600, 1);
    node.textContent = Math.round(target * (1 - (1 - t) ** 3)).toLocaleString();
    if (t < 1) requestAnimationFrame(frame);
    else node.dataset.done = "true";
  };
  requestAnimationFrame(frame);
}

function initCounters() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        countUp(entry.target, Number(entry.target.dataset.n));
      });
    },
    { threshold: 0.5 },
  );
  $$("[data-n]").forEach((node) => observer.observe(node));
}

/* ---------- Hitung mundur game night ---------- */
function nextGameNight(now = new Date()) {
  const { weekday, hourWIB } = CONFIG.gameNight;
  const offset = WIB_OFFSET_HOURS * 36e5;
  const wib = new Date(now.getTime() + offset); // baca field UTC = jam WIB
  const target = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate(), hourWIB));
  target.setUTCDate(target.getUTCDate() + ((weekday - wib.getUTCDay() + 7) % 7));
  if (target <= wib) target.setUTCDate(target.getUTCDate() + 7);
  return new Date(target.getTime() - offset);
}

function initCountdown() {
  const box = $("#countdown");
  if (!box) return;
  const cells = $$("b", box);

  function tick() {
    const left = Math.max(0, Math.floor((nextGameNight() - Date.now()) / 1000));
    const parts = [
      Math.floor(left / 86400),
      Math.floor((left % 86400) / 3600),
      Math.floor((left % 3600) / 60),
      left % 60,
    ];
    cells.forEach((cell, i) => (cell.textContent = String(parts[i]).padStart(2, "0")));
  }
  tick();
  setInterval(tick, 1000);
}

/* ---------- Lightbox galeri ---------- */
function initLightbox() {
  const box = $("#lightbox");
  if (!box) return;
  const image = $("img", box);
  const close = () => box.classList.remove("on");

  $$(".gallery figure[data-full]").forEach((figure) =>
    figure.addEventListener("click", () => {
      image.src = figure.dataset.full;
      box.classList.add("on");
    }),
  );
  box.addEventListener("click", close);
  document.addEventListener("keydown", (e) => e.key === "Escape" && close());
}

/* ---------- Efek ambient ---------- */
function initAmbient() {
  const glow = $("#cursorGlow");
  if (glow && finePointer) {
    document.addEventListener("mousemove", (e) => {
      glow.style.left = `${e.clientX}px`;
      glow.style.top = `${e.clientY}px`;
    });
  }
  if (reducedMotion) return;

  for (let i = 0; i < 10; i++) {
    const feather = el("div", "feather", i % 2 ? "✦" : "˖");
    feather.style.cssText = `left:${Math.random() * 100}vw;font-size:${10 + Math.random() * 12}px;animation-duration:${18 + Math.random() * 20}s;animation-delay:-${Math.random() * 30}s`;
    document.body.append(feather);
  }

  if (!finePointer) return;
  let last = 0;
  document.addEventListener("mousemove", (e) => {
    const now = Date.now();
    if (now - last < 60) return;
    last = now;
    const spark = el("div", "spark", "✦");
    spark.style.left = `${e.clientX}px`;
    spark.style.top = `${e.clientY}px`;
    document.body.append(spark);
    setTimeout(() => spark.remove(), 900);
  });
}

/* ---------- Widget Discord (data dari API dirender sebagai teks, bukan HTML) ---------- */
function renderMember(member) {
  const row = el("div", "dw-user");
  const dot = el("span", "user-status");
  dot.style.background = STATUS_COLORS[member.status] ?? STATUS_COLORS.online;
  const avatar = el("img");
  avatar.src = member.avatar_url;
  avatar.alt = "";
  row.append(dot, avatar, el("span", "dw-name", member.username));
  if (member.game?.name) row.append(el("span", "dw-game", member.game.name));
  return row;
}

function renderWidget(data) {
  const members = data.members ?? [];
  const fragment = document.createDocumentFragment();

  const channels = [...(data.channels ?? [])].sort((a, b) => a.position - b.position);
  if (channels.length) fragment.append(el("div", "dw-label", "🔊 custom voice"));
  channels.forEach((channel) => {
    const room = el("div", "dw-room");
    room.append(el("div", "dw-room-name", channel.name));
    const inRoom = members.filter((m) => m.channel_id === channel.id);
    if (inRoom.length) room.append(...inRoom.map(renderMember));
    else room.append(el("div", "dw-empty", "empty"));
    fragment.append(room);
  });

  if (members.length) {
    fragment.append(el("div", "dw-label", "Members Online"));
    const list = el("div", "dw-list");
    list.append(...members.map(renderMember));
    fragment.append(list);
  }
  fragment.append(el("div", "discord-footer-text", "online to sleep..."));
  return fragment;
}

function initDiscordWidget() {
  const body = $(".discord-body");
  const counter = $("#discordMemberCount");
  const liveStat = $("[data-live]");
  if (!body) return;

  async function sync() {
    try {
      const response = await fetch(`https://discord.com/api/guilds/${CONFIG.serverId}/widget.json`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      if (counter) counter.replaceChildren(el("span", "green-dot"), ` ${data.presence_count} Members Online`);
      if (liveStat) {
        liveStat.dataset.n = data.presence_count;
        if (liveStat.dataset.done) liveStat.textContent = data.presence_count;
      }
      body.replaceChildren(renderWidget(data));
    } catch (error) {
      console.warn("Widget Discord gagal dimuat, memakai tampilan statis:", error.message);
    }
  }
  sync();
  setInterval(sync, CONFIG.widgetRefreshMs);
}

/* ---------- Start ---------- */
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initPalette();
  initLanguage();
  initScrollUI();
  initMobileMenu();
  initReveal();
  initBoot();
  initMarquee();
  initCounters();
  initCountdown();
  initLightbox();
  initAmbient();
  initDiscordWidget();
});
