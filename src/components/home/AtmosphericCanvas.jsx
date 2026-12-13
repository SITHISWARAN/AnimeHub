import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../utils/motion.js';

const BLEND_DURATION_MS = 720;

function createParticlesForMode(mode, width, height) {
  const isMobile = width < 768;

  if (mode === 'ki-energy') {
    const count = isMobile ? 16 : 34;
    return Array.from({ length: count }, (_, idx) => ({
      kind: idx % 9 === 0 ? 'bolt' : idx % 3 === 0 ? 'streak' : 'orb',
      x: Math.random() * width,
      y: idx % 9 === 0 ? Math.random() * height * 0.45 : Math.random() * height,
      r: 1.6 + Math.random() * 2.9,
      len: 30 + Math.random() * 48,
      vy: -(1.5 + Math.random() * 2.8),
      vx: (Math.random() - 0.5) * 0.75,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.5 + Math.random() * 0.45,
      rgb: idx % 2 === 0 ? '253, 224, 71' : '56, 189, 248',
    }));
  }

  if (mode === 'flame-petals') {
    const count = isMobile ? 14 : 28;
    return Array.from({ length: count }, (_, idx) => ({
      kind: idx % 5 === 0 ? 'sparkle' : idx % 3 === 0 ? 'orb' : 'petal',
      x: Math.random() * width,
      y: idx % 5 === 0 ? height * (0.55 + Math.random() * 0.42) : Math.random() * height,
      size: 4.8 + Math.random() * 5.2,
      r: 1.6 + Math.random() * 2.4,
      vx: idx % 3 === 0 ? (Math.random() - 0.4) * 0.65 : -(0.55 + Math.random() * 0.9),
      vy: idx % 5 === 0 ? -0.15 : idx % 3 === 0 ? -(0.65 + Math.random() * 1.15) : 0.48 + Math.random() * 0.85,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.036,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.55 + Math.random() * 0.4,
      rgb: idx % 5 === 0 ? '94, 234, 212' : '251, 113, 56',
      petalRgb: idx % 3 === 0 ? '216, 180, 254' : idx % 2 === 0 ? '244, 114, 182' : '251, 113, 133',
    }));
  }

  if (mode === 'ocean-wind') {
    const count = isMobile ? 14 : 28;
    return Array.from({ length: count }, (_, idx) => ({
      kind: idx % 4 === 0 ? 'wind' : idx % 2 === 0 ? 'sparkle' : 'orb',
      x: Math.random() * width,
      y: idx % 2 === 0 ? height * (0.56 + Math.random() * 0.4) : Math.random() * height * 0.8,
      len: 54 + Math.random() * 96,
      r: 1.6 + Math.random() * 2.6,
      vx: idx % 2 === 0 ? 0.25 + Math.random() * 0.45 : 1.7 + Math.random() * 2.4,
      vy: (Math.random() - 0.5) * 0.25,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.42 + Math.random() * 0.46,
      rgb: idx % 2 === 0 ? '254, 249, 195' : idx % 3 === 0 ? '255, 255, 255' : '125, 211, 252',
    }));
  }

  if (mode === 'sunset-embers') {
    const count = isMobile ? 14 : 28;
    return Array.from({ length: count }, (_, idx) => ({
      kind: idx % 7 === 0 ? 'mist' : 'orb',
      x: Math.random() * width,
      y: idx % 7 === 0 ? height * (0.52 + Math.random() * 0.42) : Math.random() * height,
      r: idx % 7 === 0 ? 52 + Math.random() * 68 : 1.5 + Math.random() * 2.8,
      vx: idx % 7 === 0 ? 0.22 + Math.random() * 0.3 : 0.35 + Math.random() * 0.75,
      vy: idx % 7 === 0 ? -0.06 : -(0.55 + Math.random() * 1.15),
      phase: Math.random() * Math.PI * 2,
      alpha: idx % 7 === 0 ? 0.08 + Math.random() * 0.06 : 0.52 + Math.random() * 0.42,
      rgb: idx % 3 === 0 ? '253, 186, 116' : idx % 3 === 1 ? '253, 224, 71' : '249, 115, 22',
    }));
  }

  if (mode === 'cursed-energy') {
    const count = isMobile ? 16 : 32;
    return Array.from({ length: count }, (_, idx) => ({
      kind: idx % 3 === 0 ? 'streak' : 'orb',
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.8 + Math.random() * 3.1,
      len: 32 + Math.random() * 52,
      vx: (Math.random() - 0.5) * 0.65,
      vy: -(0.95 + Math.random() * 1.95),
      phase: Math.random() * Math.PI * 2,
      alpha: 0.52 + Math.random() * 0.44,
      rgb:
        idx % 3 === 0
          ? '192, 132, 252'
          : idx % 3 === 1
            ? '56, 189, 248'
            : '244, 63, 94',
    }));
  }

  // chakra-leaves
  const count = isMobile ? 14 : 28;
  return Array.from({ length: count }, (_, idx) => ({
    kind: idx % 3 === 0 ? 'petal' : 'orb',
    x: Math.random() * width,
    y: Math.random() * height,
    size: 5.2 + Math.random() * 5,
    r: 1.6 + Math.random() * 2.6,
    vx: idx % 3 === 0 ? -(0.6 + Math.random() * 1.0) : (Math.random() - 0.35) * 0.65,
    vy: idx % 3 === 0 ? 0.48 + Math.random() * 0.85 : -(0.72 + Math.random() * 1.35),
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.038,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.54 + Math.random() * 0.42,
    rgb: idx % 3 === 0 ? '251, 146, 60' : idx % 3 === 1 ? '253, 224, 71' : '192, 132, 252',
    petalRgb: idx % 3 === 0 ? '239, 68, 68' : idx % 2 === 0 ? '249, 115, 22' : '250, 204, 21',
  }));
}

