{
const DADOS='dados/portfolio.json',LIMITE=25*1024*1024;
const CATS=['Identidade visual','Camisas','Livros e cadernos','Redes sociais','Web design e sites','Sistemas','Organizações sem fins lucrativos','Vídeos'];
const TIPOS={png:'imagem',jpg:'imagem',jpeg:'imagem',webp:'imagem',gif:'imagem',svg:'imagem',pdf:'pdf',mp4:'video',webm:'video'};
const $=i=>document.getElementById(i);
const el=(t,p={},...f)=>{const e=Object.assign(document.createElement(t),p);e.append(...f);return e};
let repo='',chave='',ramo='main',commit='',dados={contato:{},trabalhos:[]},atual=null,midias=[],capaNova=null,capaAtual='',ocupado=false;

// ---------- avisos e telas ----------
let relogio;
function aviso(t,erro=false,fica=false){clearTimeout(relogio);const a=$('aviso');a.hidden=!t;a.textContent=t||'';a.className=erro?'erro':'';if(t&&!erro&&!fica)relogio=setTimeout(()=>a.hidden=true,9000)}
function tela(n){for(const x of['entrar','t-lista','t-form','t-contatos','t-visitas'])$(x).hidden=x!==n;const of=n==='t-cores'||n==='t-textos';$('oficina').hidden=!of;$('t-cores').hidden=n!=='t-cores';$('t-textos').hidden=n!=='t-textos';document.querySelector('main').classList.toggle('largo',of);$('sair').hidden=$('abas').hidden=n==='entrar';document.querySelectorAll('[data-aba]').forEach(b=>b.dataset.aba===(n==='t-form'?'t-lista':n)?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));scrollTo(0,0)}
async function fazendo(t,f){
  if(ocupado)return;ocupado=true;document.querySelectorAll('main button:not(#oficina *),#abas button').forEach(b=>b.disabled=true);aviso(t,false,true);
  try{await f()}catch(e){aviso(e.message||String(e),true)}finally{ocupado=false;document.querySelectorAll('main button:not(#oficina *),#abas button').forEach(b=>b.disabled=false)}
}

// ---------- GitHub ----------
async function api(c,o={}){
  let r;
  try{r=await fetch(`https://api.github.com/repos/${repo}${c}`,{method:o.method||'GET',cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+chave},body:o.body?JSON.stringify(o.body):undefined})}
  catch{throw new Error('Sem conexão com o GitHub. Confira a internet e tente de novo.')}
  if(r.ok)return r.json();
  const e=new Error({401:'O GitHub não aceitou a chave. Confira se copiou inteira ou crie outra.',403:'A chave não tem permissão para gravar. Ela precisa de “Contents: Read and write” neste repositório.',404:'Repositório não encontrado. Confira o nome e se a chave dá acesso a ele.',413:'Arquivo grande demais para o GitHub. Use um menor ou um link de vídeo.'}[r.status]||`O GitHub respondeu com erro ${r.status}. Tente de novo.`);
  e.status=r.status;throw e;
}
const lerB64=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const b64=f=>new Promise((s,n)=>{const r=new FileReader();r.onload=()=>s(r.result.split(',')[1]||'');r.onerror=()=>n(new Error(`Não consegui ler o arquivo ${f.name||''}.`));r.readAsDataURL(f)});
const rota=p=>p.split('/').map(encodeURIComponent).join('/');
async function carregar(){
  commit=(await api(`/git/ref/heads/${rota(ramo)}`)).object.sha;
  let d;
  try{const a=await api(`/contents/${DADOS}?ref=${commit}`);d=JSON.parse(a.content?lerB64(a.content):lerB64((await api('/git/blobs/'+a.sha)).content))}
  catch(e){if(e.status===404)throw new Error('Este repositório não tem os arquivos do site (falta dados/portfolio.json). Envie os arquivos do site primeiro.');if(e instanceof SyntaxError)throw new Error('O arquivo dados/portfolio.json está com erro de escrita. Restaure a versão anterior no GitHub.');throw e}
  return{...d,contato:d.contato||{},trabalhos:Array.isArray(d.trabalhos)?d.trabalhos:[]};
}
// Grava tudo em um único commit. "muda" recebe os dados mais recentes e devolve os caminhos a apagar.
async function gravar(msg,novos,muda,gera){
  const blobs=[];
  for(const[i,n]of novos.entries()){aviso(`Enviando arquivo ${i+1} de ${novos.length}…`,false,true);blobs.push({path:n.path,mode:'100644',type:'blob',sha:(await api('/git/blobs',{method:'POST',body:{content:await b64(n.file),encoding:'base64'}})).sha})}
  aviso('Salvando no GitHub…',false,true);
  for(let t=0;;t++){
    const d=await carregar(),apagar=[...new Set(muda(d)||[])],usados=JSON.stringify([d.trabalhos,d.imagens]);d.versao=Date.now();
    const base=await api('/git/commits/'+commit),arv=await api(`/git/trees/${base.tree.sha}?recursive=1`),tem=new Set(arv.tree.map(x=>x.path));
    const tree=[...blobs,...apagar.filter(p=>/^trabalhos\/[^/]+$/.test(p)&&tem.has(p)&&!usados.includes(JSON.stringify(p))).map(path=>({path,mode:'100644',type:'blob',sha:null})),{path:DADOS,mode:'100644',type:'blob',content:JSON.stringify(d,null,2)+'\n'},...(gera?gera(d).map(x=>({mode:'100644',type:'blob',...x})):[])];
    const a=await api('/git/trees',{method:'POST',body:{base_tree:base.tree.sha,tree}});
    const c=await api('/git/commits',{method:'POST',body:{message:msg,tree:a.sha,parents:[commit]}});
    try{await api('/git/refs/heads/'+rota(ramo),{method:'PATCH',body:{sha:c.sha,force:false}})}catch(e){if(e.status===422&&t<2)continue;throw e}
    commit=c.sha;dados=d;vigiar(d.versao);return;
  }
}

