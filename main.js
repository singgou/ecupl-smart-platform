(() => {
  const isExport = document.documentElement.classList.contains('export');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* =========================================================
     1. 阻尼惯性平滑滚动（Apple / Framer 级丝滑滚轮手感）
     ========================================================= */
  let currentY = scrollY;
  let targetY = scrollY;
  let rafId = 0;
  let lastT = 0;

  const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);

  const stepSmooth = (now) => {
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000) || 0.016;
    lastT = now;
    targetY = clamp(targetY, 0, maxScroll());
    const diff = targetY - currentY;
    if (Math.abs(diff) > 0.45) {
      const k = 1 - Math.exp(-10.5 * dt);
      currentY += diff * k;
      scrollTo(0, currentY);
      rafId = requestAnimationFrame(stepSmooth);
    } else {
      currentY = targetY;
      scrollTo(0, targetY);
      rafId = 0;
      lastT = 0;
    }
  };

  const kickSmooth = () => {
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(stepSmooth);
    }
  };

  const smoothScrollTo = (y) => {
    const dest = clamp(y, 0, maxScroll());
    if (isExport || reducedMotion) {
      scrollTo(0, dest);
      currentY = targetY = dest;
      return;
    }
    if (!rafId) currentY = scrollY;
    targetY = dest;
    kickSmooth();
  };

  if (!isExport && !reducedMotion) {
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || document.body.classList.contains('modal-lock')) return;
      if (e.target.closest('.sp-list, .gallery')) return;
      // 仅拦截纵向滚动为主的操作
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (!rafId) currentY = targetY = scrollY;
      const mult = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? innerHeight * 0.85 : 1;
      targetY = clamp(targetY + e.deltaY * mult * 0.92, 0, maxScroll());
      kickSmooth();
    }, { passive: false });

    addEventListener('scroll', () => {
      if (!rafId) currentY = targetY = scrollY;
    }, { passive: true });
  }

  /* =========================================================
     2. 导航毛玻璃 + 顶部进度线 + Apple 式二级展开菜单
     ========================================================= */
  const nav = $('#nav');
  const progressBar = $('#scrollProgress');
  const megaPanes = $$('.mega__pane');
  const megaLinks = $$('.nav__links a[data-mega]');
  let megaTimer = 0;

  const openMega = (idx) => {
    clearTimeout(megaTimer);
    document.body.classList.add('mega-open');
    megaPanes.forEach((p, i) => p.classList.toggle('is-active', i === idx));
    megaLinks.forEach((a) => a.classList.toggle('is-hover', +a.dataset.mega === idx));
  };

  const closeMega = (delay = 0) => {
    clearTimeout(megaTimer);
    const run = () => {
      document.body.classList.remove('mega-open');
      megaLinks.forEach((a) => a.classList.remove('is-hover'));
    };
    if (delay > 0) megaTimer = setTimeout(run, delay);
    else run();
  };

  megaLinks.forEach((a) => {
    a.addEventListener('mouseenter', () => openMega(+a.dataset.mega));
    a.addEventListener('focus', () => openMega(+a.dataset.mega));
  });
  $$('.nav__links a:not([data-mega])').forEach((a) => {
    a.addEventListener('mouseenter', () => closeMega(90));
  });
  nav.addEventListener('mouseenter', () => clearTimeout(megaTimer));
  nav.addEventListener('mouseleave', () => closeMega(150));
  $('#navBackdrop')?.addEventListener('click', () => closeMega(0));
  $$('#megaMenu a').forEach((a) => a.addEventListener('click', () => closeMega(0)));

  /* =========================================================
     3. 首屏校园慢轮播（北大风范） + 滚动展开（Apple 风范）
     ========================================================= */
  const hero = $('#hero');
  const heroSlides = $$('.hero__slide');
  const heroTabs = $$('.hero__tab');
  const heroCap = $('.hero__caption');
  const heroCapZh = $('#heroCapZh');
  const heroCapEn = $('#heroCapEn');
  let heroIdx = 0;
  let heroTimer = 0;

  const setHeroSlide = (idx) => {
    heroIdx = (idx + heroSlides.length) % heroSlides.length;
    heroSlides.forEach((s, i) => s.classList.toggle('is-active', i === heroIdx));
    heroTabs.forEach((t, i) => {
      const on = i === heroIdx;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      // 重置进度条动画
      const bar = $('i', t);
      if (bar && on) {
        bar.style.animation = 'none';
        void bar.offsetWidth;
        bar.style.animation = '';
      }
    });
    const active = heroSlides[heroIdx];
    if (active && heroCap) {
      heroCap.classList.add('is-switching');
      setTimeout(() => {
        heroCapZh.textContent = active.dataset.title || '';
        heroCapEn.textContent = active.dataset.en || '';
        heroCap.classList.remove('is-switching');
      }, 180);
    }
  };

  const startHeroAuto = () => {
    if (isExport || reducedMotion) return;
    clearInterval(heroTimer);
    heroTimer = setInterval(() => {
      if (scrollY < innerHeight * 1.2 && !document.hidden) {
        setHeroSlide(heroIdx + 1);
      }
    }, 6000);
  };

  heroTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      setHeroSlide(+btn.dataset.slide);
      startHeroAuto();
    });
  });
  startHeroAuto();

  const updateHeroProgress = () => {
    if (isExport) return;
    const total = hero.offsetHeight - innerHeight;
    const p = clamp(-hero.getBoundingClientRect().top / (total * 0.82), 0, 1);
    hero.style.setProperty('--p', p.toFixed(4));
  };

  /* =========================================================
     4. 理念陈述文字逐字点亮
     ========================================================= */
  const statementText = $('#statementText');
  const wrapChars = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        [...n.textContent].forEach((c) => {
          const s = document.createElement('span');
          s.className = 'ch';
          s.textContent = c;
          frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else wrapChars(n);
    });
  };
  if (statementText) wrapChars(statementText);
  const chars = statementText ? $$('.ch', statementText) : [];

  const updateStatementLight = () => {
    if (isExport || !statementText) return;
    const r = statementText.getBoundingClientRect();
    const start = innerHeight * 0.86;
    const end = innerHeight * 0.34;
    const p = clamp((start - r.top) / (start - end + r.height * 0.55), 0, 1);
    const n = Math.round(p * chars.length);
    chars.forEach((c, i) => c.classList.toggle('lit', i < n));
  };

  /* =========================================================
     5. 四大板块：Apple 式固定滚动叙事 + 点击直达
     ========================================================= */
  const modulesTrack = $('#modulesTrack');
  const mItems = $$('.m-item');
  const mSlides = $$('.m-slide');
  const mFills = [$('#mFill0'), $('#mFill1'), $('#mFill2'), $('#mFill3')];
  let activeModule = 0;

  const activateModule = (idx) => {
    activeModule = idx;
    mItems.forEach((el, i) => {
      const on = i === idx;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    mSlides.forEach((el, i) => el.classList.toggle('is-active', i === idx));
  };

  const updateModulesNarrative = () => {
    if (isExport || !modulesTrack) return;
    const rect = modulesTrack.getBoundingClientRect();
    const scrollable = Math.max(1, modulesTrack.offsetHeight - innerHeight + 76);
    const raw = clamp((-rect.top + 76) / scrollable, 0, 0.9999);
    const idx = clamp(Math.floor(raw * 4), 0, 3);
    if (idx !== activeModule) activateModule(idx);
    mFills.forEach((fill, i) => {
      if (!fill) return;
      const seg = clamp(raw * 4 - i, 0, 1);
      fill.style.setProperty('--fill', `${(seg * 100).toFixed(1)}%`);
    });
  };

  const scrollToModule = (idx) => {
    if (!modulesTrack) return;
    const top = modulesTrack.getBoundingClientRect().top + scrollY - 76;
    const scrollable = Math.max(0, modulesTrack.offsetHeight - innerHeight + 76);
    const dest = top + (idx + 0.12) * (scrollable / 4);
    activateModule(idx);
    smoothScrollTo(dest);
  };

  mItems.forEach((item) => {
    const idx = +item.dataset.idx;
    item.addEventListener('click', () => scrollToModule(idx));
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        scrollToModule(idx);
      }
    });
  });

  /* =========================================================
     6. 照片微视差（克制 ±14px 景深） + 全局帧同步
     ========================================================= */
  const parallaxImgs = $$('[data-parallax]');
  const updateParallax = () => {
    if (isExport || reducedMotion) return;
    parallaxImgs.forEach((img) => {
      const parent = img.parentElement;
      if (!parent) return;
      const r = parent.getBoundingClientRect();
      if (r.bottom < -100 || r.top > innerHeight + 100) return;
      const centerRatio = ((r.top + r.height / 2) - innerHeight / 2) / (innerHeight / 2);
      const py = clamp(centerRatio * -14, -16, 16);
      img.style.setProperty('--py', `${py.toFixed(1)}px`);
    });
  };

  let scrollTicking = false;
  const onScrollFrame = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      nav.classList.toggle('is-scrolled', scrollY > 10);
      if (progressBar && !isExport) {
        const sp = maxScroll() > 0 ? clamp(scrollY / maxScroll(), 0, 1) : 0;
        progressBar.style.setProperty('--sp', sp.toFixed(4));
      }
      updateHeroProgress();
      updateStatementLight();
      updateModulesNarrative();
      updateParallax();
      scrollTicking = false;
    });
  };
  addEventListener('scroll', onScrollFrame, { passive: true });
  addEventListener('resize', onScrollFrame);
  onScrollFrame();

  /* 锚点与板块直达平滑跳转 */
  document.addEventListener('click', (e) => {
    const goMod = e.target.closest('[data-go-module]');
    if (goMod && !e.target.closest('[data-open-search]')) {
      e.preventDefault();
      closeMega(0);
      scrollToModule(+goMod.dataset.goModule);
      return;
    }
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor || anchor.hasAttribute('data-open-login') || anchor.hasAttribute('data-open-search')) return;
    const id = anchor.getAttribute('href');
    if (!id || id === '#') return;
    const target = $(id);
    if (target) {
      e.preventDefault();
      closeMega(0);
      const y = id === '#top' ? 0 : target.getBoundingClientRect().top + scrollY - 56;
      smoothScrollTo(y);
    }
  });

  /* =========================================================
     7. 入场动画与统计数字
     ========================================================= */
  const revealIO = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        revealIO.unobserve(e.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -50px 0px' });
  $$('[data-reveal]').forEach((el) => revealIO.observe(el));

  const fmt = (n) => n.toLocaleString('en-US');
  const countIO = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      if (isExport || reducedMotion) return;
      const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1500;
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const ease = 1 - Math.pow(1 - k, 4);
        el.textContent = fmt(Math.round(to * ease));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.55 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* =========================================================
     8. 智慧模拟法庭：阶段推进 + 角色实时评分联动
     ========================================================= */
  const courtScript = [
    [['书记员', '请全体起立，审判长、审判员入庭。'], ['审判长 · AI', '现在开庭。核对当事人及诉讼代理人身份，宣布法庭纪律。']],
    [['审判长 · AI', '下面进行法庭调查，请原告陈述诉讼请求及事实理由。'], ['原告代理人 · 你', '原告请求判令被告立即停止超许可范围处理数据行为，并赔偿经济损失……', 1]],
    [['审判长 · AI', '下面进入法庭辩论阶段。请原告代理人围绕争议焦点发表辩论意见。'], ['原告代理人 · 你', '依据《民法典》第五百七十七条，被告超出约定范围使用数据，构成违约，应当承担继续履行、赔偿损失等责任……', 1]],
    [['审判长 · AI', '法庭辩论终结。请原、被告双方依次作最后陈述。'], ['原告代理人 · 你', '原告坚持全部诉讼请求，恳请合议庭查明事实，依法予以支持。', 1]],
    [['审判长 · AI', '合议庭评议完毕，现在当庭宣判。'], ['AI 智能评议', '本次实训综合得分 92 分：请求权基础检索准确，抗辩回应逻辑严密。']],
  ];
  const steps = $$('#steps li');
  const transcript = $('#transcript');
  steps.forEach((li, i) => li.addEventListener('click', () => {
    steps.forEach((s, j) => { s.className = j < i ? 'done' : j === i ? 'current' : ''; });
    transcript.innerHTML = courtScript[i].map(([r, t, me]) =>
      `<div class="msg${me ? ' msg--me' : ''}"><span class="msg__role">${r}</span><p>${t}</p></div>`).join('');
  }));

  const courtScore = $('#courtScore');
  const courtBars = $$('#courtBars .bar i');
  $$('#roles button').forEach((btn) => btn.addEventListener('click', () => {
    $$('#roles button').forEach((x) => x.classList.toggle('on', x === btn));
    if (courtScore && btn.dataset.score) courtScore.textContent = btn.dataset.score;
    const vals = [btn.dataset.b1, btn.dataset.b2, btn.dataset.b3];
    courtBars.forEach((bar, idx) => {
      if (vals[idx]) bar.style.setProperty('--v', vals[idx]);
    });
  }));

  /* =========================================================
     9. 平台动态与通知分类筛选
     ========================================================= */
  const noticeTabs = $$('#noticeTabs button');
  const notices = $$('#noticeList .notice');
  noticeTabs.forEach((tab) => tab.addEventListener('click', () => {
    const cat = tab.dataset.cat;
    noticeTabs.forEach((t) => t.classList.toggle('is-on', t === tab));
    notices.forEach((item) => {
      const match = cat === 'all' || item.dataset.cat === cat;
      item.classList.toggle('is-dim', !match);
    });
  }));
  notices.forEach((n) => n.addEventListener('click', () => openModal(loginModal)));

  /* =========================================================
     10. 校园画廊拖动 + 建筑志全屏灯箱
     ========================================================= */
  const gallery = $('#gallery');
  const shots = $$('.shot', gallery);
  const stepWidth = () => (gallery.querySelector('.shot')?.offsetWidth || 620) + 20;
  $('#gNext')?.addEventListener('click', () => gallery.scrollBy({ left: stepWidth(), behavior: 'smooth' }));
  $('#gPrev')?.addEventListener('click', () => gallery.scrollBy({ left: -stepWidth(), behavior: 'smooth' }));

  let gDown = false, gSx = 0, gSl = 0, gMoved = false;
  gallery?.addEventListener('pointerdown', (e) => {
    gDown = true; gMoved = false; gSx = e.clientX; gSl = gallery.scrollLeft;
    gallery.classList.add('dragging');
  });
  addEventListener('pointerup', () => {
    gDown = false;
    gallery?.classList.remove('dragging');
  });
  gallery?.addEventListener('pointermove', (e) => {
    if (!gDown) return;
    const dx = e.clientX - gSx;
    if (Math.abs(dx) > 6) gMoved = true;
    gallery.scrollLeft = gSl - dx;
  });

  /* 灯箱控制 */
  const loginModal = $('#loginModal');
  const searchModal = $('#searchModal');
  const lightboxModal = $('#lightboxModal');
  let lbIdx = 0;

  const openModal = (m) => {
    if (!m) return;
    closeMega(0);
    $$('.modal.is-open').forEach((x) => { if (x !== m) x.classList.remove('is-open'); });
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-lock');
  };

  const closeAllModals = () => {
    $$('.modal.is-open').forEach((m) => {
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
    document.body.classList.remove('modal-lock');
  };

  const renderLightbox = (idx) => {
    lbIdx = (idx + shots.length) % shots.length;
    const shot = shots[lbIdx];
    if (!shot) return;
    const img = $('img', shot);
    const title = $('figcaption b', shot)?.textContent || '';
    const sub = $('figcaption span', shot)?.textContent || '';
    const lbImg = $('#lbImg');
    lbImg.style.opacity = '0.35';
    setTimeout(() => {
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbImg.style.opacity = '1';
    }, 100);
    $('#lbTitle').textContent = title;
    $('#lbSub').textContent = sub;
    $('#lbStory').textContent = shot.dataset.story || '';
  };

  shots.forEach((shot, i) => {
    shot.addEventListener('click', () => {
      if (gMoved) return;
      renderLightbox(i);
      openModal(lightboxModal);
    });
    shot.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        renderLightbox(i);
        openModal(lightboxModal);
      }
    });
  });
  $('#lbPrev')?.addEventListener('click', () => renderLightbox(lbIdx - 1));
  $('#lbNext')?.addEventListener('click', () => renderLightbox(lbIdx + 1));

  /* =========================================================
     11. 登录卡片与登录弹窗（多实例复用 + 矢量二维码）
     ========================================================= */
  $$('[data-auth-widget]').forEach((widget) => {
    const seg = $('.segment', widget);
    const buttons = $$('button', seg);
    const labelEl = $('[data-role-label]', widget);
    const inputEl = $('[data-role-input]', widget);
    const vForm = $('.view--form', widget);
    const vQr = $('.view--qr', widget);

    buttons.forEach((b, i) => b.addEventListener('click', () => {
      buttons.forEach((x) => x.classList.toggle('on', x === b));
      seg.style.setProperty('--i', i);
      if (labelEl) labelEl.textContent = b.dataset.label;
      if (inputEl) inputEl.placeholder = `请输入${b.dataset.label}`;
    }));

    $('[data-to-qr]', widget)?.addEventListener('click', () => {
      vForm.classList.remove('is-on');
      vQr.classList.add('is-on');
    });
    $('[data-to-form]', widget)?.addEventListener('click', () => {
      vQr.classList.remove('is-on');
      vForm.classList.add('is-on');
    });
  });

  const buildQrSvg = () => {
    const N = 25; let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    let cells = '';
    const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" rx="1.6" fill="none" stroke="#1D1D1F" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".8" fill="#1D1D1F"/>`;
    const inFinder = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (inFinder(x, y) || (x > 9 && x < 15 && y > 9 && y < 15)) continue;
      if (rnd() > 0.52) cells += `<rect x="${x + .1}" y="${y + .1}" width=".8" height=".8" rx=".25" fill="#1D1D1F"/>`;
    }
    return `<svg viewBox="-.5 -.5 ${N + 1} ${N + 1}" width="100%" height="100%" style="stroke:none">${finder(.5, .5)}${finder(N - 7.5, .5)}${finder(.5, N - 7.5)}${cells}</svg>`;
  };
  const qrMarkup = buildQrSvg();
  $$('.qr').forEach((q) => { q.innerHTML = qrMarkup; });

  document.addEventListener('click', (e) => {
    const loginTrigger = e.target.closest('[data-open-login]');
    if (loginTrigger) {
      e.preventDefault();
      openModal(loginModal);
      setTimeout(() => $('[data-role-input]', loginModal)?.focus(), 120);
      return;
    }
    if (e.target.closest('[data-close-modal]')) {
      closeAllModals();
    }
  });

  /* =========================================================
     12. Spotlight 全局检索（Ctrl+K / ⌘+K）
     ========================================================= */
  const catalog = [
    { cat: '学习资源', title: '《中华人民共和国民法典》合同编通则司法解释与关联判例', sub: '法规与指导案例库', mod: 0 },
    { cat: '学习资源', title: '最高人民法院指导性案例要旨汇编（全本智能检索）', sub: '裁判规则库', mod: 0 },
    { cat: '学习资源', title: '中外核心法学期刊与近代华政法学史料馆藏', sub: '学术文献库', mod: 0 },
    { cat: '数智课程', title: '刑法学总论 · 国家级一流本科课程（AI 知识图谱版）', sub: '168 个知识节点', mod: 1 },
    { cat: '数智课程', title: '民法学原理与请求权基础分析方法', sub: '精品课程 · AI 学伴', mod: 1 },
    { cat: '数智课程', title: '国际经济法与涉外法治实务（全英文数智课）', sub: '涉外法治课群', mod: 1 },
    { cat: '微专业', title: '「数据法学与人工智能治理」跨学科微专业', sub: '15 学分 · 电子微证书', mod: 2 },
    { cat: '微专业', title: '「涉外法治与国际商事仲裁」拔尖微专业', sub: '模块化修读', mod: 2 },
    { cat: '微专业', title: '「知识产权与科技金融合规」微专业培养方案', sub: '产教融合', mod: 2 },
    { cat: '模拟实训', title: '智慧模拟法庭 · 民事数据许可合同纠纷庭审对抗', sub: '多角色 AI 实时评议', target: '#simulation' },
    { cat: '模拟实训', title: '物证技术与犯罪现场勘查国家级虚拟仿真实验', sub: '沉浸式实训舱', target: '#simulation' },
  ];

  const searchInput = $('#searchInput');
  const searchResults = $('#searchResults');

  const renderSearch = (q = '') => {
    if (!searchResults) return;
    const kw = q.trim().toLowerCase();
    const list = kw
      ? catalog.filter((x) => (x.title + x.cat + x.sub).toLowerCase().includes(kw))
      : catalog.slice(0, 6);
    if (!list.length) {
      searchResults.innerHTML = `<li class="sp-item"><span class="sp-item__title" style="color:#86868B">未找到与「${q}」直接匹配的条目，可尝试检索“民法典”“数据法学”或“模拟法庭”。</span></li>`;
      return;
    }
    searchResults.innerHTML = list.map((item, idx) => `
      <li class="sp-item" data-ridx="${idx}" data-mod="${item.mod ?? ''}" data-target="${item.target ?? ''}">
        <span class="sp-item__cat">${item.cat}</span>
        <span class="sp-item__title">${item.title}</span>
        <span class="sp-item__sub">${item.sub} ›</span>
      </li>`).join('');
  };

  const triggerSearchModal = (prefill = '') => {
    openModal(searchModal);
    if (searchInput) {
      searchInput.value = prefill;
      renderSearch(prefill);
      setTimeout(() => searchInput.focus(), 80);
    }
  };

  $('#openSearch')?.addEventListener('click', () => triggerSearchModal(''));
  document.addEventListener('click', (e) => {
    const st = e.target.closest('[data-open-search]');
    if (st) {
      e.preventDefault();
      triggerSearchModal(st.dataset.openSearch || '');
    }
  });
  searchInput?.addEventListener('input', () => renderSearch(searchInput.value));
  $$('#spQuickTags button').forEach((b) => b.addEventListener('click', () => {
    searchInput.value = b.dataset.q;
    renderSearch(b.dataset.q);
    searchInput.focus();
  }));
  searchResults?.addEventListener('click', (e) => {
    const row = e.target.closest('.sp-item');
    if (!row) return;
    closeAllModals();
    if (row.dataset.target) {
      const el = $(row.dataset.target);
      if (el) smoothScrollTo(el.getBoundingClientRect().top + scrollY - 56);
    } else if (row.dataset.mod !== '') {
      scrollToModule(+row.dataset.mod);
    }
  });

  /* 全局键盘快捷键：Ctrl/Cmd+K 打开检索，Esc 关闭面板，左右键切灯箱 */
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      triggerSearchModal('');
      return;
    }
    if (e.key === 'Escape') {
      closeMega(0);
      closeAllModals();
      return;
    }
    if (lightboxModal?.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') renderLightbox(lbIdx - 1);
      if (e.key === 'ArrowRight') renderLightbox(lbIdx + 1);
    }
  });
})();
