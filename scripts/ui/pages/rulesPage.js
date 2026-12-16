import { getSettings } from '../../core/state.js';
import { I18N } from '../../data/i18n.js';
import { escapeHtml } from '../components.js';

export function renderRulesPage() {
  const lang = getSettings().language;
  const sections = (I18N[lang] || I18N.ru).rulesSections;

  const rulesGrid = document.createElement('article');
  rulesGrid.className = 'rules-grid';

  sections.forEach((sec, idx) => {
    const card = document.createElement('section');
    card.className = 'rules-card';
    card.innerHTML = `
      <div class="rules-card-head">
        <span class="rules-step-num tabular-nums">${idx + 1}</span>
        <h3 class="rules-heading">${escapeHtml(sec.title)}</h3>
      </div>
      <ul class="rules-list">
        ${sec.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
      </ul>
    `;
    rulesGrid.appendChild(card);
  });

  return rulesGrid;
}