// Depois de salvar, espera o GitHub publicar e avisa quando a mudança já está no site.
let espera=0;
function vigiar(v){const eu=++espera,ini=Date.now();const ver=async()=>{if(eu!==espera)return;
  try{const r=await fetch('dados/portfolio.json?t='+Date.now(),{cache:'no-store'});if(r.ok&&(await r.json()).versao>=v){if(!ocupado)aviso('Pronto: a mudança já está no site. As páginas abertas se atualizam sozinhas.');return}}catch{}
  if(Date.now()-ini<3e5)setTimeout(ver,5000);else if(!ocupado)aviso('Está salvo no GitHub, mas a publicação está demorando. Confira a aba Actions do repositório.',true)};setTimeout(ver,8000)}

// ---------- entrar ----------
const guarda=(s,k,v)=>{try{v===null?s.removeItem(k):s.setItem(k,v)}catch{}};
const pega=k=>{try{return sessionStorage.getItem(k)||localStorage.getItem(k)||''}catch{return''}};
{const h=location.hostname,m=h.match(/^([\w-]+)\.github\.io$/),p=location.pathname.split('/')[1]||'';$('repo').value=pega('sam-repo')||(m?`${m[1]}/${p&&!p.includes('.')?p:h}`:'')}
async function entrar(){
  const r=await api('');if(r.archived)throw new Error('Este repositório está arquivado no GitHub e não aceita mudanças.');
  ramo=r.default_branch;dados=await carregar();dispatchEvent(new Event('entrou'));$('chave').value='';listar();tela('t-lista');aviso('');
  const h=decodeURIComponent(location.hash.slice(1)),m=h.match(/^(editar|excluir)-(.+)$/),t=m&&dados.trabalhos.find(x=>x.id===m[2]);
  history.replaceState(null,'',location.pathname);
  if(h==='novo')abrir(null);else if(h==='visitas'){tela('t-visitas');window.VISITAS.abrir()}else if(h==='cores')await abreOficina('t-cores');else if(h==='textos')await abreOficina('t-textos');else if(t)(m[1]==='editar'?abrir:excluir)(t);
}
$('entrar').onsubmit=e=>{e.preventDefault();fazendo('Entrando…',async()=>{
  repo=$('repo').value.trim().replace(/^https:\/\/github\.com\//,'').replace(/\.git$|\/$/g,'');chave=$('chave').value.trim();
  if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw new Error('Escreva o repositório no formato usuario/repositorio.');
  await entrar();const l=$('lembrar').checked;
  for(const[k,v]of[['sam-repo',repo],['sam-chave',chave]]){guarda(sessionStorage,k,v);guarda(localStorage,k,l?v:null)}
})};
$('sair').onclick=()=>{for(const s of[sessionStorage,localStorage])for(const k of['sam-chave','sam-vk'])guarda(s,k,null);chave='';location.reload()};

// ---------- lista ----------
const url=p=>/^https?:\/\//.test(p)?p:`https://raw.githubusercontent.com/${repo}/${commit}/${rota(p)}`;
const yt=u=>(u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)||[])[1];
const capaDe=t=>t.capa||(t.midias||[]).find(m=>m.tipo==='imagem')?.src||'';
function listar(){
  $('nada').hidden=dados.trabalhos.length>0;
  $('lista').replaceChildren(...dados.trabalhos.map((t,i)=>{
    const c=capaDe(t),bt=(x,f,k='')=>el('button',{type:'button',className:'bt vazado p '+k,textContent:x,onclick:f,ariaLabel:`${x}: ${t.titulo}`});
    const sobe=bt('Subir',()=>mover(t.id,-1)),desce=bt('Descer',()=>mover(t.id,1));sobe.hidden=!i;desce.hidden=i===dados.trabalhos.length-1;
    return el('li',{},c?el('img',{className:'mini',src:url(c),alt:'',loading:'lazy'}):el('span',{className:'mini',textContent:'Sem capa'}),
      el('div',{},el('b',{textContent:t.titulo}),el('small',{textContent:[t.categoria,t.ano,t.destaque?'na página inicial':''].filter(Boolean).join(', ')})),
      el('div',{className:'acoes'},sobe,desce,bt('Editar',()=>abrir(t)),bt('Excluir',()=>excluir(t),'perigo')));
  }));
}
const mover=(id,s)=>fazendo('Mudando a ordem…',async()=>{await gravar('Muda a ordem dos trabalhos',[],d=>{const i=d.trabalhos.findIndex(x=>x.id===id),j=i+s;if(i<0||j<0||j>=d.trabalhos.length)return;[d.trabalhos[i],d.trabalhos[j]]=[d.trabalhos[j],d.trabalhos[i]]});listar();aviso('Ordem salva. Publicando no site, aguarde cerca de 1 minuto…')});
let alvo=null;
function excluir(t){alvo=t;$('conf-t').textContent=`“${t.titulo}” e os arquivos dele saem do site.`;$('conf').showModal()}
$('conf-n').onclick=()=>$('conf').close();
$('conf-s').onclick=()=>{$('conf').close();const t=alvo;fazendo('Excluindo…',async()=>{
  await gravar(`Exclui trabalho: ${t.titulo}`,[],d=>{const x=d.trabalhos.find(y=>y.id===t.id);d.trabalhos=d.trabalhos.filter(y=>y.id!==t.id);return x?[x.capa,...(x.midias||[]).map(m=>m.src)].filter(Boolean):[]});
  listar();aviso('Trabalho excluído. Publicando no site, aguarde cerca de 1 minuto…')})};

