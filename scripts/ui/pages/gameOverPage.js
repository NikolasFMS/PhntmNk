import {
  abandonGame,
  getGame,
  getSecretWordObj,
  getSettings,
  openSheetModal,
} from '../../core/state.js';
import { playClick } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import { ICONS, escapeHtml, getTeamIcon, getTeamLabel } from '../components.js';

/**
 * Lightweight 60fps canvas celebration burst tailored to the winning team
 * (golden sun sparks + amber ribbons for Sun, silver-indigo starlight for Moon).
 * Automatically cleans up when unmounted and respects prefers-reduced-motion.
 */
function launchVictoryCanvas(canvas, winner) {
  if (!canvas) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const palette =
    winner === 'sun'
      ? ['#f5b841', '#e07b24', '#ffe8a3', '#c88a28', '#ffffff']
      : ['#93abff', '#6366f1', '#dbe5ff', '#dfae4e', '#ffffff'];

  let width = 0;
  let height = 0;

  const resize = () => {
    const rect = canvas.parentElement?.getBoundingClientRect();
    if (!rect) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  resize();

  const particles = [];

  const spawnBurst = (cx, cy, count, power) => {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = (1.6 + Math.random() * 4.4) * power;
      const shapes = ['star', 'ribbon', 'diamond', 'dot'];
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.1 * power,
        size: 3.5 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.18,
        color: palette[Math.floor(Math.random() * palette.length)],
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        life: 1,
        decay: 0.0085 + Math.random() * 0.007,
        drag: 0.985,
        gravity: 0.075 + Math.random() * 0.035,
      });
    }
  };

  // First central crest burst immediately
  spawnBurst(width * 0.5, height * 0.32, 54, 1.05);

  // Second celebratory shimmer wave
  const wave2 = setTimeout(() => {
    if (!canvas.isConnected) return;
    resize();
    spawnBurst(width * 0.28, height * 0.28, 26, 0.85);
    spawnBurst(width * 0.72, height * 0.28, 26, 0.85);
  }, 520);

  const drawFourPointStar = (c, size) => {
    c.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 === 0 ? size : size * 0.36;
      const a = (i * Math.PI) / 4;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
  };

  let rafId = null;

  const frame = () => {
    if (!canvas.isConnected) {
      clearTimeout(wave2);
      return;
    }
    ctx.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vRot;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > height + 24) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.25));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      if (p.shape === 'star') {
        drawFourPointStar(ctx, p.size);
      } else if (p.shape === 'ribbon') {
        ctx.fillRect(-p.size * 0.9, -p.size * 0.32, p.size * 1.8, p.size * 0.64);
      } else if (p.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 0.85);
        ctx.lineTo(p.size * 0.55, 0);
        ctx.lineTo(0, p.size * 0.85);
        ctx.lineTo(-p.size * 0.55, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  };

  rafId = requestAnimationFrame(frame);

  return () => {
    clearTimeout(wave2);
    if (rafId) cancelAnimationFrame(rafId);
  };
}

export function renderGameOverPage() {
  const game = getGame();
  const lang = getSettings().language;
  const wordObj = getSecretWordObj(game);
  const secretText = wordObj ? wordObj[lang] : '—';
  const isWin = game.winner === 'sun' || game.winner === 'moon';
  const teamClass = isWin ? `is-win-${game.winner}` : 'is-draw';

  const stage = document.createElement('div');
  stage.className = `screen-shell gameover-shell ${teamClass}`;
  stage.innerHTML = `
    ${isWin ? '<canvas class="victory-canvas" aria-hidden="true"></canvas>' : ''}

    <div class="screen-body gameover-body">
      <div class="victory-crest-stage">
        ${
          isWin
            ? `
          <span class="victory-halo" aria-hidden="true"></span>
          <span class="victory-ring" aria-hidden="true"></span>
          <span class="victory-ring victory-ring-delayed" aria-hidden="true"></span>
        `
            : ''
        }
        <div class="curtain-emblem victory-emblem ${isWin ? `emblem-${game.winner}` : 'emblem-neutral'} victory-pop">
          ${isWin ? getTeamIcon(game.winner) : ICONS.eye}
        </div>
        ${isWin ? `<span class="victory-trophy-badge" aria-hidden="true">${ICONS.trophy}</span>` : ''}
      </div>

      <h1 class="hero-title victory-title">${escapeHtml(
        isWin
          ? t(lang, 'gameOverWinTitle', { team: getTeamLabel(lang, game.winner) })
          : t(lang, 'gameOverDrawTitle')
      )}</h1>
      <p class="body-copy hero-lead">${escapeHtml(
        isWin ? t(lang, 'gameOverWinDesc') : t(lang, 'gameOverDrawDesc')
      )}</p>

      <div class="secret-reveal-plaque ${isWin ? 'is-victory' : ''}">
        <span class="secret-reminder-label">${escapeHtml(t(lang, 'revealedSecretLabel'))}</span>
        <strong class="revealed-secret-word reveal-animate">${escapeHtml(secretText)}</strong>
      </div>

      ${
        game.digitalPad
          ? `<button type="button" class="btn btn-ghost btn-sm view-final-pad-btn">${ICONS.grid}<span>${escapeHtml(t(lang, 'seancePadTitle'))}</span></button>`
          : ''
      }
    </div>

    <div class="screen-footer gameover-footer">
      <div class="footer-split-weighted">
        <button type="button" class="btn btn-secondary to-lobby-btn">${escapeHtml(t(lang, 'navMenuShort'))}</button>
        <button type="button" class="btn btn-primary play-again-btn">${ICONS.refresh}<span>${escapeHtml(t(lang, 'playAgainBtn'))}</span></button>
      </div>
    </div>
  `;

  if (isWin) {
    const canvas = stage.querySelector('.victory-canvas');
    requestAnimationFrame(() => launchVictoryCanvas(canvas, game.winner));
  }

  const padBtn = stage.querySelector('.view-final-pad-btn');
  if (padBtn) {
    padBtn.addEventListener('click', () => {
      playClick();
      openSheetModal('pad');
    });
  }

  stage.querySelector('.play-again-btn').addEventListener('click', () => {
    playClick();
    abandonGame();
    window.dispatchEvent(new CustomEvent('phantom:open-setup'));
  });

  stage.querySelector('.to-lobby-btn').addEventListener('click', () => {
    playClick();
    abandonGame();
  });

  return stage;
}
