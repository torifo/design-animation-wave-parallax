/* ────────────────────────────────────────────
   B2 · SVG Wave Parallax
   - 各 .wave-parallax[data-wave-parallax] を初期化
   - 子要素 [data-wave-speed] ごとに:
     - SVG パスを生成（コンテナ幅 × 2 で繰り返し可能なパス）
     - 横ドリフト CSS animation duration を設定
   - スクロール時に各レイヤーの translateY を data-wave-speed × scroll で更新
   - リサイズで再構築
   ──────────────────────────────────────────── */

(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /** Generate a smooth wave path from x=0 to x=width.
   *  Uses cubic bezier with alternating control points to form sinusoidal hills.
   *  Total path forms a closed area down to y=320 (viewBox bottom). */
  const buildWavePath = (width, baseY, amp, segments) => {
    // We want the path to be seamlessly tileable: y at x=0 and x=width must match.
    // We use an even number of half-cycles so the wave returns to baseY at the end.
    let d = `M 0 ${baseY}`;
    const segW = width / segments;
    for (let i = 0; i < segments; i++) {
      const x0 = i * segW;
      const x1 = (i + 1) * segW;
      const dir = i % 2 === 0 ? -1 : 1; // up first, then down, ...
      const cy = baseY + dir * amp;
      const ctrl1x = x0 + segW * 0.35;
      const ctrl2x = x1 - segW * 0.35;
      d += ` C ${ctrl1x} ${cy}, ${ctrl2x} ${cy}, ${x1} ${baseY}`;
    }
    // Close down to the bottom of the viewBox
    d += ` L ${width} 320 L 0 320 Z`;
    return d;
  };

  const init = (root) => {
    const layers = root.querySelectorAll('.wp-layer');

    const buildLayer = (layer, containerW) => {
      const speed = parseFloat(layer.dataset.waveSpeed) || 0.3;
      const amp = parseFloat(layer.dataset.waveAmp) || 30;
      const base = parseFloat(layer.dataset.waveBase) || 200;
      const segments = parseInt(layer.dataset.waveSegments) || 6;
      const color = layer.dataset.waveColor || '#888';
      const driftDur = parseFloat(layer.dataset.waveDrift) || 30;

      // Width chosen so the inner SVG (200% wide) covers viewport × 2
      // viewBox width is divided into `segments` and segments is even -> seamless loop
      const evenSeg = segments % 2 === 0 ? segments : segments + 1;
      const vbWidth = 2880;

      let svg = layer.querySelector('svg');
      if (!svg) {
        svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('preserveAspectRatio', 'none');
        layer.appendChild(svg);
      }
      svg.setAttribute('viewBox', `0 0 ${vbWidth} 320`);

      const d = buildWavePath(vbWidth, base, amp, evenSeg);
      svg.innerHTML = `<path d="${d}" fill="${color}"/>`;

      // Set drift duration + wave color via CSS variables
      layer.style.setProperty('--drift-dur', `${driftDur}s`);
      layer.style.setProperty('--wave-color', color);

      // Store speed for the scroll handler (avoid re-parsing each frame)
      layer._wpSpeed = speed;
    };

    // Layers extend `sectionH` px BELOW the section, so that when they
    // translate up by (scrolled × speed), the solid color buffer (::after)
    // keeps the visible bottom filled. Buffer = sectionH is sufficient
    // because max(scrolled) ≈ sectionH and max(speed) < 1.
    const layoutLayers = () => {
      const sectionH = Math.max(root.clientHeight, 320);
      layers.forEach(layer => {
        layer.style.bottom = `-${sectionH}px`;
        layer.style.height = `${sectionH + 320}px`;
      });
    };

    const buildAll = () => {
      const w = root.clientWidth;
      layoutLayers();
      layers.forEach(l => buildLayer(l, w));
    };

    // ── Velocity-driven displacement ──────────
    // 波はスクロール「位置」ではなくスクロール「速度」(px/frame) に比例して上昇する。
    // そっと巻けばほぼ動かず、速く弾くとクレストがキッカー付近まで跳ね上がる。
    // 巻くのを止めると rest 位置（下）へふわっと戻る。
    const VEL_SCALE = 16;    // (deadzone を超えた px/frame) → 変位ベース
    const MAX_BASE  = 820;   // 共有変位ベースの上限（最大上昇量を決める）
    const DEADZONE  = 8;     // これ以下の px/frame では一切動かない（そっと巻く）
    const RISE      = 0.20;  // 上昇方向へのスムージング（キビキビ）
    const FALL      = 0.055; // rest へ戻るスムージング（遅い＝ふわっと）

    let inView = true;
    let lastY = window.scrollY || window.pageYOffset || 0;
    let pendingDelta = 0;    // 前フレームからのスクロール距離(px)
    let base = 0;            // 現在の共有変位量（>= 0）
    let looping = false;

    const apply = () => {
      layers.forEach(layer => {
        layer.style.setProperty('--scroll-y', `${-base * layer._wpSpeed}px`);
      });
    };

    const frame = () => {
      const inst = pendingDelta;          // このフレームでのスクロール距離
      pendingDelta = 0;
      const eff = Math.max(0, inst - DEADZONE);
      const target = inView ? Math.min(eff * VEL_SCALE, MAX_BASE) : 0;
      // 上昇は速く、復帰はゆっくり
      base += (target - base) * (target > base ? RISE : FALL);
      apply();

      if (base > 0.3 || pendingDelta > 0) {
        requestAnimationFrame(frame);
      } else {
        base = 0;
        apply();                          // rest に確定
        looping = false;
      }
    };

    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      pendingDelta += Math.abs(y - lastY);  // 方向に依らず「速さ」で反応
      lastY = y;
      if (!looping) {
        looping = true;
        requestAnimationFrame(frame);
      }
    };

    // セクションが視野外のときは寄与を止める
    const io = new IntersectionObserver(
      (entries) => { inView = entries[0].isIntersecting; },
      { rootMargin: '200px 0px' }
    );
    io.observe(root);

    // ── Resize: ジオメトリ再構築 ──────────
    let resizeT;
    const onResize = () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(buildAll, 150);
    };

    // ── Initial ──────────
    buildAll();
    apply();   // rest 状態（base = 0、波は下にいる）
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
  };

  document.querySelectorAll('[data-wave-parallax]').forEach(init);
})();