// ---------- formulário ----------
$('novo').onclick=()=>abrir(null);
document.querySelectorAll('[data-volta]').forEach(b=>b.onclick=()=>{tela('t-lista');aviso('')});
function abrir(t){
  atual=t;midias=(t?.midias||[]).map(m=>({...m}));capaNova=null;capaAtual=t?.capa||'';$('t-form').reset();
  $('form-t').textContent=t?'Editar trabalho':'Inserir trabalho';
  $('cats').replaceChildren(...[...new Set([...CATS,...dados.trabalhos.map(x=>x.categoria)])].filter(Boolean).map(c=>el('option',{value:c})));
  for(const k of['titulo','categoria','ano','cliente','descricao'])$(k).value=t?.[k]||'';
  if(!t)$('ano').value=new Date().getFullYear();
  $('destaque').checked=!!t?.destaque;verCapa();verMidias();tela('t-form');aviso('');
}
function verCapa(){const s=capaNova?URL.createObjectURL(capaNova):capaAtual?url(capaAtual):'';$('capa-v').hidden=!s;if(s)$('capa-v').src=s;else $('capa-v').removeAttribute('src')}
function verMidias(){
  $('midias').replaceChildren(...midias.map((m,i)=>{
    if(m.file&&m.tipo==='imagem')m.ver??=URL.createObjectURL(m.file);
    const s=m.ver||(m.tipo==='imagem'?url(m.src):'');
    return el('li',{},s?el('img',{className:'mini',src:s,alt:''}):el('span',{className:'mini',style:'flex:none',textContent:{pdf:'PDF',video:'Vídeo',link:'Link'}[m.tipo]}),el('span',{textContent:m.nome||m.src}),el('button',{type:'button',className:'bt perigo p',textContent:'Remover',ariaLabel:'Remover '+(m.nome||m.src),onclick:()=>{midias.splice(i,1);verMidias()}}));
  }));
}
const ext=f=>(f.name.split('.').pop()||'').toLowerCase();
function juntar(fs){
  const ruins=[];
  for(const f of fs){const tipo=TIPOS[ext(f)];if(!tipo)ruins.push(`${f.name}: formato não aceito${ext(f)==='cdr'?' (exporte do CorelDRAW em PNG, SVG ou PDF)':''}`);else if(f.size>LIMITE)ruins.push(`${f.name}: passa de 25 MB${tipo==='video'?' (publique no YouTube e use o link)':''}`);else midias.push({tipo,file:f,nome:f.name.replace(/\.[^.]+$/,'')})}
  verMidias();ruins.length?aviso(ruins.join('. '),true):aviso('');
}
$('arquivos').onchange=e=>{juntar(e.target.files);e.target.value=''};
$('solta').ondragover=e=>{e.preventDefault();$('solta').classList.add('sobre')};$('solta').ondragleave=()=>$('solta').classList.remove('sobre');
$('solta').ondrop=e=>{e.preventDefault();$('solta').classList.remove('sobre');juntar(e.dataTransfer.files)};
function juntarLink(){
  let u;try{u=new URL($('link').value.trim());if(!/^https?:$/.test(u.protocol))throw 0}catch{aviso('Cole o endereço completo, começando com https://',true);return false}
  if(/(^|\.)canva\.link$/.test(u.hostname)||(/(^|\.)canva\.com$/.test(u.hostname)&&/\/edit/.test(u.pathname))){aviso('Esse link do Canva pode deixar qualquer pessoa editar sua arte. No Canva, use Compartilhar > Link público de visualização e cole aqui o endereço que termina em /view ou /watch.',true);return false}
  const h=u.href;midias.push({tipo:/\.pdf($|\?)/i.test(h)?'pdf':/\.(mp4|webm)($|\?)/i.test(h)?'video':/\.(png|jpe?g|webp|gif|svg)($|\?)/i.test(h)?'imagem':'link',src:h,nome:yt(h)?'Vídeo no YouTube':u.hostname.replace(/^www\./,'')});
  $('link').value='';verMidias();aviso('');return true;
}
$('b-link').onclick=juntarLink;$('link').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();juntarLink()}};
$('capa').onchange=e=>{const f=e.target.files[0];if(f&&(TIPOS[ext(f)]!=='imagem'||f.size>LIMITE)){aviso('A capa precisa ser PNG, JPEG ou WebP de até 25 MB.',true);e.target.value='';return}capaNova=f||null;verCapa()};

