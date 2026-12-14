
const $=id=>document.getElementById(id), q=new URLSearchParams(location.search);
if(q.get('type')) $('type').value=q.get('type');
if(q.get('id')) $('media').value=q.get('id');
let links=[];
async function copy(t){try{await navigator.clipboard.writeText(t);return true}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();return ok}}
function render(items){
  links=items;$('list').replaceChildren();$('all').disabled=!items.length;
  $('status').textContent=items.length?`${items.length} unique links found.`:'No copyable magnet or .torrent links returned.';
  items.forEach((x,i)=>{
    const card=document.createElement('article');card.className='item';
    const top=document.createElement('div');top.className='itemtop';
    const name=document.createElement('strong');name.textContent=x.label||`Source ${i+1}`;
    const tag=document.createElement('span');tag.className='tag';tag.textContent=x.kind;top.append(name,tag);
    const url=document.createElement('div');url.className='link';url.textContent=x.link;
    const b=document.createElement('button');b.textContent='Copy link';b.onclick=async()=>b.textContent=await copy(x.link)?'Copied!':'Copy failed';
    card.append(top,url,b);$('list').append(card);
  });
}
async function load(){
  const type=$('type').value,id=$('media').value.trim();if(!id){$('status').textContent='Enter a media ID.';return}
  $('load').disabled=true;$('load').textContent='Searching…';$('status').textContent='Contacting Torrentio…';
  try{const r=await fetch(`/api/links?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`),j=await r.json();if(!r.ok)throw Error(j.error||r.status);render(j.links||[])}
  catch(e){$('status').textContent=`Could not retrieve links: ${e.message}`}
  finally{$('load').disabled=false;$('load').textContent='Find links'}
}
$('load').onclick=load;$('media').onkeydown=e=>{if(e.key==='Enter')load()};
$('all').onclick=async()=>{$('all').textContent=await copy(links.map(x=>x.link).join('\n'))?'Copied all!':'Copy failed'};
if(q.get('id'))load();
