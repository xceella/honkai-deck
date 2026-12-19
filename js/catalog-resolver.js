import { fetchCatalogJson, loadLocalJson, RELEASE, REVISION } from './data-loader.js?v=28';
import { ENGINE, COUNTERS, NOVAFLARE, SIGNATURES, EX_MATERIAL, BINDINGS } from './engine-contract.js?v=28';
import { cleanGameMarkup, withoutPlaceholders } from './text-format.js?v=28';

export const TABLES = [
  'characters', 'character_promotions', 'character_skills', 'character_skill_trees', 'character_ranks',
  'light_cones', 'light_cone_promotions', 'light_cone_ranks', 'relics', 'relic_sets', 'paths', 'elements', 'items'
];
export const LOCAL = ['manifest','character_rules','cone_rules','relic_rules','signature_cones','pros_cons_1','pros_cons_2'];

const SLOT_ORDER = ['HEAD', 'HAND', 'BODY', 'FOOT', 'NECK', 'OBJECT'];
const SLOT_LABELS_PT = {
  HEAD: 'Cabeça',
  HAND: 'Mãos',
  BODY: 'Corpo',
  FOOT: 'Pés',
  NECK: 'Esfera Plana',
  OBJECT: 'Corda de Ligação'
};
function buildNormalizedSets(setsObj, relicsObj) {
  const piecesBySet = new Map();
  for (const relic of Object.values(relicsObj || {})) {
    if (!relic || !relic.set_id || !relic.type) continue;
    const sid = String(relic.set_id);
    if (!piecesBySet.has(sid)) piecesBySet.set(sid, new Map());
    const slotMap = piecesBySet.get(sid);
    const existing = slotMap.get(relic.type);
    if (!existing || (relic.rarity || 0) >= (existing.rarity || 0)) {
      slotMap.set(relic.type, relic);
    }
  }

  const list = [];
  for (const rawSet of Object.values(setsObj || {})) {
    if (!rawSet || !rawSet.id || !rawSet.name) continue;
    const numericId = Number(rawSet.id);
    const slotMap = piecesBySet.get(String(rawSet.id)) || new Map();
    const family = SLOT_ORDER.filter(s => slotMap.has(s)).join(',');
    const isPlanar = family === 'NECK,OBJECT';
    if (!isPlanar && family !== 'HEAD,HAND,BODY,FOOT') throw new Error('Família inválida ' + rawSet.id);
    const pieces = SLOT_ORDER
      .filter((slot) => slotMap.has(slot))
      .map((slot) => {
        const p = slotMap.get(slot);
        return {
          slot,
          slotLabel: SLOT_LABELS_PT[slot] || slot,
          name: withoutPlaceholders(cleanGameMarkup(p.name || SLOT_LABELS_PT[slot])),
          icon: p.icon || ''
        };
      });

    const descList = Array.isArray(rawSet.desc) ? rawSet.desc.filter(Boolean) : [];
    list.push({
      id: String(rawSet.id),
      numericId,
      name: rawSet.name,
      icon: rawSet.icon || '',
      type: isPlanar ? 'planar' : 'cavern',
      desc: descList,
      properties: rawSet.properties, pieces
    });
  }
  return list;
}

function stats80(promo, character) {
  const values = promo?.values?.at(-1);
  const stats = {};
  for (const key of character ? ['hp','atk','def','spd'] : ['hp','atk','def']) {
    const stat = values?.[key];
    if (!Number.isFinite(stat?.base) || !Number.isFinite(stat?.step)) throw new Error('Promoção inválida: ' + key);
    stats[key] = stat.base + stat.step * 79;
  }
  return stats;
}

const index = list => new Map(list.map(x => [x.id,x]));