const paraBlob=(c,q=.88)=>new Promise(r=>c.toBlob(r,'image/webp',q));
async function reduzir(f,max=2000){
  if(!/^(png|jpe?g|webp)$/.test(ext(f)))return f;
  try{const b=await createImageBitmap(f),k=Math.min(1,max/Math.max(b.width,b.height));if(k===1&&f.size<1.2e6)return f;
    const c=el('canvas',{width:Math.round(b.width*k),height:Math.round(b.height*k)});c.getContext('2d').drawImage(b,0,0,c.width,c.height);
    const n=await paraBlob(c);return n&&n.type==='image/webp'&&n.size<f.size?new File([n],'x.webp',{type:n.type}):f}catch{return f}
}
async function capaPdf(f){
  try{const p=await import('./pdfjs/pdf.min.mjs');p.GlobalWorkerOptions.workerSrc=new URL('pdfjs/pdf.worker.min.mjs',location.href).href;
    const doc=await p.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise,g=await doc.getPage(1),v1=g.getViewport({scale:1}),v=g.getViewport({scale:1000/v1.width});
    const c=el('canvas',{width:Math.round(v.width),height:Math.round(v.height)});await g.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
    const n=await paraBlob(c);doc.destroy();return n?new File([n],n.type==='image/webp'?'c.webp':'c.png',{type:n.type}):null}catch(e){console.warn(e);return null}
}
const lesma=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'trabalho';
$('t-form').onsubmit=e=>{e.preventDefault();if($('link').value.trim()&&!juntarLink())return;
  if(!midias.length){aviso('Adicione pelo menos um arquivo ou link.',true);return}
  fazendo('Preparando os arquivos…',async()=>{
    const v=Object.fromEntries(['titulo','categoria','ano','cliente','descricao'].map(k=>[k,$(k).value.trim()]));
    const marca=Date.now().toString(36),nome=lesma(v.titulo),novos=[],red=$('reduz').checked;let n=0;
    const por=f=>{const path=`trabalhos/${nome}-${marca}-${++n}.${ext(f)}`;novos.push({path,file:f});return path};
    const ms=[];
    for(const m of midias)ms.push(m.file?{tipo:m.tipo,src:por(m.tipo==='imagem'&&red?await reduzir(m.file):m.file),nome:m.nome}:{tipo:m.tipo,src:m.src,nome:m.nome||''});
    let capa=capaAtual;
    if(capaNova)capa=por(await reduzir(capaNova,1400));
    else if(!capa&&!ms.some(m=>m.tipo==='imagem')){const p=midias.find(m=>m.file&&m.tipo==='pdf'),c=p&&await capaPdf(p.file);if(c)capa=por(c)}
    const id=atual?.id||`${nome}-${marca}`,novo={id,...v,destaque:$('destaque').checked,capa,midias:ms};
    await gravar(`${atual?'Edita':'Adiciona'} trabalho: ${v.titulo}`,novos,d=>{const i=d.trabalhos.findIndex(x=>x.id===id),a=d.trabalhos[i];if(i<0)d.trabalhos.unshift(novo);else d.trabalhos[i]=novo;return a?[a.capa,...(a.midias||[]).map(m=>m.src)].filter(Boolean):[]});
    listar();tela('t-lista');aviso('Salvo. Publicando no site, aguarde cerca de 1 minuto…');
  });
};

