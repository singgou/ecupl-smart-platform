(() => {
  const isExport = document.documentElement.classList.contains('export');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* =========================================================
     1. 北大/清华式独立板块分屏切换引擎
        - 第一屏还原 v1 开屏效果：下滑第 1 下，圆角校园图展开为全屏；
        - 再下滑 1 下，直接切换到下一个独立板块（绝不一滑到底，也绝不卡在某板块滑四下）
     ========================================================= */
  const screens = $$('.screen');
  const chapterDots = $$('.chapter-dot');
  const hero = $('#sec-hero');
  const progressBar = $('#scrollProgress');
  let curScreen = 0;
  let heroExpanded = false;
  let pageLock = false;
  let tlTimer = 0;

  /* 板块 05（百年校园）顶部横线从左到右依次展开动画 */
  const tlFill = $('#tlLineFill');
  const tlNodes = $$('#timelineNodes .tl-node');
  const runTimelineSequence = () => {
    if (!tlFill || !tlNodes.length) return;
    if (isExport) {
      tlFill.style.width = '100%';
      tlNodes.forEach((n) => n.classList.add('is-lit'));
      return;
    }
    clearInterval(tlTimer);
    tlNodes.forEach((n, i) => n.classList.toggle('is-lit', i === 0));
    tlFill.style.transition = 'none';
    tlFill.style.width = '4%';
    void tlFill.offsetWidth;
    tlFill.style.transition = 'width .55s cubic-bezier(.16, 1, .3, 1)';

    let step = 0;
    const widths = ['12%', '38%', '68%', '100%'];
    tlFill.style.width = widths[0];
    tlTimer = setInterval(() => {
      step++;
      if (step < tlNodes.length) {
        tlFill.style.width = widths[step];
        tlNodes[step].classList.add('is-lit');
      } else {
        clearInterval(tlTimer);
      }
    }, 460);
  };

  /* 鼠标悬停时间轴节点时，横线精准停在对应位置 */
  tlNodes.forEach((node, idx) => {
    const widths = ['12%', '38%', '68%', '100%'];
    node.addEventListener('mouseenter', () => {
      clearInterval(tlTimer);
      if (tlFill) tlFill.style.width = widths[idx];
      tlNodes.forEach((n, i) => n.classList.toggle('is-lit', i <= idx));
    });
  });
  $('#timelineWrap')?.addEventListener('mouseleave', () => {
    if (tlFill) tlFill.style.width = '100%';
    tlNodes.forEach((n) => n.classList.add('is-lit'));
  });

  const setActiveScreen = (idx, scroll = true) => {
    curScreen = clamp(idx, 0, screens.length - 1);
    screens.forEach((sec, i) => sec.classList.toggle('is-current', i === curScreen));
    chapterDots.forEach((dot, i) => dot.classList.toggle('is-active', i === curScreen));
    if (progressBar && !isExport) {
      progressBar.style.setProperty('--sp', (curScreen / Math.max(1, screens.length - 1)).toFixed(4));
    }
    if (curScreen === 4) runTimelineSequence();
    if (scroll && screens[curScreen]) {
      pageLock = true;
      screens[curScreen].scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => { pageLock = false; }, 740);
    }
  };

  const setHeroExpanded = (expanded) => {
    heroExpanded = expanded;
    hero?.classList.toggle('is-expanded', expanded);
    pageLock = true;
    setTimeout(() => { pageLock = false; }, 680);
  };

  if (!isExport && !reducedMotion) {
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || document.body.classList.contains('modal-lock')) return;
      if (e.target.closest('.sp-list')) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (pageLock || Math.abs(e.deltaY) < 8) return;

      const dir = e.deltaY > 0 ? 1 : -1;
      // 第一屏开屏两段式：卡片态 <-> 全屏展开态 -> 第二屏
      if (curScreen === 0) {
        if (dir > 0 && !heroExpanded) {
          setHeroExpanded(true);
          return;
        }
        if (dir < 0 && heroExpanded) {
          setHeroExpanded(false);
          return;
        }
      }
      const next = clamp(curScreen + dir, 0, screens.length - 1);
      if (next !== curScreen) {
        if (next === 0) heroExpanded = true;
        hero?.classList.toggle('is-expanded', heroExpanded);
        setActiveScreen(next, true);
      }
    }, { passive: false });

    addEventListener('keydown', (e) => {
      if (document.body.classList.contains('modal-lock')) return;
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'PageDown' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (pageLock) return;
        if (curScreen === 0 && !heroExpanded) { setHeroExpanded(true); return; }
        setActiveScreen(curScreen + 1, true);
      } else if (e.key === 'PageUp' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (pageLock) return;
        if (curScreen === 0 && heroExpanded) { setHeroExpanded(false); return; }
        setActiveScreen(curScreen - 1, true);
      }
    });

    // 若用户直接拖动浏览器右侧滚动条，自动同步当前独立章节状态
    const screenIO = new IntersectionObserver((entries) => {
      if (pageLock) return;
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
          const idx = +(entry.target.dataset.screenIdx || 0);
          setActiveScreen(idx, false);
        }
      });
    }, { threshold: [0.45] });
    screens.forEach((s) => screenIO.observe(s));
  } else if (isExport) {
    runTimelineSequence();
  }

  chapterDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = +dot.dataset.screen;
      if (idx === 0) {
        heroExpanded = false;
        hero?.classList.remove('is-expanded');
      }
      setActiveScreen(idx, true);
    });
  });

  /* =========================================================
     2. 导航二级展开面板
     ========================================================= */
  const nav = $('#nav');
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
     3. 首屏校园慢轮播（鼠标移上暂停）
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
      }, 160);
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
      if (!heroPaused && !document.hidden && curScreen === 0) {
        heroElapsed += now - heroLastT;
        if (heroElapsed >= 6000) setHeroSlide(heroIdx + 1);
      }
      heroLastT = now;
    }, 200);
  }

  /* =========================================================
     4. 北大式四张竖卡 + 清华式四板块工作台 + 顶部横线展开联动
     ========================================================= */
  const pcards = $$('.pcard');
  const pkuLineFill = $('#pkuLineFill');
  const wbTabs = $$('.wb-tab');
  const wbPanes = $$('.wb-pane');
  const wbLineFill = $('#wbLineFill');

  const activateCard = (idx) => {
    pcards.forEach((c, i) => c.classList.toggle('is-active', i === idx));
    if (pkuLineFill) pkuLineFill.style.width = `${(idx + 1) * 25}%`;
  };

  const activateWorkbench = (idx) => {
    activateCard(idx);
    wbTabs.forEach((t, i) => {
      const on = i === idx;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    wbPanes.forEach((p, i) => p.classList.toggle('is-active', i === idx));
    if (wbLineFill) wbLineFill.style.width = `${(idx + 1) * 25}%`;
  };

  pcards.forEach((card, idx) => {
    card.addEventListener('mouseenter', () => activateWorkbench(idx));
    card.addEventListener('focus', () => activateWorkbench(idx));
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-go-module]')) return;
      activateWorkbench(idx);
      setActiveScreen(2, true);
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
      activateWorkbench(+goMod.dataset.goModule);
      setActiveScreen(2, true);
      return;
    }
    const gotoScr = e.target.closest('[data-goto-screen]');
    if (gotoScr) {
      e.preventDefault();
      closeMega(0);
      const sIdx = +gotoScr.dataset.gotoScreen;
      if (gotoScr.dataset.pickCard !== undefined) {
        activateWorkbench(+gotoScr.dataset.pickCard);
      }
      if (sIdx === 0) {
        heroExpanded = false;
        hero?.classList.remove('is-expanded');
      }
      setActiveScreen(sIdx, true);
    }
  });

  /* 工作台侧栏胶囊切换 */
  $$('.wb-pane').forEach((pane) => {
    const btns = $$('.roles button', pane);
    btns.forEach((b) => b.addEventListener('click', () => {
      btns.forEach((x) => x.classList.toggle('on', x === b));
    }));
  });

  /* =========================================================
     5. 智慧模拟法庭：阶段推进 + 角色实时评分联动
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
     6. 平台动态与华政光影分类筛选
     ========================================================= */
  const noticeTabs = $$('#noticeTabs button');
  const notices = $$('#noticeList .ncard');
  noticeTabs.forEach((tab) => tab.addEventListener('click', () => {
    const cat = tab.dataset.cat;
    noticeTabs.forEach((t) => t.classList.toggle('is-on', t === tab));
    notices.forEach((item) => {
      const match = cat === 'all' || item.dataset.cat === cat;
      item.classList.toggle('is-dim', !match);
    });
  }));

  /* =========================================================
     7. 校园画卷：自动平滑循环播放 + 鼠标放上即停 + 建筑志灯箱
     ========================================================= */
  const galleryWrap = $('#galleryWrap');
  const galleryTrack = $('#galleryTrack');
  const galleryDot = $('#galleryDot');
  const baseShots = galleryTrack ? $$('.shot', galleryTrack) : [];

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
  let marqueeSpeed = 1;
  let lastMarqueeT = performance.now();

  const getLoopWidth = () => {
    if (!galleryTrack || !baseShots.length) return 3600;
    let w = 0;
    for (let i = 0; i < baseShots.length; i++) {
      w += baseShots[i].offsetWidth + 18;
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

  $('#gNext')?.addEventListener('click', () => { marqueeTargetOffset += 460; });
  $('#gPrev')?.addEventListener('click', () => { marqueeTargetOffset -= 460; });

  if (!isExport && !reducedMotion && galleryTrack) {
    const tickMarquee = (now) => {
      const dt = Math.min(0.05, (now - lastMarqueeT) / 1000) || 0.016;
      lastMarqueeT = now;

      const targetSpeed = marqueePaused ? 0 : 1;
      marqueeSpeed += (targetSpeed - marqueeSpeed) * Math.min(1, dt * 12);

      let stepDelta = 0;
      if (Math.abs(marqueeTargetOffset) > 0.5) {
        stepDelta = marqueeTargetOffset * Math.min(1, dt * 9);
        marqueeTargetOffset -= stepDelta;
      }

      const loopW = getLoopWidth();
      marqueeX += (42 * marqueeSpeed * dt) + stepDelta;
      if (marqueeX >= loopW) marqueeX -= loopW;
      if (marqueeX < 0) marqueeX += loopW;

      galleryTrack.style.transform = `translate3d(${-marqueeX.toFixed(2)}px, 0, 0)`;
      requestAnimationFrame(tickMarquee);
    };
    requestAnimationFrame(tickMarquee);
  }

  /* =========================================================
     8. 灯箱、登录与 Spotlight 检索弹窗
     ========================================================= */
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
    activateWorkbench(+row.dataset.mod);
    setActiveScreen(2, true);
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
