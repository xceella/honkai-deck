// O gerador fixa o hash do manifesto. Cada instalação usa um cache por conteúdo.
const RELEASE = 31;
const REVISION = '03907e798b46f9eb109a1f882055cdf49ce3d374';
const MANIFEST_HASH = '43ee1a32a203a5a927749b29fa033cf6a981ec0a1855b4b808e34bbdc17e11be';
const CACHE_NAME = 'honkai-deck-v'+RELEASE+'-'+MANIFEST_HASH;
const assetURL = file => './'+file+(/^(js|css|data)\//.test(file)?'?v='+RELEASE:'');

async function verified(file,expected) {
  const response = await fetch(assetURL(file),{cache:'no-store'});
  if (!response.ok || response.redirected) throw new Error('Falha em '+file);
  const bytes = await response.clone().arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256',bytes);
  const actual = Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
  if (actual!==expected) throw new Error('Hash inválido '+file);
  return response;
}

async function prepare() {
  const path = 'data/manifest.json';
  const response = await verified(path,MANIFEST_HASH);
  const manifest = await response.clone().json();
  if(manifest.revision!==REVISION || manifest.release!==RELEASE || manifest.contract!==5)
    throw new Error('Revisão incompatível');
  const cache = await caches.open(CACHE_NAME);
  // A instalação só conclui depois de todas as respostas validadas e gravadas.
  await Promise.all(Object.entries(manifest.files).map(async ([file,digest])=>{
    const asset = await verified(file,digest);
    if(file==='data/catalog.json') {
      const data=await asset.clone().json();
      if(data.revision!==REVISION || data.contract!==manifest.contract || data.release!==RELEASE)
        throw new Error('Projeção incompatível');
    }
    await cache.put(assetURL(file),asset);
  }));
  await cache.put(assetURL(path),response);
}
self.addEventListener('install', event=>event.waitUntil(prepare()));

// Sem skipWaiting. Nunca apagar o cache de um worker anterior durante a instalação.
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const cache = await caches.open(CACHE_NAME);
  const manifest = await (await cache.match(assetURL('data/manifest.json'))).json();
  for (const file of Object.keys(manifest.files))
    if (!await cache.match(assetURL(file))) throw new Error('Pacote incompleto');
  // Guarda o último pacote íntegro para diagnóstico e reversão.
  const previous = (await caches.keys()).filter(k=>/^honkai-deck-v\d+(?:-[a-f0-9]{64})?$/.test(k) && k!==CACHE_NAME);
  for (const name of previous.slice(0,-1)) await caches.delete(name);
})()));

self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET' || !req.url.startsWith(self.registration.scope)) return;
  const relative = req.url.slice(self.registration.scope.length);
  if(req.mode!=='navigate' && !/^(?:js|css|assets|data)\//.test(relative) && !relative.startsWith('manifest.webmanifest')) return;
  const key = req.mode==='navigate' ? './index.html' : req;
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>
    (await cache.match(key)) ?? new Response('Arquivo fora da revisão ativa',{status:503})));
});