// ---------- contatos ----------
const CC=['whatsapp','email','instagram','facebook','github'];
const abreContatos=()=>{for(const k of CC)$('c-'+k).value=dados.contato[k]||'';tela('t-contatos');aviso('')};
$('t-contatos').onsubmit=e=>{e.preventDefault();const c=Object.fromEntries(CC.map(k=>[k,$('c-'+k).value.trim()]));c.whatsapp=c.whatsapp.replace(/\D/g,'');
  if(c.whatsapp.length<12){aviso('Escreva o WhatsApp completo, com 55 e o DDD. Exemplo: 55 97 90000-0000.',true);return}
  fazendo('Salvando…',async()=>{await gravar('Atualiza contatos',[],d=>{d.contato={...d.contato,...c}});tela('t-lista');aviso('Contatos salvos. Publicando no site, aguarde cerca de 1 minuto…')})};

document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>({'t-lista':()=>{tela('t-lista');aviso('')},'t-cores':()=>abreOficina('t-cores'),'t-textos':()=>abreOficina('t-textos'),'t-contatos':abreContatos,'t-visitas':()=>{tela('t-visitas');aviso('');window.VISITAS.abrir()}})[b.dataset.aba]());

const abreOficina=async t=>{tela(t);aviso('');await window.OFICINA.abrir(dados,t)};
window.PAINEL={reduzir,ext,TIPOS,LIMITE,aviso,fazendo,gravar,dados:()=>dados};
addEventListener('DOMContentLoaded',()=>{
if(pega('sam-chave')&&pega('sam-repo')){repo=pega('sam-repo');chave=pega('sam-chave');fazendo('Entrando…',entrar)}
});
}
