(() => {
  const isExport = document.documentElement.classList.contains('export');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* =========================================================
     1. 导航顶部进度细线 + 展开二级菜单（无任何滚轮劫持，原生丝滑）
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
     2. 首屏校园慢轮播（北大式画卷，鼠标移上即暂停）
     ========================================================= */
  const heroMedia = $('#heroMedia');
  const heroSlides = $$('.hero__slide');
  const heroTabs = $$('.hero__tab');
  const heroCap = $('.hero__caption');
  const heroCapZh = $('#heroCapZh');
  const heroCapEn = $('#heroCapEn');
  let heroIdx = 0;
  let heroPaused = false;
  let heroElapsed = 0;
  let heroLastT = performance.now();

  const setHeroSlide = (idx) => {
    heroIdx = (idx + heroSlides.length) % heroSlides.length;
    heroElapsed = 0;
    heroSlides.forEach((s, i) => s.classList.toggle('is-active', i === heroIdx));
    heroTabs.forEach((t, i) => {
      const on = i === heroIdx;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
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
      }, 170);
    }
  };

  heroMedia?.addEventListener('mouseenter', () => { heroPaused = true; });
  heroMedia?.addEventListener('mouseleave', () => { heroPaused = false; heroLastT = performance.now(); });
  heroTabs.forEach((btn) => {
    btn.addEventListener('click', () => setHeroSlide(+btn.dataset.slide));
  });

  if (!isExport && !reducedMotion) {
    setInterval(() => {
      const now = performance.now();
      if (!heroPaused && !document.hidden && scrollY < innerHeight) {
        heroElapsed += now - heroLastT;
        if (heroElapsed >= 6000) setHeroSlide(heroIdx + 1);
      }
      heroLastT = now;
    }, 200);
  }

  /* =========================================================
     3. 理念陈述文字逐字点亮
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
    const start = innerHeight * 0.88;
    const end = innerHeight * 0.36;
    const p = clamp((start - r.top) / (start - end + r.height * 0.5), 0, 1);
    const n = Math.round(p * chars.length);
    chars.forEach((c, i) => c.classList.toggle('lit', i < n));
  };

  /* =========================================================
     4. 四大板块卡片 × 深度交互工作台（清华式四板块平等联动）
     ========================================================= */
  const bcards = $$('.bcard');
  const wbTabs = $$('.wb-tab');
  const wbPanes = $$('.wb-pane');
  const showcase = $('#showcase');

  const activateWorkbench = (idx) => {
    bcards.forEach((c, i) => c.classList.toggle('is-active', i === idx));
    wbTabs.forEach((t, i) => {
      const on = i === idx;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    wbPanes.forEach((p, i) => p.classList.toggle('is-active', i === idx));
  };

  const jumpToWorkbench = (idx, scroll = true) => {
    activateWorkbench(idx);
    if (scroll && showcase) {
      const y = showcase.getBoundingClientRect().top + scrollY - 72;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  bcards.forEach((card, idx) => {
    card.addEventListener('mouseenter', () => activateWorkbench(idx));
    card.addEventListener('click', () => jumpToWorkbench(idx, true));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        jumpToWorkbench(idx, true);
      }
    });
  });

  wbTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateWorkbench(idx));
    tab.addEventListener('mouseenter', () => activateWorkbench(idx));
  });

  document.addEventListener('click', (e) => {
    const goMod = e.target.closest('[data-go-module]');
    if (goMod && !e.target.closest('[data-open-search]')) {
      e.preventDefault();
      closeMega(0);
      jumpToWorkbench(+goMod.dataset.goModule, true);
    }
  });

  /* 工作台侧栏胶囊按钮通用切换 */
  $$('.wb-pane').forEach((pane) => {
    const btns = $$('.roles button', pane);
    btns.forEach((b) => b.addEventListener('click', () => {
      btns.forEach((x) => x.classList.toggle('on', x === b));
    }));
  });

  /* =========================================================
     5. 滚动进度与入场动画
     ========================================================= */
  let scrollTicking = false;
  const onScrollFrame = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const maxS = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      if (progressBar && !isExport) {
        progressBar.style.setProperty('--sp', clamp(scrollY / maxS, 0, 1).toFixed(4));
      }
      updateStatementLight();
      scrollTicking = false;
    });
  };
  addEventListener('scroll', onScrollFrame, { passive: true });
  addEventListener('resize', onScrollFrame);
  onScrollFrame();

  const revealIO = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        revealIO.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('[data-reveal]').forEach((el) => revealIO.observe(el));

  const fmt = (n) => n.toLocaleString('en-US');
  const countIO = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      if (isExport || reducedMotion) return;
      const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1400;
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const ease = 1 - Math.pow(1 - k, 4);
        el.textContent = fmt(Math.round(to * ease));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* =========================================================
     6. 智慧模拟法庭：阶段推进 + 角色实时评分联动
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
    if (courtScore && btn.dataset.score) courtScore.textContent = btn.dataset.score;
    const vals = [btn.dataset.b1, btn.dataset.b2, btn.dataset.b3];
    courtBars.forEach((bar, idx) => {
      if (vals[idx]) bar.style.setProperty('--v', vals[idx]);
    });
  }));

  /* =========================================================
     7. 平台动态与通知分类筛选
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

  /* =========================================================
     8. 校园画廊：自动平滑循环播放 + 鼠标放上即停 + 建筑志灯箱
     ========================================================= */
  const galleryWrap = $('#galleryWrap');
  const galleryTrack = $('#galleryTrack');
  const galleryDot = $('#galleryDot');
  const baseShots = galleryTrack ? $$('.shot', galleryTrack) : [];

  // 复制一组卡片以实现无缝循环滚动（导出静态图时不复制）
  if (!isExport && galleryTrack && baseShots.length) {
    baseShots.forEach((node) => {
      const clone = node.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.tabIndex = -1;
      galleryTrack.appendChild(clone);
    });
  }

  let marqueeX = 0;
  let marqueeTargetOffset = 0;
  let marqueePaused = false;
  let marqueeSpeed = 1; // 1 = 正常播放, 0 = 暂停
  let lastMarqueeT = performance.now();

  const getLoopWidth = () => {
    if (!galleryTrack || !baseShots.length) return 3000;
    // 前 6 张卡片及其间距的总宽度
    let w = 0;
    for (let i = 0; i < baseShots.length; i++) {
      w += baseShots[i].offsetWidth + 20;
    }
    return w;
  };

  const setGalleryPause = (pause) => {
    marqueePaused = pause;
    galleryDot?.classList.toggle('is-paused', pause);
  };

  galleryWrap?.addEventListener('mouseenter', () => setGalleryPause(true));
  galleryWrap?.addEventListener('mouseleave', () => setGalleryPause(false));
  galleryWrap?.addEventListener('focusin', () => setGalleryPause(true));
  galleryWrap?.addEventListener('focusout', () => setGalleryPause(false));

  $('#gNext')?.addEventListener('click', () => { marqueeTargetOffset += 500; });
  $('#gPrev')?.addEventListener('click', () => { marqueeTargetOffset -= 500; });

  if (!isExport && !reducedMotion && galleryTrack) {
    const tickMarquee = (now) => {
      const dt = Math.min(0.05, (now - lastMarqueeT) / 1000) || 0.016;
      lastMarqueeT = now;

      // 鼠标移入时柔和减速至 0，移出时柔和恢复
      const targetSpeed = marqueePaused ? 0 : 1;
      marqueeSpeed += (targetSpeed - marqueeSpeed) * Math.min(1, dt * 10);

      // 左右按钮点击的平滑位移叠加
      let stepDelta = 0;
      if (Math.abs(marqueeTargetOffset) > 0.5) {
        stepDelta = marqueeTargetOffset * Math.min(1, dt * 9);
        marqueeTargetOffset -= stepDelta;
      }

      const loopW = getLoopWidth();
      marqueeX += (44 * marqueeSpeed * dt) + stepDelta;
      if (marqueeX >= loopW) marqueeX -= loopW;
      if (marqueeX < 0) marqueeX += loopW;

      galleryTrack.style.transform = `translate3d(${-marqueeX.toFixed(2)}px, 0, 0)`;
      requestAnimationFrame(tickMarquee);
    };
    requestAnimationFrame(tickMarquee);
  }

  /* 灯箱与弹窗控制 */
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

  notices.forEach((n) => n.addEventListener('click', () => openModal(loginModal)));

  const renderLightbox = (idx) => {
    lbIdx = (idx + baseShots.length) % baseShots.length;
    const shot = baseShots[lbIdx];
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
    }, 90);
    $('#lbTitle').textContent = title;
    $('#lbSub').textContent = sub;
    $('#lbStory').textContent = shot.dataset.story || '';
  };

  galleryTrack?.addEventListener('click', (e) => {
    const shot = e.target.closest('.shot');
    if (!shot) return;
    renderLightbox(+(shot.dataset.idx || 0));
    openModal(lightboxModal);
  });
  $('#lbPrev')?.addEventListener('click', () => renderLightbox(lbIdx - 1));
  $('#lbNext')?.addEventListener('click', () => renderLightbox(lbIdx + 1));

  /* =========================================================
     9. 登录卡片与登录弹窗（多实例复用 + 矢量二维码）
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
     10. Spotlight 全局检索（Ctrl+K / ⌘+K）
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
    { cat: '模拟实训', title: '智慧模拟法庭 · 民事数据许可合同纠纷庭审对抗', sub: '多角色 AI 实时评议', mod: 3 },
    { cat: '模拟实训', title: '物证技术与犯罪现场勘查国家级虚拟仿真实验', sub: '沉浸式实训舱', mod: 3 },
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
      <li class="sp-item" data-ridx="${idx}" data-mod="${item.mod}">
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
    if (!row || row.dataset.mod === undefined) return;
    closeAllModals();
    jumpToWorkbench(+row.dataset.mod, true);
  });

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
