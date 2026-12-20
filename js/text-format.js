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
    .replace(/<[^>]*>/g, '')
    .replace(/\\[rn]|\r\n?/g, '\n')
    .replace(/\bMemoduendes?\b/gi, (m) => (m.endsWith('s') || m.endsWith('S') ? 'Memoespíritos' : 'Memoespírito'));
}

// Ordem importa: Dano Verdadeiro e Euforia separados antes dos 7 elementos; compostos antes de isolados
const HIGHLIGHT_RULES = [
  { regex: /\bDano\s+Verdadeiro\b/gi, cls: 'hl-grad hl-el-true' },
  { regex: /\b(?:Dano\s+de\s+Euforia|Euforia)\b/gi, cls: 'hl-grad hl-el-elation' },
  { regex: /\b(?:Cura\s+Realizada|Cura)\b/gi, cls: 'hl-grad hl-el-heal' },
  { regex: /\b(?:Dano\s+de\s+Fogo(?:\s+Adicional)?|Queimadura|Fogo)\b/gi, cls: 'hl-grad hl-el-fire' },
  { regex: /\b(?:Dano\s+de\s+Gelo(?:\s+Adicional)?|Congelamento|Gelo)\b/gi, cls: 'hl-grad hl-el-ice' },
  { regex: /\b(?:Dano\s+de\s+Raio(?:\s+Adicional)?|Choque|Raio)\b/gi, cls: 'hl-grad hl-el-lightning' },
  { regex: /\b(?:Dano\s+de\s+Vento(?:\s+Adicional)?|Cisalhamento\s+de\s+Vento|Vento)\b/gi, cls: 'hl-grad hl-el-wind' },
  { regex: /\b(?:Dano\s+Físico(?:\s+Adicional)?|Sangramento|Físico)\b/gi, cls: 'hl-grad hl-el-physical' },
  { regex: /\b(?:Dano\s+Quântico(?:\s+Adicional)?|Embaraço|Emaranhamento|Quântico)\b/gi, cls: 'hl-grad hl-el-quantum' },
  { regex: /\b(?:Dano\s+Imaginário(?:\s+Adicional)?|Aprisionamento|Imaginário)\b/gi, cls: 'hl-grad hl-el-imaginary' },
  {
    regex:
      /\b(?:PV\s+máximos?|PV\s+Máximos?|PV|ATQ|DEF|VEL|Chance\s+de\s+CRIT|Dano\s+CRIT|Efeito\s+de\s+Quebra|PEN\s+de\s+RES(?:\s+de\s+Todos\s+os\s+Tipos)?|RES(?:\s+de\s+Todos\s+os\s+Tipos|\s+a\s+Efeito)?|Taxa\s+de\s+Acerto\s+de\s+Efeito|Regeneração\s+de\s+Energia|Energia|Tenacidade|Super\s+Quebra|Pontos?\s+de\s+Perícia)\b/g,
    cls: 'hl-stat'
  },
  { regex: /\d+(?:[.,]\d+)?%?/g, cls: 'hl-num' }
];

function applyRuleToPlainSegments(html, regex, cls) {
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

export function withoutPlaceholders(text) {
  return text.replace(/#\d+(?:\[[^\]]*\])?%?/gi, '—');
}

export function highlightGameText(text = '', charId = '') {
  const cleaned = cleanGameMarkup(text, charId);
  const safe = escapeHtml(cleaned).replace(/\\n|\n/g, '<br>');
  return applyHighlights(withoutPlaceholders(safe));
}

// Exceções do texto PT na revisão pinada. Nunca buscar outra linha ou fabricar o quinto valor.
const missingFifth=new Set(['1140710','1140711']);
export function classifyDescription(template,params,index,id,table='character_skills') {
  // As três tabelas parametrizadas desta revisão não contêm HTML de origem.
  if(/[<>]/.test(template)) return 'malformed';
  const row=params[index]??[];
  const source=cleanGameMarkup(template,id);
  const missing=[];
  const remainder=source.replace(/#(\d+)\[(i|f\d+)\](%?)/g,(token,col)=>{
    if(!Number.isFinite(row[Number(col)-1])) missing.push(token);
    return '';
  });
  if(/#\d+|[<>]|\{(?:NICKNAME|[MF]#)/.test(remainder)) return 'malformed';
  if(!missing.length) return 'complete';
  return table==='character_skills' && missingFifth.has(id) && row.length===1 &&
    missing.length===1 && missing[0]==='#5[i]%' ? 'source_incomplete':'malformed';
}

export function formatParameterizedDesc(template = '', params = [], levelIndex = 0, charId = '', exact = false) {
  const cleaned = cleanGameMarkup(template, charId);
  const safe = escapeHtml(cleaned).replace(/\\n|\n/g, '<br>');
  const row = params?.[levelIndex] ?? [];

  const withParams = safe.replace(/#(\d+)\[(i|f\d+)\](%?)/g, (_match, idxStr, fmt, pct) => {
    const rawVal = row[Number(idxStr) - 1];
    if (!Number.isFinite(rawVal)) return '—';

    const scaled = pct === '%' ? rawVal * 100 : rawVal;
    let formatted;
    if (exact) {
      formatted = String(Number(scaled.toFixed(6))).replace('.', ',');
    } else if (fmt === 'i') {
      formatted = String(Math.round(scaled));
    } else {
      const decimals = Number(fmt.slice(1)) || 1;
      formatted = Number(scaled.toFixed(decimals)).toString().replace('.', ',');
    }
    return `<span class="hl-num">${formatted}${pct}</span>`;
  });

  return applyHighlights(withoutPlaceholders(withParams));
}