export function resolveCatalog(raw, local) {
  for (const key of TABLES) {
    const rows = Object.entries(raw[key] ?? {});
    if (!rows.length || rows.some(([id,row]) => row.id !== id)) throw new Error('Tabela inválida: ' + key);
  }
  for (const key of LOCAL) {
    if (key.startsWith('pros_cons') && (!Object.keys(local[key]?.characters ?? {}).length ||
        local[key].part !== Number(key.at(-1)))) throw new Error('Catálogo local inválido: ' + key);
    if (!local[key] || (!key.startsWith('pros_cons') && local[key].release !== RELEASE))
      throw new Error('Pacote incompatível: ' + key);
  }
  const manifest = local.manifest;
  if (manifest.revision !== REVISION || manifest.language !== 'pt') throw new Error('Revisão incompatível');
  const paths = Object.values(raw.paths);
  const elements = Object.values(raw.elements);
  const characters = Object.values(raw.characters).map(c => {
    if (!c.tag || !raw.paths[c.path] || !raw.elements[c.element]) throw new Error('Personagem inválido ' + c.id);
    const maxSp = COUNTERS.has(c.id) ? 0 : c.max_sp;
    if (!Number.isFinite(maxSp)) throw new Error('Energia inválida ' + c.id);
    const name = withoutPlaceholders(cleanGameMarkup(c.name, c.id));
    return { ...c, maxSp, stats80: stats80(raw.character_promotions[c.id],true),
      displayName: c.name.includes('{NICKNAME}') ? name + ' (' + raw.paths[c.path].name + ')' : name };
  });
  const cones = Object.values(raw.light_cones).map(c => {
    const rank = raw.light_cone_ranks[c.id];
    if (!raw.paths[c.path] || rank?.params?.length !== 5 || !rank.params.every(Array.isArray))
      throw new Error('Cone ou curva inválida ' + c.id);
    return { ...c, numericId: Number(c.id), stats80: stats80(raw.light_cone_promotions[c.id],false),
      skillName: rank.skill, skillDesc: rank.desc, params: rank.params };
  });
  const sets = buildNormalizedSets(raw.relic_sets, raw.relics);
  const catalog = {
    manifest, raw, characters, cones, sets, paths, elements,
    charsMap: index(characters), conesMap: index(cones), relicsMap: index(sets),
    rules: { characters: local.character_rules.characters, cones: local.cone_rules.cones,
      sets: local.relic_rules.sets, signatures: local.signature_cones.byCharacter },
    groups: local.character_rules.groups, prosCons: { ...local.pros_cons_1.characters, ...local.pros_cons_2.characters }
  };
  assertIntegrity(catalog);
  catalog.signatures = Object.fromEntries(Object.entries(catalog.rules.signatures).map(([id,r]) => [id,r.cone.id]));
  return catalog;
}

