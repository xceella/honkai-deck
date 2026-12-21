import { validateMechanics } from './mechanics-schema.js?v=32';
import { resolveKit, checkRankLinks } from './kit-resolver.js?v=32';
export { resolveKit };
import { CONTRACT, loadLocalJson, RELEASE, REVISION } from './data-loader.js?v=32';
import { ENGINE, EQUIPMENT, COUNTERS, NOVAFLARE, SIGNATURES, EX_MATERIAL, BINDINGS } from './engine-contract.js?v=32';
import { cleanGameMarkup, withoutPlaceholders } from './text-format.js?v=32';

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
      properties: rawSet.properties, numbers:rawSet.numbers, pieces
    });
  }
  return list;
}

function stats80(promo, character) {
  const stats = promo?.stats80;
  for (const key of character ? ['hp','atk','def','spd'] : ['hp','atk','def'])
    if (!Number.isFinite(stats?.[key])) throw new Error('Promoção inválida: ' + key);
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
      skillName: rank.skill, skillDesc: rank.desc, params: rank.params, properties:rank.properties };
  });
  const sets = buildNormalizedSets(raw.relic_sets, raw.relics);
  const catalog = {
    manifest, raw, characters, cones, sets, paths, elements,
    charsMap: index(characters), conesMap: index(cones), relicsMap: index(sets),
    rules: { characters: local.character_rules.characters, cones: local.cone_rules.cones,
      sets: local.relic_rules.sets, signatures: local.signature_cones.byCharacter },
    groups: local.character_rules.groups, prosCons: { ...local.pros_cons_1.characters, ...local.pros_cons_2.characters }
  };
  // Antes de montar a primeira tela, recuse até os kits fora da equipe atual.
  for (const char of characters) resolveKit(catalog,char.id,0);
  assertIntegrity(catalog);
  catalog.signatures = Object.fromEntries(Object.entries(catalog.rules.signatures).map(([id,r]) => [id,r.cone.id]));
  return catalog;
}

export function verifyEngineIntegrity(catalog) {
  const errors = [];
  const check = (ok, message) => { if (!ok) errors.push(message); };
  if (catalog?.manifest?.revision !== REVISION || catalog.manifest.release !== RELEASE || catalog.manifest.contract !== CONTRACT)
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
  for (const [key,map,count] of [['characters',charsMap,94],['cones',conesMap,28],['sets',relicsMap,20]]) {
    const entries = Object.entries(rules[key] ?? {});
    check(entries.length === count, 'Inventário de regras divergente: ' + key);
    for (const [id,rule] of entries) {
      identity(id,rule,map,key);
      try { validateMechanics(rule); } catch(err) { check(false,err.message); }
      if (key==='characters' && rule.mechanics?.energyModel)
        check(rule.mechanics.energyModel===(COUNTERS.has(id)?'zero_counter':'standard'),'Modelo de Energia '+id);
      if (key === 'characters') {
        check(Boolean(rule.hasZeroMaxEnergy) === COUNTERS.has(id), 'Energia ' + id);
        check(rule.exMaterial === EX_MATERIAL[id], 'EX ' + id);
      }
      if (key === 'characters') continue;
      const [mechanic,order,stackKey,phase] = EQUIPMENT[id] ?? [];
      check(!!mechanic && rule.mechanic===mechanic && (rule.stackKey??null)===stackKey &&
        rule.phase===phase,'Mecânica ou família divergente '+id);
      const fields = order?.split(' ') ?? [];
      const cols = Object.entries(rule.columns??{});
      check(cols.length===fields.filter(k=>k!=='_').length &&
        cols.every(([k,i])=>Number.isInteger(i) && i>=0 && fields[i]===k && k!=='_'),'Coluna inválida '+id);
      const item = map.get(id);
      const rows = key==='cones' ? item?.params : [item?.numbers];
      const n = key==='cones'?5:rule.expectedSlotType==='cavern'?2:1;
      check(rows?.length===(key==='cones'?5:1) &&
        rows.every(row=>row?.length===fields.length && row.every(Number.isFinite)), 'Curva incompleta '+id);
      check(item?.properties?.length===n && item.properties.every(list=>Array.isArray(list) &&
        list.every(prop=>prop.type && Number.isFinite(prop.value))), 'Propriedades inválidas '+id);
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
  for (const rank of Object.values(raw.character_ranks)) {
    try { checkRankLinks(rank); }
    catch (err) { errors.push(err.message); }
  }
  const materials = Object.values(raw.items).filter(x => x.sub_type === 'AvatarExRankMaterial');
  check(materials.length === Object.keys(EX_MATERIAL).length, 'Inventário EX divergente');
  for (const [id,material] of Object.entries(EX_MATERIAL))
    check(materials.some(x => x.id === material && x.icon==='icon/item/'+material+'.png' && x.name.endsWith(charsMap.get(id)?.name)), 'Material EX ' + id);
  for (const [tag,links] of Object.entries(BINDINGS)) {
    const owner = charsMap.get(ENGINE[tag].id);
    for (const [kind,ids] of Object.entries(links)) for (const id of ids)
      check(owner?.[kind]?.includes(id) && raw['character_'+kind]?.[id]?.id === id, tag + ' vínculo ' + kind + ' ' + id);
  }
  const e2 = rules.characters?.[ENGINE.robinsummeretto.id]?.e2;
  check(e2?.source === BINDINGS.robinsummeretto.ranks[0] && e2?.resPen === 18 && e2?.vibesCapIncrease === 20, 'Exceção E2 de Robin');
  for (const id of NOVAFLARE) {
    for(const variant of ['legacy','novaflare']) {
      try { resolveKit(catalog,id,6,variant); }
      catch (err) { errors.push(err.message); }
    }
  }
  check(conesMap.get(ENGINE.moon.id)?.params?.every(row => row.length === 3 && row.every(Number.isFinite)), 'Ramos do cone Segredo');
  return {valid:errors.length === 0, errors};
}

export function assertIntegrity(catalog) {
  const status = verifyEngineIntegrity(catalog);
  if (!status.valid) throw new Error(status.errors.join(' • '));
}

export async function readCatalog(load = loadLocalJson) {
  const manifest = await load('./data/manifest.json');
  if (manifest?.revision!==REVISION || manifest.release!==RELEASE || manifest.contract!==CONTRACT)
    throw new Error('Revisão incompatível');
  const read = async key => {
    const path = 'data/'+key+'.json';
    const hash = manifest.files?.[path];
    if (!/^[0-9a-f]{64}$/.test(hash)) throw new Error('Hash obrigatório ausente '+path);
    return load('./'+path,hash);
  };
  const [projection,entries] = await Promise.all([read('catalog'),
    Promise.all(LOCAL.filter(k=>k!=='manifest').map(async k=>[k,await read(k)]))]);
  if (projection?.revision!==REVISION || projection.release!==RELEASE || projection.contract!==CONTRACT)
    throw new Error('Projeção incompatível');
  return resolveCatalog(projection.tables,{...Object.fromEntries(entries),manifest});
}

let current;
export function loadCatalog() {
  return current ??= readCatalog().catch(error => { current = undefined; throw error; });
}
export function refreshCatalog() { current = undefined; }
