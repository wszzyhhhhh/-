/* ============================================================
   瓦猫觉醒 · 交互脚本
   原生 JS，无第三方依赖
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.WAMO_DATA || { art: {}, files: {} };
  var ART = DATA.art;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var SCHOOLS = ['呈贡', '鹤庆', '文山', '永胜'];
  var GLAZES = ['赭红', '青灰', '琉璃黄', '月白'];
  var SCHOOL_EN = { 呈贡: 'CHENGGONG', 鹤庆: 'HEQING', 文山: 'WENSHAN', 永胜: 'YONGSHENG' };
  var DEFAULT_WISH = '平安喜乐';
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var state = { school: '呈贡', glaze: '赭红', step: 1 };

  /* ---------------------------------------------------------- 声音 */
  var Sound = {
    ctx: null, master: null, on: false,
    init: function () {
      if (this.ctx) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
      return true;
    },
    note: function (freq, at, dur, gain) {
      if (!this.ctx || !this.on) return;
      var t0 = this.ctx.currentTime + at;
      var g = this.ctx.createGain();
      var lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      g.connect(lp); lp.connect(this.master);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain || 0.5, t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      var o1 = this.ctx.createOscillator();
      o1.type = 'sine'; o1.frequency.value = freq;
      var o2 = this.ctx.createOscillator();
      o2.type = 'triangle'; o2.frequency.value = freq * 2.003;
      var g2 = this.ctx.createGain(); g2.gain.value = 0.18;
      o1.connect(g); o2.connect(g2); g2.connect(g);
      o1.start(t0); o2.start(t0);
      o1.stop(t0 + dur + 0.05); o2.stop(t0 + dur + 0.05);

      // 轻微颤音，模拟陶埙
      var lfo = this.ctx.createOscillator();
      var lg = this.ctx.createGain();
      lfo.frequency.value = 4.6; lg.gain.value = 3.2;
      lfo.connect(lg); lg.connect(o1.frequency);
      lfo.start(t0); lfo.stop(t0 + dur);
    },
    flip: function () { this.note(523.25, 0, 0.35, 0.25); this.note(783.99, 0.06, 0.4, 0.16); },
    bless: function () {
      var seq = [392.0, 523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < seq.length; i++) this.note(seq[i], i * 0.14, 1.5, 0.34);
      this.note(196.0, 0, 2.4, 0.22);
    },
    tap: function () { this.note(659.25, 0, 0.2, 0.16); }
  };

  /* ---------------------------------------------------------- Canvas */
  var canvas = $('#catCanvas');
  var ctx = canvas.getContext('2d');
  var CW = canvas.width, CH = canvas.height;      // 1000 x 1250
  var SCALE = CW / 800;                            // 原图 800 x 1000
  var cache = {};
  var token = 0;

  function artImage(key) {
    if (cache[key]) return cache[key];
    var svg = ART[key];
    if (!svg) return null;
    var img = new Image();
    img.decoding = 'sync';
    img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    cache[key] = img;
    return img;
  }

  function drawTracked(text, cx, cy, size, tracking) {
    ctx.font = '600 ' + size + 'px "Songti SC","STSong","KaiTi","SimHei",serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    var chars = Array.from(text);
    var widths = chars.map(function (c) { return ctx.measureText(c).width; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + tracking * (chars.length - 1);
    var x = cx - total / 2;
    for (var i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], x, cy);
      x += widths[i] + tracking;
    }
  }

  function currentWish() {
    var v = ($('#wish').value || '').trim();
    return v ? Array.from(v).slice(0, 12).join('') : DEFAULT_WISH;
  }

  function paint() {
    var key = state.school + '|' + state.glaze;
    var img = artImage(key);
    var my = ++token;
    var done = false;

    function render() {
      if (my !== token || done) return;
      done = true;
      ctx.clearRect(0, 0, CW, CH);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, CW, CH);
      ctx.restore();

      var wish = currentWish();
      var chars = Array.from(wish);
      var size = Math.round(64 * (chars.length > 8 ? 0.88 : 1));
      var tracking = Math.round(12 * (chars.length > 8 ? 0.85 : 1));
      var color = '#3A2A20';

      ctx.save();
      ctx.fillStyle = color;
      ctx.shadowColor = 'rgba(58,42,32,.18)';
      ctx.shadowBlur = 2;
      ctx.shadowOffsetY = 1;

      // 牌面中心（原图 400,820）
      var cx = 400 * SCALE;
      if (chars.length <= 6) {
        drawTracked(wish, cx, 820 * SCALE, size, tracking);
      } else {
        var a = chars.slice(0, 6).join('');
        var b = chars.slice(6, 12).join('');
        drawTracked(a, cx, 780 * SCALE, size, tracking);
        drawTracked(b, cx, 862 * SCALE, size, tracking);
      }
      ctx.restore();

      $('#capSchool').textContent = state.school;
      $('#capGlaze').textContent = state.glaze;
      $('#capWish').textContent = wish;
    }

    if (img && img.complete && img.naturalWidth) {
      render();
    } else if (img) {
      img.onload = render;
      img.onerror = function () {
        ctx.fillStyle = '#F6EAD6';
        ctx.fillRect(0, 0, CW, CH);
        ctx.fillStyle = '#B4532F';
        ctx.font = '40px "Songti SC",serif';
        ctx.textAlign = 'center';
        ctx.fillText('底图加载失败', CW / 2, CH / 2);
      };
    }
  }

  var pendingPaint = false;
  function requestPaint() {
    if (pendingPaint) return;
    pendingPaint = true;
    requestAnimationFrame(function () { pendingPaint = false; paint(); });
  }

  /* ---------------------------------------------------------- 选项 */
  function setSchool(name, silent) {
    state.school = name;
    $$('#schoolChips .chip').forEach(function (b) {
      var on = b.dataset.school === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    bumpStep(2);
    requestPaint();
    if (!silent) Sound.tap();
  }

  function setGlaze(name, silent) {
    state.glaze = name;
    $$('#glazeChips .swatch').forEach(function (b) {
      var on = b.dataset.glaze === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    bumpStep(3);
    requestPaint();
    if (!silent) Sound.tap();
  }

  function bumpStep(n) {
    if (n > state.step) state.step = n;
    var spans = $$('.stepline span');
    spans.forEach(function (s, i) { s.classList.toggle('is-on', i < state.step); });
  }

  $$('#schoolChips .chip').forEach(function (b) {
    b.addEventListener('click', function () { setSchool(b.dataset.school); });
  });
  $$('#glazeChips .swatch').forEach(function (b) {
    b.addEventListener('click', function () { setGlaze(b.dataset.glaze); });
  });

  var wish = $('#wish');
  wish.addEventListener('input', function () {
    var n = Array.from(wish.value).length;
    if (n > 12) { wish.value = Array.from(wish.value).slice(0, 12).join(''); n = 12; }
    $('#wishCount').textContent = n + ' / 12';
    bumpStep(4);
    requestPaint();
  });
  wish.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); bless(); }
  });
  $$('#quickWish button').forEach(function (b) {
    b.addEventListener('click', function () {
      wish.value = b.textContent.trim();
      wish.dispatchEvent(new Event('input'));
      Sound.tap();
    });
  });

  /* ---------------------------------------------------------- 开光 */
  var blessing = false;
  function spawnParticles() {
    var box = $('#particles');
    box.innerHTML = '';
    for (var i = 0; i < 22; i++) {
      var p = document.createElement('i');
      p.style.left = (12 + Math.random() * 76) + '%';
      p.style.bottom = (26 + Math.random() * 18) + '%';
      p.style.setProperty('--dx', (Math.random() * 90 - 45) + 'px');
      p.style.animationDelay = (Math.random() * 0.55) + 's';
      p.style.width = p.style.height = (3 + Math.random() * 4) + 'px';
      box.appendChild(p);
    }
    setTimeout(function () { box.innerHTML = ''; }, 2600);
  }

  function toBlob(cb) {
    if (canvas.toBlob) {
      canvas.toBlob(function (b) { cb(b); }, 'image/png');
    } else {
      var data = canvas.toDataURL('image/png');
      var bin = atob(data.split(',')[1]);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      cb(new Blob([arr], { type: 'image/png' }));
    }
  }

  function bless() {
    if (blessing) return;
    blessing = true;
    bumpStep(4);
    $$('.stepline span').forEach(function (s) { s.classList.add('is-on'); });

    var wishText = currentWish();
    if (!wish.value.trim()) wish.value = wishText;
    wish.dispatchEvent(new Event('input'));
    paint();
    Sound.bless();

    var stage = $('#stage');
    stage.classList.add('is-blessing');
    spawnParticles();

    var btn = $('#blessBtn');
    btn.disabled = true;
    btn.textContent = '开光中 · 请稍候';
    stage.setAttribute('aria-busy', 'true');

    setTimeout(function () {
      stage.classList.remove('is-blessing');
      stage.removeAttribute('aria-busy');
      btn.disabled = false;
      btn.textContent = '再开一次光';

      toBlob(function (blob) {
        var url = URL.createObjectURL(blob);
        var file = '瓦猫觉醒-' + state.school + '-' + state.glaze + '.png';
        var img = $('#resultImg');
        img.src = url;
        img.alt = state.school + '瓦猫，心愿：' + wishText;
        var a = $('#downloadBtn');
        a.href = url;
        a.download = file;
        openSheet();
        blessing = false;
      });
    }, REDUCE ? 200 : 1600);
  }

  $('#blessBtn').addEventListener('click', bless);

  /* ---------------------------------------------------------- 结果面板 */
  var sheet = $('#resultSheet');
  var lastFocus = null;

  function openSheet() {
    lastFocus = document.activeElement;
    sheet.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    setTimeout(function () { $('.sheet__close', sheet).focus(); }, 30);
  }
  function closeSheet() {
    sheet.hidden = true;
    document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $$('[data-close]', sheet).forEach(function (b) { b.addEventListener('click', closeSheet); });
  $('#againBtn').addEventListener('click', function () {
    closeSheet();
    document.getElementById('ritual').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !sheet.hidden) closeSheet();
  });

  /* ---------------------------------------------------------- 翻卡 */
  $$('.card__inner').forEach(function (inner) {
    function toggle() {
      var on = inner.classList.toggle('is-flipped');
      inner.setAttribute('aria-pressed', on ? 'true' : 'false');
      Sound.flip();
    }
    inner.addEventListener('click', function (e) {
      if (e.target.closest('.pick')) return;
      toggle();
    });
    inner.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  $$('.pick').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var s = b.dataset.school;
      setSchool(s, true);
      var card = b.closest('.card__inner');
      if (card) { card.classList.remove('is-flipped'); card.setAttribute('aria-pressed', 'false'); }
      document.getElementById('ritual').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' });
      toast('已为「' + s + '」留好位置，往下选釉色吧');
    });
  });

  /* ---------------------------------------------------------- 声音开关 */
  var soundBtn = $('#soundBtn');
  soundBtn.addEventListener('click', function () {
    if (!Sound.init()) { toast('当前浏览器不支持声音'); return; }
    if (Sound.ctx.state === 'suspended') Sound.ctx.resume();
    Sound.on = !Sound.on;
    soundBtn.setAttribute('aria-pressed', Sound.on ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', Sound.on ? '关闭声音' : '开启声音');
    if (Sound.on) Sound.bless();
    toast(Sound.on ? '声音已开启 · 陶埙试音' : '声音已关闭');
  });

  /* ---------------------------------------------------------- toast */
  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
  }

  /* ---------------------------------------------------------- 分享 */
  $('#shareBtn').addEventListener('click', function () {
    var url = location.href;
    if (navigator.share) {
      navigator.share({ title: '瓦猫觉醒', text: '云南瓦猫的四种醒来方式，来请一尊回家。', url: url }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast('链接已复制，去粘贴给朋友吧'); },
        function () { window.prompt('复制这个链接分享：', url); });
    } else {
      window.prompt('复制这个链接分享：', url);
    }
  });

  /* ---------------------------------------------------------- 滚动 */
  var bar = $('.bar');
  var progress = $('#progressBar');
  var heroBg = $('#heroBg');
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || window.pageYOffset;
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progress.style.width = Math.min(100, (y / max) * 100) + '%';
      bar.classList.toggle('is-solid', y > 48);
      if (!REDUCE && heroBg && y < window.innerHeight * 1.2) {
        heroBg.style.setProperty('--py', Math.min(y * 0.22, 140) + 'px');
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* 进场 */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !REDUCE) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); ro.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* 数字 */
  var statsEl = $('.stats');
  var counted = false;
  function runCounters() {
    if (counted) return;
    counted = true;
    $$('[data-count]').forEach(function (el) {
      var target = parseFloat(el.dataset.count);
      var start = performance.now();
      var dur = 1100;
      function tick(now) {
        var t = Math.min(1, (now - start) / dur);
        var e = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * e).toString();
        if (t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { runCounters(); so.disconnect(); } });
    }, { threshold: 0.4 });
    if (statsEl) so.observe(statsEl);
  } else { runCounters(); }

  /* 章节指示 */
  var sections = ['intro', 'gallery', 'ritual', 'home'].map(function (id) { return document.getElementById(id); });
  var dots = $$('.dots a');
  if ('IntersectionObserver' in window) {
    var so2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        dots.forEach(function (d) { d.classList.toggle('is-active', d.dataset.dot === id); });
        $('.dots').classList.toggle('is-light', id === 'ritual');
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    sections.forEach(function (s) { if (s) so2.observe(s); });
  }

  /* ---------------------------------------------------------- 初始化 */
  function init() {
    setSchool('呈贡', true);
    setGlaze('赭红', true);
    state.step = 1; bumpStep(1);
    paint();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { paint(); });
    }
    // 预热其余底图
    setTimeout(function () {
      SCHOOLS.forEach(function (s) {
        GLAZES.forEach(function (g) { if (s !== state.school || g !== state.glaze) artImage(s + '|' + g); });
      });
    }, 1200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
