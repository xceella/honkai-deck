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
    .replace(/<\/?(?:unbreak|color[^>]*|i|b|u)>/gi, '');
}

const ELEMENT_PATTERNS = [
  { regex: /\b(Dano\s+de\s+Fogo|Fogo|Queimadura)\b/gi, cls: 'hl-el-fire' },
  { regex: /\b(Dano\s+de\s+Gelo|Gelo|Congelamento)\b/gi, cls: 'hl-el-ice' },
  { regex: /\b(Dano\s+de\s+Raio|Raio|Choque)\b/gi, cls: 'hl-el-lightning' },
  { regex: /\b(Dano\s+de\s+Vento|Vento|Cisalhamento\s+de\s+Vento)\b/gi, cls: 'hl-el-wind' },
  { regex: /\b(Dano\s+Físico|Físico|Sangramento)\b/gi, cls: 'hl-el-physical' },
  { regex: /\b(Dano\s+Quântico|Quântico|Emaranhamento)\b/gi, cls: 'hl-el-quantum' },
  { regex: /\b(Dano\s+Imaginário|Imaginário|Aprisionamento)\b/gi, cls: 'hl-el-imaginary' },
  { regex: /\b(Dano\s+Verdadeiro|Dano\s+de\s+Euforia|Euforia)\b/gi, cls: 'hl-el-true' }
];

const STAT_PATTERN =
  /\b(PV\s+máximos?|PV|ATQ|DEF|VEL|Chance\s+de\s+CRIT|Dano\s+CRIT|Efeito\s+de\s+Quebra|PEN\s+de\s+RES(?:\s+de\s+Todos\s+os\s+Tipos)?|RES(?:\s+a\s+Efeito)?|Taxa\s+de\s+Acerto\s+de\s+Efeito|Regeneração\s+de\s+Energia|Energia|Tenacidade|Super\s+Quebra|Pontos?\s+de\s+Perícia)\b/g;

function applyHighlights(safeHtml) {
  // Protege tags HTML já existentes (como <br> ou <span class="hl-num">) para não casar dentro de atributos
  const tokens = [];
  let text = safeHtml.replace(/<[^>]+>/g, (tag) => {
    const idx = tokens.push(tag) - 1;
    return `\u0000${idx}\u0000`;
  });

  // 1. Números e porcentagens que ainda não estejam destacados
  text = text.replace(/(\d+(?:[.,]\d+)?%?)/g, '<span class="hl-num">$1</span>');

  // 2. Elementos na cor oficial
  for (const { regex, cls } of ELEMENT_PATTERNS) {
    text = text.replace(regex, (m) => `<span class="${cls}">${m}</span>`);
  }

  // 3. Atributos e termos-chave de combate (fora de spans já criados)
  const parts = text.split(/(<span[^>]*>.*?<\/span>)/g);
  text = parts
    .map((part) => {
      if (part.startsWith('<span')) return part;
      return part.replace(STAT_PATTERN, '<span class="hl-stat">$1</span>');
    })
    .join('');

  // Restaura tags originais
  return text.replace(/\u0000(\d+)\u0000/g, (_m, idx) => tokens[Number(idx)] || '');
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