function drawParticleLayer(ctx, particles, width, height, opacityMultiplier, frameScale) {
  if (opacityMultiplier <= 0.004 || particles.length === 0) {
    return;
  }

  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    p.phase += 0.028 * frameScale;

    if (p.kind === 'bolt') {
      // Occasional subtle electric ki flicker arc in the upper sky
      const flash = Math.sin(p.phase * 2.9);
      if (flash > 0.86) {
        const boltAlpha = ((flash - 0.86) / 0.14) * p.alpha * 0.72 * opacityMultiplier;
        ctx.strokeStyle = `rgba(${p.rgb}, ${boltAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + 14, p.y + 18);
        ctx.lineTo(p.x + 4, p.y + 34);
        ctx.lineTo(p.x + 22, p.y + 52);
        ctx.stroke();
      } else if (flash < -0.98) {
        p.x = Math.random() * width;
        p.y = Math.random() * height * 0.42;
      }
    } else if (p.kind === 'mist') {
      p.x += p.vx * frameScale;
      p.y += p.vy * frameScale;
      if (p.x > width + p.r) {
        p.x = -p.r;
        p.y = height * (0.52 + Math.random() * 0.42);
      }
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      const a = p.alpha * opacityMultiplier;
      grad.addColorStop(0, `rgba(${p.rgb}, ${a.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${p.rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'sparkle') {
      p.x += p.vx * frameScale;
      if (p.x > width + 16) {
        p.x = -16;
      }
      const twinkle = Math.pow(0.5 + 0.5 * Math.sin(p.phase * 2.1), 2);
      const a = p.alpha * twinkle * opacityMultiplier;
      if (a > 0.02) {
        const s = p.r * (1.2 + twinkle * 1.4);
        ctx.strokeStyle = `rgba(${p.rgb}, ${a.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x - s, p.y);
        ctx.lineTo(p.x + s, p.y);
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x, p.y + s);
        ctx.stroke();
      }
    } else if (p.kind === 'streak') {
      p.y += p.vy * frameScale;
      p.x += p.vx * frameScale;
      if (p.y < -p.len) {
        p.y = height + p.len;
        p.x = Math.random() * width;
      }
      ctx.strokeStyle = `rgba(${p.rgb}, ${(p.alpha * opacityMultiplier).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 3, p.y + p.len);
      ctx.stroke();
    } else if (p.kind === 'wind') {
      p.x += p.vx * frameScale;
      p.y += Math.sin(p.phase) * 0.32 * frameScale;
      if (p.x > width + p.len) {
        p.x = -p.len;
        p.y = Math.random() * height * 0.72;
      }
      ctx.strokeStyle = `rgba(${p.rgb}, ${(p.alpha * 0.65 * opacityMultiplier).toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.len, p.y + 4);
      ctx.stroke();
    } else if (p.kind === 'petal') {
      p.x += (p.vx + Math.sin(p.phase) * 0.48) * frameScale;
      p.y += p.vy * frameScale;
      p.angle += p.spin * frameScale;
      if (p.y > height + 20 || p.x < -24) {
        p.y = -18 - Math.random() * 50;
        p.x = width * 0.15 + Math.random() * (width * 0.95);
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = `rgba(${p.petalRgb}, ${(p.alpha * opacityMultiplier).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      p.x += (p.vx + Math.sin(p.phase) * 0.35) * frameScale;
      p.y += p.vy * frameScale;
      if (p.y < -14) {
        p.y = height + 14 + Math.random() * 35;
        p.x = Math.random() * width;
      } else if (p.x > width + 14) {
        p.x = -14;
        p.y = Math.random() * height;
      }
      const pulse = 0.68 + Math.sin(p.phase * 1.7) * 0.32;
      ctx.fillStyle = `rgba(${p.rgb}, ${(p.alpha * pulse * opacityMultiplier).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Lightweight universe-specific atmospheric Canvas overlay for all 6 hero worlds:
 * ki-energy (with subtle lightning arcs), flame-petals (with water glints),
 * ocean-wind (with sunlit sea sparkles), sunset-embers (with warm mist),
 * cursed-energy, and chakra-leaves.
 * Smoothly crossfades particle populations between scenes with zero canvas pop.
 */
export function AtmosphericCanvas({ mode = 'ki-energy' }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    mode,
    width: 0,
    height: 0,
    activeParticles: [],
    outgoingParticles: [],
    blendStart: 0,
    blending: false,
  });

  // Smoothly crossfade particles whenever the active scene mode changes
  useEffect(() => {
    const state = stateRef.current;
    if (state.mode === mode) {
      return;
    }
    state.mode = mode;
    if (state.width > 0 && state.height > 0) {
      state.outgoingParticles = state.activeParticles;
      state.activeParticles = createParticlesForMode(mode, state.width, state.height);
      state.blendStart = performance.now();
      state.blending = true;
    }
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined' || prefersReducedMotion()) {
      return undefined;
    }

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      return undefined;
    }

    let rafId = 0;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    let frameInterval = 0;
    let lastFrameAt = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(rect.width, 1);
      const height = Math.max(rect.height, 1);
      const isMobile = width < 768;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.5);
      frameInterval = isMobile ? 1000 / 30 : 0;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const state = stateRef.current;
      state.width = width;
      state.height = height;
      state.outgoingParticles = [];
      state.blending = false;
      state.activeParticles = createParticlesForMode(state.mode, width, height);
    };

    const drawFrame = (now) => {
      if (!isVisible || !isTabVisible) {
        rafId = 0;
        return;
      }

      if (frameInterval > 0 && now - lastFrameAt < frameInterval) {
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      const frameScale = lastFrameAt
        ? Math.min((now - lastFrameAt) / (1000 / 60), 4)
        : 1;
      lastFrameAt = now;

      const state = stateRef.current;
      ctx.clearRect(0, 0, state.width, state.height);

      if (state.blending) {
        const progress = Math.min((now - state.blendStart) / BLEND_DURATION_MS, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        drawParticleLayer(ctx, state.outgoingParticles, state.width, state.height, 1 - eased, frameScale);
        drawParticleLayer(ctx, state.activeParticles, state.width, state.height, eased, frameScale);
        if (progress >= 1) {
          state.blending = false;
          state.outgoingParticles = [];
        }
      } else {
        drawParticleLayer(ctx, state.activeParticles, state.width, state.height, 1, frameScale);
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const startLoop = () => {
      if (!rafId && isVisible && isTabVisible) {
        lastFrameAt = 0;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    resize();
    startLoop();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) {
          startLoop();
        }
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(canvas);

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    />
  );
}
