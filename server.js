
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 7000;
const TORRENTIO = 'https://torrentio.strem.fun';
app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public')));

function valid(type, id) {
  return ['movie','series'].includes(type) && typeof id === 'string' &&
    id.length > 0 && id.length <= 300 && !/[\\/\\\\\\u0000-\\u001f]/.test(id);
}
function magnet(hash, sources = []) {
  if (!/^[a-f0-9]{40}$/i.test(hash || '') && !/^[a-z2-7]{32}$/i.test(hash || '')) return null;
  const p = new URLSearchParams({xt:`urn:btih:${hash}`});
  for (const s of sources) {
    if (typeof s !== 'string') continue;
    const t = s.startsWith('tracker:') ? s.slice(8) : s;
    if (/^(udp|https?):\\/\\//i.test(t)) p.append('tr', t);
  }
  return `magnet:?${p}`;
}
function extract(streams) {
  const out = [], seen = new Set();
  for (const s of streams || []) {
    let link = null, kind = '';
    if (typeof s.url === 'string' && (s.url.startsWith('magnet:?') || /\\.torrent(?:[?#]|$)/i.test(s.url))) {
      link = s.url; kind = link.startsWith('magnet:') ? 'Magnet link' : 'Torrent URL';
    } else if (s.infoHash) {
      link = magnet(s.infoHash, s.sources); kind = 'Magnet link';
    }
    if (link && !seen.has(link)) {
      seen.add(link);
      out.push({label:[s.name,s.description].filter(Boolean).join(' — ') || 'Torrent source',kind,link});
    }
  }
  return out;
}
async function torrentio(type,id) {
  if (!valid(type,id)) throw Object.assign(new Error('Unsupported media type or ID'),{status:400});
  const u = `${TORRENTIO}/stream/${type}/${encodeURIComponent(id)}.json`;
  const r = await fetch(u,{headers:{accept:'application/json'},signal:AbortSignal.timeout(15000)});
  if (!r.ok) throw new Error(`Torrentio returned HTTP ${r.status}`);
  const j = await r.json();
  return Array.isArray(j.streams) ? j.streams : [];
}
app.get('/manifest.json',(_,res)=>res.json({
  id:'org.example.stremio-link-copier',version:'0.1.0',name:'Stremio Link Copier',
  description:'Companion page for copying links returned by Torrentio.',
  resources:['stream'],types:['movie','series'],idPrefixes:['tt','kitsu'],catalogs:[],
  behaviorHints:{configurable:false,configurationRequired:false}
}));
app.get('/stream/:type/:id.json',async(req,res)=>{
  try {
    const streams=await torrentio(req.params.type,req.params.id);
    const base=`${req.protocol}://${req.get('host')}`;
    const page=`${base}/?type=${encodeURIComponent(req.params.type)}&id=${encodeURIComponent(req.params.id)}`;
    res.json({streams:[{name:'LINK COPIER',description:'Open companion page to copy Torrentio links',externalUrl:page},...streams]});
  } catch(e) { res.status(e.status||502).json({streams:[],error:e.message}); }
});
app.get('/api/links',async(req,res)=>{
  try { res.set('Cache-Control','no-store'); res.json({links:extract(await torrentio(String(req.query.type||''),String(req.query.id||'')))}); }
  catch(e) { res.status(e.status||502).json({error:e.message,links:[]}); }
});
app.get('/health',(_,res)=>res.json({ok:true}));
app.listen(PORT,()=>console.log(`Listening on ${PORT}`));