export function verifyEngineIntegrity(catalog) {
  const errors = [];
  const check = (ok, message) => { if (!ok) errors.push(message); };
  if (catalog?.manifest?.revision !== REVISION || catalog.manifest.release !== RELEASE)
    return { valid:false, errors:['Pacote ausente ou incompatível'] };
  const { raw, rules, charsMap, conesMap, relicsMap } = catalog;
  function identity(id, r, map, kind) {
    const item = map.get(id);
    if (!item || r?.id !== id) { errors.push(kind + ' [' + id + '] ID inválido'); return; }
    const expected = { expectedName:item.name, tag:item.tag, expectedPath:item.path,
      expectedElement:item.element, expectedSlotType:item.type, expectedSkill:item.skillName,
      variant: map === charsMap ? (NOVAFLARE.has(id) ? 'novaflare' : 'standard') : undefined };
    for (const [key,val] of Object.entries(expected))
      check(r[key] === val, kind + ' [' + id + '] ' + key + ' divergente');
  }
  for (const [key,map,count] of [['characters',charsMap,94],['cones',conesMap,15],['sets',relicsMap,17]]) {
    const entries = Object.entries(rules[key] ?? {});
    check(entries.length === count, 'Inventário de regras divergente: ' + key);
    for (const [id,rule] of entries) {
      identity(id,rule,map,key);
      if (key === 'characters') {
        check(Boolean(rule.hasZeroMaxEnergy) === COUNTERS.has(id), 'Energia ' + id);
        check(rule.exMaterial === EX_MATERIAL[id], 'EX ' + id);
      }
      if (key === 'cones') {
        for (const field of ['selfEffects','targetEffects','teamEffects']) {
          for (const effect of rule[field] ?? [])
            check(effect.values?.length === 5 && effect.values.every(Number.isFinite), 'Curva incompleta ' + id);
        }
      }
    }
  }
  check(charsMap.size === 99 && conesMap.size === 172 && relicsMap.size === 64, 'Catálogo incompleto');
  for (const c of charsMap.values()) {
    if (!(Number(c.id) >= 8000 && Number(c.id) % 2)) check(rules.characters?.[c.id], 'Sem cadastro ' + c.id);
  }
  for (const rule of Object.values(ENGINE)) {
    const [map,key] = rule.expectedElement ? [charsMap,'characters'] : rule.expectedPath ? [conesMap,'cones'] : [relicsMap,'sets'];
    identity(rule.id,rule,map,'Motor');
    check(rules[key]?.[rule.id], 'Motor sem contrato ' + rule.id);
  }
  const pairs = Object.entries(rules.signatures ?? {});
  check(pairs.length === Object.keys(SIGNATURES).length, 'Inventário de assinaturas divergente');
  for (const [id,r] of pairs) {
    const coneId = r.cone?.id;
    identity(id,r,charsMap,'Assinatura');
    identity(coneId,r.cone,conesMap,'Assinatura');
    check(SIGNATURES[id] === coneId && charsMap.get(id)?.path === conesMap.get(coneId)?.path, 'Vínculo de assinatura ' + id);
  }
  const materials = Object.values(raw.items).filter(x => x.sub_type === 'AvatarExRankMaterial');
  check(materials.length === Object.keys(EX_MATERIAL).length, 'Inventário EX divergente');
  for (const [id,material] of Object.entries(EX_MATERIAL))
    check(materials.some(x => x.id === material && x.name.endsWith(charsMap.get(id)?.name)), 'Material EX ' + id);
  for (const [tag,links] of Object.entries(BINDINGS)) {
    const owner = charsMap.get(ENGINE[tag].id);
    for (const [kind,ids] of Object.entries(links)) for (const id of ids)
      check(owner?.[kind]?.includes(id) && raw['character_'+kind]?.[id]?.id === id, tag + ' vínculo ' + kind + ' ' + id);
  }
  const e2 = rules.characters?.[ENGINE.robinsummeretto.id]?.e2;
  check(e2?.source === BINDINGS.robinsummeretto.ranks[0] && e2?.resPen === 18 && e2?.vibesCapIncrease === 20, 'Exceção E2 de Robin');
  for (const [table,id,row,width] of [
    ['character_skills','130302',9,1], ['character_skills','151204',9,9], ['character_skills','1151203',5,5], ['character_skill_trees','1512101',0,5],
    ['character_skills','150703',9,8], ['character_skill_trees','1507103',0,3], ['character_skills','1131003',9,1],
    ['character_skill_trees','1415103',0,4]
  ]) {
    const values = raw[table][id]?.params?.[row];
    check(values?.length >= width && values.every(Number.isFinite), 'Parâmetro inválido ' + id);
  }
  check(conesMap.get(ENGINE.moon.id)?.params?.every(row => row.length === 3 && row.every(Number.isFinite)), 'Ramos do cone Segredo');
  return {valid:errors.length === 0, errors};
}

export function assertIntegrity(catalog) {
  const status = verifyEngineIntegrity(catalog);
  if (!status.valid) throw new Error(status.errors.join(' • '));
}

export async function readCatalog(remote = fetchCatalogJson, local = loadLocalJson) {
  const read = async (names, load, prefix) => Object.fromEntries(await Promise.all(names.map(async key =>
    [key,await load(prefix + key + '.json')])));
  const [data, rules] = await Promise.all([read(TABLES,remote,'index_new/pt/'),read(LOCAL,local,'./data/')]);
  return resolveCatalog(data,rules);
}

let current;
export function loadCatalog() {
  return current ??= readCatalog().catch(error => { current = undefined; throw error; });
}
export function refreshCatalog() { current = undefined; }
