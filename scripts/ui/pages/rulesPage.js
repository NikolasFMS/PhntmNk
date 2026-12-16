import { getSettings } from '../../core/state.js';
import { I18N } from '../../data/i18n.js';
import { escapeHtml } from '../components.js';

export function renderRulesPage() {
  const lang = getSettings().language;
  const sections = (I18N[lang] || I18N.ru).rulesSections;

  const wrapper = document.createElement('div');
  wrapper.className = 'modal-content-stack';

  const rulesArticle = document.createElement('article');
  rulesArticle.className = 'rules-article';

  sections.forEach((sec, idx) => {
    const block = document.createElement('section');
    block.className = 'rules-block';
    block.innerHTML = `
      <h3 class="rules-heading">${idx + 1}. ${escapeHtml(sec.title)}</h3>
      <ul class="rules-list">
        ${sec.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
      </ul>
    `;
    rulesArticle.appendChild(block);
  });

  wrapper.appendChild(rulesArticle);
  return wrapper;
}
