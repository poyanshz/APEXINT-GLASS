/* LUMEN — The AI Workflow Playbook
   Interactions: WebGL glass backdrop, studio mode, tilt, forms, reveals. */
(function () {
  "use strict";

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ============================ Glass Backdrop (WebGL2 / Three.js) ============================ */

  var PRESET_NAMES = ["Opal Ribbon", "Frosted Fold", "Liquid Lens", "Glass Strata", "Refractive Halo", "Caustic Window"];

  var VERT = [
    "void main() { gl_Position = vec4(position, 1.0); }"
  ].join("\n");

  var FRAG = [
    "precision highp float;",
    "uniform float uTime;",
    "uniform vec2 uRes;",
    "uniform vec2 uLight;",
    "uniform float uTint;",
    "uniform float uDisp;",
    "uniform float uWarp;",
    "uniform float uSpeed;",
    "uniform float uParallax;",
    "uniform int uPreset;",

    "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }",
    "float noise(vec2 p){",
    "  vec2 i = floor(p); vec2 f = fract(p);",
    "  f = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),",
    "             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);",
    "}",
    "float fbm(vec2 p){",
    "  float v = 0.0; float a = 0.5;",
    "  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }",
    "  return v;",
    "}",

    "float pattern(vec2 p, float t, float w, int preset){",
    "  if (preset == 0) {",
    "    float s = sin((p.x * 1.1 + p.y * 0.75) * 2.2 + w * 3.0 + t * 0.4);",
    "    return 0.5 + 0.5 * s;",
    "  } else if (preset == 1) {",
    "    float v = p.x * 0.85 + w * 1.1;",
    "    float tri = abs(fract(v) - 0.5) * 2.0;",
    "    return smoothstep(0.15, 1.0, tri);",
    "  } else if (preset == 2) {",
    "    float m = 0.0;",
    "    m += exp(-length(p - vec2(sin(t * 0.35) * 0.6, cos(t * 0.28) * 0.4)) * 2.2);",
    "    m += exp(-length(p - vec2(cos(t * 0.22) * 0.8, sin(t * 0.4) * 0.55)) * 2.6);",
    "    m += exp(-length(p - vec2(sin(t * 0.3 + 2.0) * 0.4, cos(t * 0.2 + 1.0) * 0.7)) * 3.0);",
    "    return clamp(m, 0.0, 1.0);",
    "  } else if (preset == 3) {",
    "    return 0.5 + 0.5 * sin(p.y * 3.2 + w * 2.4 + t * 0.3);",
    "  } else if (preset == 4) {",
    "    float r = length(p - vec2(0.0, 0.1));",
    "    return 0.5 + 0.5 * sin(r * 5.0 - t * 0.5 + w * 2.0);",
    "  } else {",
    "    float c = 1.0 - abs(2.0 * fbm(p * 1.6 + vec2(0.0, w)) - 1.0);",
    "    return pow(clamp(c * 1.25, 0.0, 1.0), 2.2);",
    "  }",
    "}",

    "vec3 tintAt(vec2 p){",
    "  vec3 lav = vec3(0.847, 0.816, 0.969);",
    "  vec3 ice = vec3(0.788, 0.855, 0.980);",
    "  vec3 peach = vec3(0.965, 0.863, 0.792);",
    "  float n = fbm(p * 0.8 + 3.7);",
    "  vec3 c = mix(lav, ice, smoothstep(0.35, 0.65, n));",
    "  return mix(c, peach, smoothstep(0.55, 0.85, fbm(p * 0.6 + 11.0)));",
    "}",

    "void main(){",
    "  vec2 uv = gl_FragCoord.xy / uRes;",
    "  float aspect = uRes.x / uRes.y;",
    "  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5 + uParallax);",
    "  float t = uTime * uSpeed;",
    "  float w = fbm(p * 1.4 + t * 0.15) * (0.4 + uWarp * 1.6);",

    "  float d = uDisp * 0.05;",
    "  float bR = pattern(p + vec2(d, 0.0), t, w, uPreset);",
    "  float bG = pattern(p, t, w, uPreset);",
    "  float bB = pattern(p - vec2(d, 0.0), t, w, uPreset);",

    "  vec3 base = vec3(0.973, 0.976, 0.988);",
    "  vec3 tintR = tintAt(p + 7.0);",
    "  vec3 tintG = tintAt(p);",
    "  vec3 tintB = tintAt(p - 7.0);",
    "  float amp = 0.10 + uTint * 0.42;",
    "  vec3 col = base;",
    "  col = mix(col, tintR, bR * amp);",
    "  col = mix(col, tintG, bG * amp);",
    "  col = mix(col, tintB, bB * amp);",

    "  float edge = smoothstep(0.42, 0.5, bG) * smoothstep(0.58, 0.5, bG);",
    "  col += vec3(1.0) * edge * (0.10 + uTint * 0.22);",

    "  float lens = exp(-length(p - uLight) * 2.4) * 0.10;",
    "  col += vec3(1.0, 0.98, 0.94) * lens;",

    "  float vig = smoothstep(1.35, 0.35, length(p));",
    "  col = mix(base * 0.985, col, vig);",

    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  var backdrop = {
    ok: false,
    params: { tint: 0.72, disp: 0.45, warp: 0.55, speed: 0.35 },
    preset: 0,
    parallax: 0,
    light: { x: 0, y: 0, tx: 0, ty: 0 }
  };

  (function initBackdrop() {
    var canvas = $("#backdrop");
    if (!canvas || !window.THREE || !window.THREE.WebGLRenderer) { return; }
    try {
      var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      var scene = new THREE.Scene();
      var camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      var uniforms = {
        uTime: { value: 0 },
        uRes: { value: new THREE.Vector2(1, 1) },
        uLight: { value: new THREE.Vector2(0, 0) },
        uTint: { value: backdrop.params.tint },
        uDisp: { value: backdrop.params.disp },
        uWarp: { value: backdrop.params.warp },
        uSpeed: { value: backdrop.params.speed },
        uParallax: { value: 0 },
        uPreset: { value: 0 }
      };
      var mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, uniforms: uniforms, depthTest: false, depthWrite: false
      }));
      scene.add(mesh);

      function resize() {
        var w = window.innerWidth, h = window.innerHeight;
        renderer.setSize(w, h, false);
        uniforms.uRes.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
      }
      window.addEventListener("resize", resize);
      resize();

      window.addEventListener("pointermove", function (e) {
        backdrop.light.tx = ((e.clientX / window.innerWidth) - 0.5) * 1.6;
        backdrop.light.ty = (0.5 - (e.clientY / window.innerHeight)) * 1.2;
      }, { passive: true });

      backdrop.uniforms = uniforms;
      backdrop.ok = true;

      var start = performance.now();
      function frame() {
        var t = (performance.now() - start) / 1000;
        backdrop.light.x += (backdrop.light.tx - backdrop.light.x) * 0.05;
        backdrop.light.y += (backdrop.light.ty - backdrop.light.y) * 0.05;
        uniforms.uTime.value = REDUCED ? 0 : t;
        uniforms.uLight.value.set(backdrop.light.x, backdrop.light.y);
        renderer.render(scene, camera);
        if (!REDUCED) requestAnimationFrame(frame);
      }
      frame();
      window.__lumenRenderOnce = function () { frame(); };
    } catch (err) {
      backdrop.ok = false;
      canvas.style.background = "linear-gradient(160deg,#F8F9FC 0%,#E9EDF8 45%,#F3E9E2 100%)";
    }
  })();

  function setPreset(i) {
    backdrop.preset = i;
    if (backdrop.uniforms) backdrop.uniforms.uPreset.value = i;
    $$("#scene-switcher .chip, #studio-presets .chip").forEach(function (c) {
      c.setAttribute("aria-pressed", String(Number(c.dataset.preset) === i));
    });
    if (REDUCED && window.__lumenRenderOnce) window.__lumenRenderOnce();
  }

  function applyParams() {
    if (!backdrop.uniforms) return;
    var p = backdrop.params;
    backdrop.uniforms.uTint.value = p.tint;
    backdrop.uniforms.uDisp.value = p.disp;
    backdrop.uniforms.uWarp.value = p.warp;
    backdrop.uniforms.uSpeed.value = p.speed;
    if (REDUCED && window.__lumenRenderOnce) window.__lumenRenderOnce();
  }

  $$("#scene-switcher .chip").forEach(function (chip) {
    chip.addEventListener("click", function () { setPreset(Number(chip.dataset.preset)); });
  });
  setPreset(0);

  /* ============================ Scroll atmosphere ============================ */

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var progress = max > 0 ? window.scrollY / max : 0;
      if (backdrop.uniforms) {
        backdrop.uniforms.uParallax.value = REDUCED ? 0 : progress * 0.25;
        if (REDUCED && window.__lumenRenderOnce) window.__lumenRenderOnce();
      }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ============================ Reveal on scroll ============================ */

  var revealEls = $$(".section-head, .card, .step, .doc-stack, .cta-card, .faq-item, .trusted-row");
  revealEls.forEach(function (el) { el.classList.add("reveal"); });
  if (REDUCED || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px" });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ============================ GSAP opening sequence ============================ */

  (function intro() {
    var title = $(".hero-title");
    if (!title) return;
    if (REDUCED) return;
    if (!window.gsap) {
      title.style.opacity = 1;
      return;
    }
    var lines = $$(".hero-title .line");
    gsap.set(lines, { opacity: 0, y: 30, rotateX: -35 });
    gsap.set([".hero-lede", "#hero-form", ".meta-badges", ".scene-switcher", "#hero-stage", ".stage-hint"], { opacity: 0, y: 24 });
    var tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.to(lines, { opacity: 1, y: 0, rotateX: 0, duration: 0.9, stagger: 0.14 })
      .to(".hero-lede", { opacity: 1, y: 0, duration: 0.7 }, "-=0.5")
      .to("#hero-form", { opacity: 1, y: 0, duration: 0.7 }, "-=0.5")
      .to([".meta-badges", ".scene-switcher"], { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 }, "-=0.45")
      .to("#hero-stage", { opacity: 1, y: 0, duration: 0.8 }, "-=0.4")
      .to(".stage-hint", { opacity: 0.75, y: 0, duration: 0.5 }, "-=0.4");
  })();

  /* ============================ Tilt interaction ============================ */

  function makeTilt(el, inner, strength) {
    if (REDUCED || !el || !inner) return;
    var rx = 0, ry = 0, vrx = 0, vry = 0, trx = 0, try_ = 0, raf = null;
    function loop() {
      vrx += (trx - rx) * 0.12; vry += (try_ - ry) * 0.12;
      vrx *= 0.82; vry *= 0.82;
      rx += vrx; ry += vry;
      inner.style.transform = "rotateX(" + rx.toFixed(3) + "deg) rotateY(" + ry.toFixed(3) + "deg)";
      if (Math.abs(trx - rx) > 0.01 || Math.abs(try_ - ry) > 0.01) raf = requestAnimationFrame(loop);
      else { raf = null; inner.style.transform = trx === 0 && try_ === 0 ? "" : inner.style.transform; }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      trx = -py * strength; try_ = px * strength;
      kick();
    });
    el.addEventListener("pointerleave", function () { trx = 0; try_ = 0; kick(); });
  }

  makeTilt($("#hero-stage"), $(".stage-inner", $("#hero-stage")), 8);
  makeTilt($(".doc-stack"), $(".doc-front"), 6);

  /* ============================ Stepped demonstration ============================ */

  (function demo() {
    var cards = $$("#stage-track .stage-card");
    var dots = $$(".stage-flow .flow-dot");
    var progress = $("#stage-progress");
    if (!cards.length) return;
    var i = 0, timer = null;
    function show(n) {
      i = n;
      cards.forEach(function (c, k) { c.classList.toggle("is-active", k === n); });
      dots.forEach(function (d, k) { d.classList.toggle("is-active", k <= n); });
      if (progress) progress.textContent = "STEP " + (n + 1) + " / " + cards.length;
    }
    function start() {
      if (REDUCED) { show(1); return; }
      stop();
      timer = setInterval(function () { show((i + 1) % cards.length); }, 2200);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    show(0);
    start();
    var stage = $("#hero-stage");
    if (stage) {
      stage.addEventListener("pointerenter", stop);
      stage.addEventListener("pointerleave", start);
      stage.addEventListener("focusin", stop);
      stage.addEventListener("focusout", start);
    }
  })();

  /* ============================ Detail toggles (problem & benefits) ============================ */

  $$("[data-detail], [data-scenario]").forEach(function (card) {
    var detail = $(".card-detail", card);
    if (!detail) return;
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-expanded", "false");
    function toggle() {
      var open = card.classList.toggle("is-open");
      detail.hidden = !open;
      card.setAttribute("aria-expanded", String(open));
    }
    card.addEventListener("click", toggle);
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
  });

  /* ============================ Playbook tabs ============================ */

  var DOC_PAGES = [
    {
      label: "PAGE 03 · TASK INVENTORY FRAMEWORK",
      title: "The Task Inventory Framework",
      body: "List every recurring knowledge task. Score each on volume, variance, and risk of error. Tasks with high volume, low variance, and bounded risk are your first automation candidates.",
      bullets: ["Score volume × variance × risk", "Mark the human review gate", "Define the output schema first"]
    },
    {
      label: "PAGE 08 · EMAIL TRIAGE — WORKED EXAMPLE",
      title: "Email Triage, End to End",
      body: "A messy support inbox becomes a routed, logged queue. The workflow classifies intent, drafts replies, and holds anything below 0.9 confidence at a human review gate.",
      bullets: ["Classify → draft → gate → send", "Two failed prompts, documented", "2.1 h/day saved in week two"]
    },
    {
      label: "PAGE 12 · THE REUSABLE PROMPT LIBRARY",
      title: "Prompts That Hold Up",
      body: "Every prompt ships with an explicit output schema, edge-case list, and failure notes. Version them like code: change one variable at a time and log what broke.",
      bullets: ["Schemas before phrasing", "Edge cases named up front", "Failure notes travel with v4"]
    }
  ];

  (function tabs() {
    var tabButtons = $$(".doc-tab");
    var panel = $("#doc-panel");
    var page = $("#doc-page");
    if (!tabButtons.length || !panel || !page) return;
    tabButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = Number(btn.dataset.tab);
        tabButtons.forEach(function (b, k) {
          var active = k === idx;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
        });
        panel.setAttribute("aria-labelledby", btn.id);
        var d = DOC_PAGES[idx];
        if (!d) return;
        page.style.opacity = 0;
        setTimeout(function () {
          $(".doc-page-label", page).textContent = d.label;
          $("#doc-title", page).textContent = d.title;
          $("#doc-body", page).textContent = d.body;
          $("#doc-bullets", page).innerHTML = d.bullets.map(function (b) { return "<li>" + b + "</li>"; }).join("");
          page.style.opacity = 1;
        }, REDUCED ? 0 : 180);
      });
    });
  })();

  /* ============================ Outline modal ============================ */

  (function modal() {
    var m = $("#outline-modal");
    if (!m) return;
    var lastFocus = null;
    function open() {
      lastFocus = document.activeElement;
      m.hidden = false;
      document.body.style.overflow = "hidden";
      $(".modal-close", m).focus();
    }
    function close() {
      m.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }
    $("#open-outline").addEventListener("click", open);
    $$("[data-close-modal]", m).forEach(function (el) { el.addEventListener("click", close); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !m.hidden) close();
    });
  })();

  /* ============================ FAQ accordion ============================ */

  $$(".faq-q").forEach(function (q) {
    q.addEventListener("click", function () {
      var a = $("#" + q.getAttribute("aria-controls"));
      var open = q.getAttribute("aria-expanded") === "true";
      q.setAttribute("aria-expanded", String(!open));
      if (open) {
        a.hidden = true;
      } else {
        a.hidden = false;
        if (!REDUCED) {
          a.style.opacity = 0; a.style.transform = "translateY(-4px)";
          requestAnimationFrame(function () {
            a.style.transition = "opacity 0.3s, transform 0.3s";
            a.style.opacity = 1; a.style.transform = "none";
          });
        }
      }
    });
  });

  /* ============================ Email forms (validation + cooldown) ============================ */

  var COOLDOWN_MS = 60000;
  var FORMSPREE_ENDPOINT = "https://formspree.io/f/meaklpwv";
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var cooldownKey = "lumen:cooldown";

  function initForm(form) {
    if (!form) return;
    var input = $(".email-input", form);
    var note = $(".form-note", form);
    var btn = $(".btn", form);
    var timer = null;

    function say(msg, kind) {
      note.textContent = msg;
      note.className = "form-note mono" + (kind ? " is-" + kind : "");
    }

    function startCooldown() {
      var until = Number(localStorage.getItem(cooldownKey)) || 0;
      var remaining = until - Date.now();
      if (remaining <= 0) return;
      input.disabled = true; btn.disabled = true;
      say("NEXT ATTEMPT IN " + Math.ceil(remaining / 1000) + "s", null);
      timer = setInterval(function () {
        var left = (Number(localStorage.getItem(cooldownKey)) || 0) - Date.now();
        if (left <= 0) {
          clearInterval(timer); timer = null;
          input.disabled = false; btn.disabled = false;
          say("", null);
        } else {
          say("NEXT ATTEMPT IN " + Math.ceil(left / 1000) + "s", null);
        }
      }, 1000);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var value = input.value.trim();
      if (!EMAIL_RE.test(value)) {
        input.classList.add("is-invalid");
        say("PLEASE ENTER A VALID EMAIL ADDRESS.", "error");
        input.focus();
        return;
      }
      input.classList.remove("is-invalid");
      var last = Number(localStorage.getItem(cooldownKey)) || 0;
      if (Date.now() - last < COOLDOWN_MS) {
        say("PLEASE WAIT A MOMENT BEFORE TRYING AGAIN.", "error");
        startCooldown();
        return;
      }
      btn.disabled = true;
      say("SENDING…", null);
      fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ email: value, source: form.id })
      }).then(function (res) {
        if (!res.ok) {
          return res.json().catch(function () { return null; }).then(function (data) {
            var msg = data && data.errors && data.errors[0] && data.errors[0].message;
            throw new Error(msg || "SUBMISSION FAILED. PLEASE TRY AGAIN.");
          });
        }
        try { localStorage.setItem(cooldownKey, String(Date.now())); } catch (err) { /* storage unavailable */ }
        say("CHECK YOUR INBOX — THE PLAYBOOK IS ON ITS WAY.", "success");
        input.value = "";
        startCooldown();
      }).catch(function (err) {
        say((err && err.message) || "SUBMISSION FAILED. PLEASE TRY AGAIN.", "error");
        input.disabled = false;
        btn.disabled = false;
      });
    });

    input.addEventListener("input", function () {
      input.classList.remove("is-invalid");
      if (note.classList.contains("is-error")) say("", null);
    });

    try { startCooldown(); } catch (err) { /* storage unavailable */ }
  }
  initForm($("#hero-form"));
  initForm($("#cta-form"));

  /* ============================ Footer relief canvas ============================ */

  (function relief() {
    var canvas = $("#relief");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var particles = [], drops = [], ripples = [];
    var pointer = { x: -9999, y: -9999 };

    function resize() {
      var r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      particles = [];
      var count = REDUCED ? 0 : Math.round(w * h / 16000);
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w, y: Math.random() * h,
          r: 0.8 + Math.random() * 2.2,
          vx: (Math.random() - 0.5) * 0.15, vy: -0.05 - Math.random() * 0.18,
          a: 0.12 + Math.random() * 0.3,
          hue: Math.random() < 0.34 ? "216,208,247" : (Math.random() < 0.5 ? "201,218,250" : "246,220,202")
        });
      }
      drops = [];
      var dcount = REDUCED ? 0 : Math.round(w / 60);
      for (var j = 0; j < dcount; j++) drops.push(newDrop(Math.random() * w, Math.random() * h));
    }

    function newDrop(x, y) {
      var r = 3 + Math.random() * 9;
      return {
        x: x, y: y, r: r,
        vy: 0.06 + Math.random() * 0.14,
        drift: Math.sin(Math.random() * Math.PI * 2),
        seed: Math.random() * Math.PI * 2
      };
    }

    function drawDrop(d, t) {
      var px = d.x + Math.sin(t * 0.4 + d.seed) * 6 + d.drift * 2;
      var py = (d.y + t * 8 * d.vy * 10) % (h + 40) - 20;
      var g = ctx.createRadialGradient(px - d.r * 0.35, py - d.r * 0.4, d.r * 0.1, px, py, d.r);
      g.addColorStop(0, "rgba(255,255,255,0.55)");
      g.addColorStop(0.55, "rgba(216,208,247,0.16)");
      g.addColorStop(1, "rgba(255,255,255,0.02)");
      ctx.beginPath();
      ctx.arc(px, py, d.r, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px - d.r * 0.3, py - d.r * 0.35, d.r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fill();
    }

    var t = 0;
    function frame() {
      t += 0.016;
      ctx.clearRect(0, 0, w, h);

      var glow = ctx.createRadialGradient(w * 0.5, h * 0.2, 0, w * 0.5, h * 0.2, w * 0.6);
      glow.addColorStop(0, "rgba(216,208,247,0.10)");
      glow.addColorStop(1, "rgba(216,208,247,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      particles.forEach(function (p) {
        var dx = p.x - pointer.x, dy = p.y - pointer.y;
        var dist2 = dx * dx + dy * dy;
        if (dist2 < 9000) {
          var f = (1 - dist2 / 9000) * 0.6;
          p.vx += (dx / (Math.sqrt(dist2) + 0.01)) * f * 0.3;
          p.vy += (dy / (Math.sqrt(dist2) + 0.01)) * f * 0.3;
        }
        p.vx *= 0.98; p.vy = p.vy * 0.98 - 0.002;
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
        if (p.y < -10) { p.y = h + 10; p.vy = -0.05 - Math.random() * 0.18; p.vx = (Math.random() - 0.5) * 0.15; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + p.hue + "," + p.a + ")";
        ctx.fill();
      });

      drops.forEach(function (d) { drawDrop(d, t); });

      for (var i = ripples.length - 1; i >= 0; i--) {
        var rp = ripples[i];
        rp.r += 2.4; rp.a *= 0.94;
        if (rp.a < 0.01) { ripples.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255," + rp.a + ")";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      if (!REDUCED) requestAnimationFrame(frame);
    }

    canvas.parentElement.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
    }, { passive: true });
    canvas.parentElement.addEventListener("pointerleave", function () { pointer.x = -9999; pointer.y = -9999; });
    canvas.parentElement.addEventListener("click", function (e) {
      if (REDUCED) return;
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      ripples.push({ x: x, y: y, r: 4, a: 0.5 });
      for (var i = 0; i < 7; i++) {
        drops.push(newDrop(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 30));
        if (drops.length > 40) drops.shift();
      }
    });
    window.addEventListener("resize", resize);
    resize();
    frame();
  })();

  /* ============================ Mobile nav ============================ */

  (function nav() {
    var toggle = $("#nav-toggle");
    var list = $("#site-nav");
    if (!toggle || !list) return;
    toggle.addEventListener("click", function () {
      var open = list.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    $$("a", list).forEach(function (a) {
      a.addEventListener("click", function () {
        list.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  })();

  /* ============================ Glass Studio ============================ */

  (function studio() {
    var root = $("#studio");
    if (!root) return;
    var frame = $("#studio-frame");
    var guides = $("#studio-guides");
    var guidesToggle = $("#studio-guides-toggle");
    var aspect = $("#studio-aspect");
    var note = $("#studio-note");
    var sliders = [
      { id: "s-tint", out: "o-tint", key: "tint" },
      { id: "s-disp", out: "o-disp", key: "disp" },
      { id: "s-warp", out: "o-warp", key: "warp" },
      { id: "s-speed", out: "o-speed", key: "speed" }
    ];
    var sceneCanvas = null;
    var recording = false;

    function mountScene() {
      if (sceneCanvas) return;
      sceneCanvas = $("#backdrop");
      if (sceneCanvas) frame.insertBefore(sceneCanvas, frame.firstChild);
      if (sceneCanvas) {
        sceneCanvas.style.position = "static";
        sceneCanvas.style.width = "min(100%, calc((100vh - 3rem) * 1.2))";
        sceneCanvas.style.height = "auto";
      }
    }

    function unmountScene() {
      if (!sceneCanvas) return;
      document.body.insertBefore(sceneCanvas, document.body.firstChild);
      sceneCanvas.style.position = "fixed";
      sceneCanvas.style.inset = "0";
      sceneCanvas.style.width = "100vw";
      sceneCanvas.style.height = "100vh";
      sceneCanvas = null;
    }

    function open() {
      root.hidden = false;
      document.body.style.overflow = "hidden";
      history.replaceState(null, "", location.pathname + "?studio=1");
      mountScene();
    }
    function close() {
      root.hidden = true;
      document.body.style.overflow = "";
      unmountScene();
      history.replaceState(null, "", location.pathname + location.search.replace(/[?&]studio=1/, "") + location.hash);
    }

    $$("[data-open-studio]").forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); open(); });
    });
    $("#studio-close").addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !root.hidden) close();
    });

    $$("#studio-presets .chip").forEach(function (chip) {
      chip.addEventListener("click", function () { setPreset(Number(chip.dataset.preset)); });
    });

    sliders.forEach(function (s) {
      var el = $("#" + s.id), out = $("#" + s.out);
      el.addEventListener("input", function () {
        out.textContent = el.value;
        backdrop.params[s.key] = Number(el.value) / 100;
        applyParams();
      });
    });

    guidesToggle.addEventListener("change", function () { guides.hidden = !guidesToggle.checked; });

    function applyAspect() {
      var v = aspect.value;
      frame.dataset.aspect = v;
      if (v === "fill") {
        frame.style.padding = "0";
        if (sceneCanvas) { sceneCanvas.style.width = "100%"; sceneCanvas.style.height = "100%"; }
        return;
      }
      var parts = v.split(":");
      var ratio = Number(parts[0]) / Number(parts[1]);
      var maxW = frame.clientWidth - 32, maxH = frame.clientHeight - 32;
      var fw = maxW, fh = fw / ratio;
      if (fh > maxH) { fh = maxH; fw = fh * ratio; }
      frame.style.padding = "16px";
      if (sceneCanvas) {
        sceneCanvas.style.width = fw + "px";
        sceneCanvas.style.height = fh + "px";
        sceneCanvas.style.borderRadius = "14px";
        sceneCanvas.style.boxShadow = "0 24px 60px -24px rgba(30,36,50,0.4)";
      }
    }
    aspect.addEventListener("change", applyAspect);
    window.addEventListener("resize", function () { if (!root.hidden) applyAspect(); });

    $("#studio-export").addEventListener("click", function () {
      var p = backdrop.params;
      var code = JSON.stringify({
        preset: PRESET_NAMES[backdrop.preset],
        tint: p.tint, dispersion: p.disp, warp: p.warp, speed: p.speed,
        glassSurface: {
          backdropFilter: "blur(16px) saturate(1.4)",
          specularEdge: "inset 0 1px 0 rgba(255,255,255,0.9)",
          shadow: "0 1px 2px rgba(30,36,50,0.05), 0 16px 40px -18px rgba(30,36,50,0.18)",
          tints: { lavender: "#D8D0F7", iceBlue: "#C9DAFA", peach: "#F6DCCA" }
        }
      }, null, 2);
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = code; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); note.textContent = "EXPORT COPIED."; } catch (e) { note.textContent = "COPY FAILED."; }
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () { note.textContent = "EXPORT COPIED."; }, fallback);
      } else fallback();
    });

    $("#studio-capture").addEventListener("click", function () {
      if (recording) return;
      if (!window.MediaRecorder || !sceneCanvas || !sceneCanvas.captureStream) {
        note.textContent = "VIDEO CAPTURE NOT SUPPORTED HERE.";
        return;
      }
      try {
        var stream = sceneCanvas.captureStream(30);
        var mr = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
        var chunks = [];
        mr.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
        mr.onstop = function () {
          var blob = new Blob(chunks, { type: "video/webm" });
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url; a.download = "lumen-glass-clip.webm";
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          note.textContent = "CLIP SAVED (WEBM).";
          recording = false;
          $("#studio-capture").textContent = "Record clip (5s)";
        };
        recording = true;
        note.textContent = "RECORDING 5s…";
        $("#studio-capture").textContent = "Recording…";
        mr.start();
        setTimeout(function () { if (mr.state !== "inactive") mr.stop(); }, 5000);
      } catch (err) {
        recording = false;
        note.textContent = "CAPTURE FAILED IN THIS BROWSER.";
      }
    });

    if (new URLSearchParams(location.search).get("studio") === "1" ||
        location.pathname.indexOf("_glass-studio") !== -1 ||
        location.hash === "#glass-studio") {
      open();
    }
  })();

})();
