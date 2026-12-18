export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function isFemaleTrailblazer(charId) {
  const num = Number(charId);
  return num >= 8000 && num % 2 === 0;
}

export function cleanGameMarkup(text = '', charId = '') {
  const female = isFemaleTrailblazer(charId);
  return String(text)
    .replace(/\{F#([^}]*)\}/g, female ? '$1' : '')
    .replace(/\{M#([^}]*)\}/g, female ? '' : '$1')
    .replace(/\{NICKNAME\}/g, female ? 'Desbravadora' : 'Desbravador')
    .replace(/<\/?(?:unbreak|color[^>]*|i|b|u)>/gi, '')
    .replace(/\bMemoduendes?\b/gi, (m) => (m.endsWith('s') || m.endsWith('S') ? 'Memoespíritos' : 'Memoespírito'));
}

// Ordem importa: elementos antes de stats para não quebrar "Dano de ..."
const HIGHLIGHT_RULES = [
  { regex: /\b(?:Dano\s+de\s+Fogo(?:\s+Adicional)?|Fogo|Queimadura)\b/gi, cls: 'hl-el-fire' },
  { regex: /\b(?:Dano\s+de\s+Gelo(?:\s+Adicional)?|Gelo|Congelamento)\b/gi, cls: 'hl-el-ice' },
  { regex: /\b(?:Dano\s+de\s+Raio(?:\s+Adicional)?|Raio|Choque)\b/gi, cls: 'hl-el-lightning' },
  { regex: /\b(?:Dano\s+de\s+Vento(?:\s+Adicional)?|Vento|Cisalhamento\s+de\s+Vento)\b/gi, cls: 'hl-el-wind' },
  { regex: /\b(?:Dano\s+Físico(?:\s+Adicional)?|Físico|Sangramento)\b/gi, cls: 'hl-el-physical' },
  { regex: /\b(?:Dano\s+Quântico(?:\s+Adicional)?|Quântico|Emaranhamento)\b/gi, cls: 'hl-el-quantum' },
  { regex: /\b(?:Dano\s+Imaginário(?:\s+Adicional)?|Imaginário|Aprisionamento)\b/gi, cls: 'hl-el-imaginary' },
  { regex: /\b(?:Dano\s+Verdadeiro|Dano\s+de\s+Euforia|Euforia)\b/gi, cls: 'hl-el-true' },
  {
    regex:
      /\b(?:PV\s+máximos?|PV\s+Máximos?|PV|ATQ|DEF|VEL|Chance\s+de\s+CRIT|Dano\s+CRIT|Efeito\s+de\s+Quebra|PEN\s+de\s+RES(?:\s+de\s+Todos\s+os\s+Tipos)?|RES(?:\s+de\s+Todos\s+os\s+Tipos|\s+a\s+Efeito)?|Taxa\s+de\s+Acerto\s+de\s+Efeito|Regeneração\s+de\s+Energia|Energia|Tenacidade|Super\s+Quebra|Pontos?\s+de\s+Perícia)\b/g,
    cls: 'hl-stat'
  },
  { regex: /\d+(?:[.,]\d+)?%?/g, cls: 'hl-num' }
];

function applyRuleToPlainSegments(html, regex, cls) {
  // Divide em tags existentes (<span ...>...</span> ou <br>) vs texto puro
  const segments = html.split(/(<span[^>]*>.*?<\/span>|<br\s*\/?>)/gi);
  return segments
    .map((seg) => {
      if (!seg || seg.startsWith('<')) return seg;
      return seg.replace(regex, (match) => `<span class="${cls}">${match}</span>`);
    })
    .join('');
}

function applyHighlights(safeHtml) {
  let out = safeHtml;
  for (const rule of HIGHLIGHT_RULES) {
    out = applyRuleToPlainSegments(out, rule.regex, rule.cls);
  }
  return out;
}

export function highlightGameText(text = '', charId = '') {
  const cleaned = cleanGameMarkup(text, charId);
  const safe = escapeHtml(cleaned).replace(/\\n|\n/g, '<br>');
  return applyHighlights(safe);
}

export function formatParameterizedDesc(template = '', params = [], levelIndex = 0, charId = '') {
  const cleaned = cleanGameMarkup(template, charId);
  const safe = escapeHtml(cleaned).replace(/\\n|\n/g, '<br>');
  const row = Array.isArray(params?.[levelIndex])
    ? params[levelIndex]
    : Array.isArray(params?.[params.length - 1])
      ? params[params.length - 1]
      : [];

  const withParams = safe.replace(/#(\d+)\[(i|f\d+)\](%?)/g, (_match, idxStr, fmt, pct) => {
    const rawVal = row[Number(idxStr) - 1];
    if (typeof rawVal !== 'number') return _match;

    const scaled = pct === '%' ? rawVal * 100 : rawVal;
    let formatted;
    if (fmt === 'i') {
      formatted = String(Math.round(scaled));
    } else {
      const decimals = Number(fmt.slice(1)) || 1;
      formatted = Number(scaled.toFixed(decimals)).toString().replace('.', ',');
    }
    return `<span class="hl-num">${formatted}${pct}</span>`;
  });

  return applyHighlights(withParams);
}
