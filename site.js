{
const $=i=>document.getElementById(i);
const el=(t,p={},...f)=>{const e=document.createElement(t);for(const k in p)k in e?e[k]=p[k]:e.setAttribute(k,p[k]);e.append(...f.filter(x=>x!=null));return e};
const seguro=u=>{try{const x=new URL(u,location.href);return /^https?:|^file:/.test(x.protocol)?x.href:''}catch{return''}};
let dono=false;try{dono=!!(sessionStorage.getItem('sam-chave')||localStorage.getItem('sam-chave'))}catch{}
// Barra de atalhos: só é criada no navegador em que o autor entrou no painel.
if(dono&&!/[?&]editor\b/.test(location.search)){$('gere').hidden=false;$('gere').append(el('div',{className:'dentro'},el('b',{textContent:'Só você vê esta barra'}),...[['Inserir trabalho','#novo'],['Editar ou excluir',''],['Cores','#cores'],['Editor visual','#textos'],['Visitas','#visitas']].map(([t,h])=>el('a',{href:'painel.html'+h,textContent:t}))))}
let dados={contato:{whatsapp:'5597981014086',github:'https://github.com/samidigi-hub'},trabalhos:[]},filtro='';

// ---------- textos, cores e posições ----------
// Tudo vem de dados/portfolio.json. O site busca a versão nova ao abrir e, enquanto está aberto, a cada 20 segundos.
const EDITOR=/[?&]editor\b/.test(location.search),S=window.SERVICOS;
const RS=[['t','título'],['r','resumo na página inicial'],['d','descrição'],['i','itens, um por linha']];
$('resumo').innerHTML=S.map((s,i)=>`<li data-s="${i}"><a href="#servicos"><h3 data-t="r-${i}-t" data-x="s-${i}-t"></h3><span data-t="s-${i}-r" data-l="${s.t}: ${RS[1][1]}"></span></a></li>`).join('');
$('servicos-lista').innerHTML=S.map((s,i)=>`<article class="f-${s.f}" data-s="${i}"><div><h2 data-t="s-${i}-t" data-l="${s.t}: ${RS[0][1]}"></h2><p data-t="s-${i}-d" data-l="${s.t}: ${RS[2][1]}"></p><ul data-t="s-${i}-i" data-l="${s.t}: ${RS[3][1]}"></ul><a class="bt" data-t="s-${i}-botao" data-l="${s.t}: botão" href="#contato" data-serv="">Pedir orçamento</a></div><div class="moldura" data-i="s-${i}-foto" data-l="${s.t}: imagem"><svg viewBox="0 0 240 236" aria-hidden="true" style="--a:${s.c[0]};--b:${s.c[1]};--c:${s.c[2]}"><use href="#${s.s}" width="240" height="236"/></svg></div></article>`).join('');
const ALVOS=[...document.querySelectorAll('[data-t]')],chave=e=>e.dataset.x||e.dataset.t,ORIG={};
for(const e of ALVOS){const m=chave(e).match(/^s-(\d)-(\w)$/);ORIG[chave(e)]??=m?[].concat(S[m[1]][m[2]]).join('\n'):e.textContent.trim().replace(/\s+/g,' ')}
const FOTOS=[...document.querySelectorAll('[data-i]')],MOVEIS=[...document.querySelectorAll('[data-t],[data-i]')],BOTOES=ALVOS.filter(e=>e.matches('.bt')),nome=e=>e.dataset.t||e.dataset.i;
let estado={textos:{},posicoes:{},estilos:{},margens:{},imagens:{},cores:null};
function textos(){
  const tx=estado.textos,v=k=>{const x=tx[k]||ORIG[k];return x==='-'?'':x};
  for(const e of ALVOS){const x=v(chave(e));if(e.tagName==='UL')e.replaceChildren(...x.split('\n').filter(Boolean).map(t=>el('li',{textContent:t})));else if(e.textContent!==x)e.textContent=x;e.classList.toggle('fora',!x)}
  for(const l of document.querySelectorAll('.lst li'))l.classList.toggle('fora',!l.querySelector('h3').textContent);
  for(const l of document.querySelectorAll('[data-s]')){const t=v(`s-${l.dataset.s}-t`);l.classList.toggle('fora',!t);const b=l.querySelector('[data-serv]');if(b)b.dataset.serv=t}
  const f=$('f-servico'),a=f.value,op=[...S.map((s,i)=>v(`s-${i}-t`)).filter(Boolean),'Comunicação para organização sem fins lucrativos','Outro'];
  if([...f.options].map(o=>o.value).join('|')!==op.join('|')){f.replaceChildren(...op.map(t=>el('option',{textContent:t})));if(op.includes(a))f.value=a}
  const n=k=>parseFloat((v(k).match(/\d+/)||[])[0]),p=n('anos2')/n('anos1');if(p>0)document.querySelector('.b5').style.setProperty('--p',Math.min(100,Math.max(38,p*100))+'%');
}
const modo=()=>innerWidth>860?'d':'m';
// Botões: cor, cantos e destino.
const LINK=new Map(BOTOES.map(b=>[b,b.getAttribute('href')]));
function botoes(){for(const b of BOTOES){const e=estado.estilos[nome(b)]||{};for(const k of['cor','canto'])e[k]?b.dataset[k]=e[k]:delete b.dataset[k];
  if(!LINK.get(b)||b.id==='enviar')continue;let h=e.link||LINK.get(b);if(h==='whatsapp')h='https://wa.me/'+String(dados.contato.whatsapp||'').replace(/\D/g,'');else if(h[0]!=='#')h=seguro(h)||LINK.get(b);
  b.setAttribute('href',h);if(h[0]==='#')b.removeAttribute('target');else{b.target='_blank';b.rel='noopener'}}}
// Imagens: a original fica no HTML; a foto escolhida no painel entra no lugar dela.
const mapa={};
function fotos(){for(const e of FOTOS){const c=estado.imagens[nome(e)]||{},o=e.firstElementChild;let n=e.querySelector('.nova');
  const u=c.src&&(mapa[c.src]||(/^(trabalhos\/|https:)/.test(c.src)?c.src:''));
  if(u){if(!n){n=el('img',{className:'nova'});n.onload=posicoes;e.append(n)}if(n.getAttribute('src')!==u)n.src=u;n.alt=c.alt||''}else n?.remove();
  o.classList.toggle('fora',!!u);for(const i of e.querySelectorAll('img'))i.dataset.rec=c.recorte||'';
  e.classList.toggle('fora',!!c.oculta);const f=e.previousElementSibling;if(f?.matches('.foto>svg'))f.classList.toggle('fora',c.formas===false)}}
// Margens internas de cada bloco, em pixels: cima, baixo, esquerda e direita.
const BL=[['topo','Topo com o menu','.topo','.dentro'],['hero','Abertura','.hero','.dentro'],['exp','Experiência em anos','.exp'],['dest','Trabalhos em destaque','.dest'],['faz','Lista de serviços','.faz'],['chama1','Chamada final','#p-inicio .chama','.dentro'],['abre','Abertura','.abre'],
  ...S.map((s,i)=>['s'+i,s.t,`.serv article[data-s="${i}"]`]),['ong','Organizações','.ong'],['eu','Apresentação','.eu','.tx'],['obras','Projetos','.obras-t'],['pexp','Experiência profissional','.pexp'],['phab','Habilidades: abertura','.phab .cb'],['pfor','Formação','.pfor'],['chama2','Mensagem final','#p-portfolio .chama','.dentro'],['esq','Contatos','.cont .esq'],['form','Formulário','.cont form'],['rodape','Rodapé','footer','.dentro']]
  .map(([k,l,q,v])=>{const e=document.querySelector(q),d=e.matches('.dentro')?e:e.querySelector(':scope>.dentro');return{k,l,el:e,v:v?e.querySelector(v):e,h:d||e,solto:!d}});
function margens(){const m=modo(),k=m==='d'?Math.min(1,innerWidth/1280):1;for(const b of BL){const g=estado.margens[b.k]?.[m];
  b.v.style.paddingTop=b.v.style.paddingBottom=b.h.style.width=b.h.style.marginLeft=b.h.style.marginRight='';if(b.solto)b.h.style.paddingLeft=b.h.style.paddingRight='';if(!g)continue;
  if(g.c!=null)b.v.style.paddingTop=g.c+'px';if(g.b!=null)b.v.style.paddingBottom=g.b+'px';
  if(g.e!=null||g.d!=null){const e=(g.e??20)*k,d=(g.d??20)*k;if(b.solto){if(g.e!=null)b.h.style.paddingLeft=e+'px';if(g.d!=null)b.h.style.paddingRight=d+'px'}else{b.h.style.width='auto';b.h.style.marginLeft=`max(${e}px,calc((100% - 1240px)/2))`;b.h.style.marginRight=`max(${d}px,calc((100% - 1240px)/2))`}}}}
const mede=b=>{const v=getComputedStyle(b.v),h=getComputedStyle(b.h),o=b.el.getBoundingClientRect(),r=b.h===b.el&&!b.solto?new DOMRect(0,o.top,document.documentElement.clientWidth,o.height):o,q=b.h.getBoundingClientRect(),t=b.v.getBoundingClientRect();return{r,c:parseFloat(v.paddingTop),b:parseFloat(v.paddingBottom),e:q.left-r.left+parseFloat(h.paddingLeft),d:r.right-q.right+parseFloat(h.paddingRight),t0:t.top,t1:t.bottom}};
// Posições: [x, y, ângulo, tamanho] a partir do lugar original, uma para computador (d) e outra para celular (m).
const BLOCO='.topo,.barra,.phab .lst li,.serv article,.hero,.exp,.dest,.faz,.chama,.abre,.ong,.eu,.obras-t,.pexp,.phab,.pfor,.cont .esq,.cont form,footer';
const GEO=new WeakMap();
const caixa=e=>{if(e.matches('.bt'))return e.getBoundingClientRect();if(e.dataset.i)return([...e.children].find(c=>!c.classList.contains('fora'))||e).getBoundingClientRect();const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()};
const limites=e=>{const b=(e.closest(BLOCO)||document.body).getBoundingClientRect(),c=caixa(e),l=Math.max(b.left,0),d=Math.min(b.right,document.documentElement.clientWidth);
  if(e.dataset.i){const x=(c.left+c.right)/2,y=(c.top+c.bottom)/2;return{c,x0:Math.min(0,l-x),x1:Math.max(0,d-x),y0:Math.min(0,b.top-y),y1:Math.max(0,b.bottom-y)}}
  // Item girado ou aumentado é puxado para dentro do bloco, se couber.
  const g=GEO.get(e),f=(a,z)=>g?.f&&a<=z?[a,z]:[Math.min(0,a),Math.max(0,z)],[x0,x1]=f(l+6-c.left,d-6-c.right),[y0,y1]=f(b.top+4-c.top,b.bottom-4-c.bottom);return{c,x0,x1,y0,y1}};
const lim=(v,a,b)=>Math.min(b,Math.max(a,v));
function posicoes(){
  const m=modo(),k=m==='d'?Math.min(1,innerWidth/1280):Math.min(1.4,innerWidth/390),mexe=[];
  for(const e of MOVEIS){const p=estado.posicoes[nome(e)]?.[m];GEO.delete(e);if(e.style.transform){e.style.transform=e.style.transformOrigin='';e.style.position=e.style.zIndex=e.style.display=''}
    if(!p||!e.getClientRects().length)continue;if(getComputedStyle(e).display==='inline')e.style.display='inline-block';mexe.push({e,p,a:p[2]||0,s:p[3]||1})}
  for(const q of mexe){q.c=caixa(q.e);q.r=q.e.getBoundingClientRect()}
  for(const{e,a,s,c,r}of mexe){GEO.set(e,{w:c.width*s,h:c.height*s,a,f:!!a||s!==1});e.style.transformOrigin=`${(c.left+c.right)/2-r.left}px ${(c.top+c.bottom)/2-r.top}px`;e.style.transform=`rotate(${a}deg) scale(${s})`;e.style.position='relative';e.style.zIndex=2}
  for(const q of mexe)q.l=limites(q.e);
  for(const{e,p,a,s,l}of mexe){const x=lim(p[0]*k,l.x0,l.x1),y=lim(p[1],l.y0,l.y1);Object.assign(GEO.get(e),{x:x/k,y});e.style.transform=`translate(${x}px,${y}px) rotate(${a}deg) scale(${s})`}
}
function ajeita(){margens();posicoes()}
function cores(){if(estado.cores)for(const[k,v]of Object.entries(COMUM.regras(estado.cores)))document.documentElement.style.setProperty(k,v)}
const VIS=['posicoes','estilos','margens','imagens'];
function aplicar(n){estado={...estado,...n,textos:COMUM.textos(n.textos??estado.textos)};cores();textos();botoes();fotos();ajeita()}
aplicar({textos:window.TEXTOS||{},...Object.fromEntries(VIS.map(k=>[k,window.VISUAL?.[k]||{}]))});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(ajeita,80)});document.fonts?.ready.then(ajeita);

// ---------- páginas ----------
const PAG=['inicio','servicos','portfolio','contato'];
const TIT={servicos:'Serviços',portfolio:'Portfólio',contato:'Contato'};
function pagina(){
  const h=location.hash.slice(1),p=PAG.includes(h)?h:'inicio';
  for(const x of PAG)$('p-'+x).hidden=x!==p;
  document.querySelectorAll('.topo nav a').forEach(a=>a.getAttribute('href')==='#'+p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.title=(TIT[p]?TIT[p]+' – ':'')+'SAMIDIGII – Portfólio de Renato Samias';
  scrollTo({top:0,behavior:'instant'});ajeita();
}
addEventListener('hashchange',()=>{pagina();if(!EDITOR)buscar().catch(()=>{})});pagina();
document.addEventListener('click',e=>{const v=e.target.closest('[data-vai]');if(v)$(v.dataset.vai).scrollIntoView();const b=e.target.closest('[data-serv]');if(b){$('f-servico').value=b.dataset.serv;mensagem()}});

// ---------- contato ----------
function mensagem(){
  const n=$('f-nome').value.trim(),t=$('f-texto').value.trim();
  const m=`Olá, Renato!${n?` Meu nome é ${n}.`:''} Quero um orçamento de: ${$('f-servico').value}.${t?`\n\n${t}`:''}`;
  $('enviar').href=`https://wa.me/${String(dados.contato.whatsapp||'').replace(/\D/g,'')}?text=${encodeURIComponent(m)}`;
}
$('pedido').addEventListener('input',mensagem);$('pedido').addEventListener('submit',e=>{e.preventDefault();$('enviar').click()});
const fone=n=>{const d=String(n).replace(/\D/g,''),m=d.match(/^55(\d\d)(\d{4,5})(\d{4})$/);return m?`(${m[1]}) ${m[2]}-${m[3]}`:'+'+d};
function contatos(){
  const c=dados.contato||{},l=[];
  if(c.whatsapp)l.push(['WhatsApp',fone(c.whatsapp),'https://wa.me/'+String(c.whatsapp).replace(/\D/g,'')]);
  if(c.email)l.push(['E-mail',c.email,'mailto:'+c.email]);
  for(const[k,r]of[['instagram','Instagram'],['facebook','Facebook'],['github','GitHub']])if(c[k]&&seguro(c[k]))l.push([r,'@'+new URL(c[k]).pathname.replace(/^\/|\/$/g,''),seguro(c[k])]);
  $('contatos').replaceChildren(...l.map(([r,t,u])=>el('div',{},el('dt',{textContent:r}),el('dd',{},el('a',{href:u,target:'_blank',rel:'noopener',textContent:t})))));
  $('redes').replaceChildren(...l.map(([r,,u])=>el('a',{href:u,target:'_blank',rel:'noopener',textContent:r})));
  mensagem();
}

// ---------- trabalhos ----------
const yt=u=>(u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)||[])[1];
const vm=u=>(u.match(/vimeo\.com\/(?:video\/)?(\d+)/)||[])[1];
const cv=u=>(u.match(/^https:\/\/www\.canva\.com\/design\/[\w-]+\/[\w-]+\/(?:view|watch)/)||[])[0];
function capa(t){
  if(t.capa)return t.capa;
  const m=t.midias||[],i=m.find(x=>x.tipo==='imagem');if(i)return i.src;
  const y=m.map(x=>yt(x.src||'')).find(Boolean);return y?`https://i.ytimg.com/vi/${y}/hqdefault.jpg`:'';
}
const semCapa=()=>{const s=el('span',{className:'sem'});s.innerHTML='<svg aria-hidden="true"><use href="#marca"/></svg>';return s};
function rotulo(t){const m=t.midias||[];if(m.some(x=>x.tipo==='video'||yt(x.src||'')||vm(x.src||'')))return'Vídeo';if(m.some(x=>x.tipo==='pdf'))return'PDF';if(m.some(x=>x.tipo==='link'))return'Link';return m.length>1?m.length+' imagens':''}
function cartao(t){
  const c=seguro(capa(t)||'about:'),q=el('span',{className:'q'}),r=rotulo(t);
  if(c){const im=el('img',{src:c,alt:'',loading:'lazy'});im.onerror=()=>im.replaceWith(semCapa());q.append(im)}else q.append(semCapa());
  if(r)q.append(el('span',{className:'tipo',textContent:r}));
  return el('button',{type:'button',className:'obra',onclick:()=>abrir(t)},q,el('strong',{textContent:t.titulo}),el('small',{textContent:[t.categoria,t.ano].filter(Boolean).join(', ')}));
}
function midia(m,t){
  const u=seguro(m.src),f=el('figure',{className:'midia'});if(!u)return null;
  const y=yt(u),v=vm(u),c=cv(u);
  if(m.tipo==='imagem')f.append(el('img',{src:u,alt:m.nome||t.titulo}));
  else if(y||v||c)f.append(el('iframe',{src:y?`https://www.youtube-nocookie.com/embed/${y}`:c?c+'?embed':`https://player.vimeo.com/video/${v}`,title:'Apresentação: '+t.titulo,allow:'fullscreen; picture-in-picture; encrypted-media',referrerPolicy:'strict-origin-when-cross-origin',allowFullscreen:true}),el('div',{className:'arq'},el('span',{textContent:'Se não abrir aqui:'}),el('a',{className:'bt vazado',href:u,target:'_blank',rel:'noopener',textContent:'Abrir em outra página'})));
  else if(m.tipo==='video')f.append(el('video',{src:u,controls:true,preload:'metadata',playsInline:true}));
  else f.append(el('div',{className:'arq'},el('b',{textContent:m.nome||(m.tipo==='pdf'?'Arquivo PDF':'Página do trabalho')}),el('a',{className:'bt',href:u,target:'_blank',rel:'noopener',textContent:m.tipo==='pdf'?'Abrir PDF':'Abrir link'})));
  return f;
}
const J=$('janela');
function abrir(t){
  const ms=t.midias||[],info=[t.cliente,t.categoria,t.ano].filter(Boolean).join(', ');
  const cp=t.capa&&!ms.some(m=>m.tipo==='imagem'||m.tipo==='video'||yt(m.src||'')||vm(m.src||''))?midia({tipo:'imagem',src:t.capa},t):null;
  $('ver').replaceChildren(el('div',{className:'cab'},el('div',{},el('h2',{id:'j-titulo',textContent:t.titulo}),el('p',{textContent:info,style:'margin-top:8px'})),el('button',{type:'button',className:'bt',textContent:'Fechar',onclick:()=>J.close()})));
  if(dono)$('ver').append(el('div',{className:'acoes'},el('a',{className:'bt amarelo',href:'painel.html#editar-'+t.id,textContent:'Editar imagens e textos'}),el('a',{className:'bt vazado',href:'painel.html#excluir-'+t.id,textContent:'Excluir trabalho'})));
  if(t.descricao)$('ver').append(el('p',{textContent:t.descricao,style:'white-space:pre-line'}));
  $('ver').append(...ms.filter(m=>m.tipo==='pdf'||m.tipo==='link'?!yt(m.src)&&!vm(m.src):false).map(m=>midia(m,t)).filter(Boolean),...(cp?[cp]:[]),...ms.filter(m=>!(m.tipo==='pdf'||m.tipo==='link')||yt(m.src)||vm(m.src)).map(m=>midia(m,t)).filter(Boolean));
  J.showModal();J.scrollTop=0;
}
J.addEventListener('close',()=>$('ver').replaceChildren());
J.addEventListener('click',e=>{if(e.target===J)J.close()});
function grade(alvo,l){alvo.style.setProperty('--n',Math.min(3,Math.max(2,l.length)));alvo.replaceChildren(...l.map(cartao))}
function obras(){
  const l=dados.trabalhos,cats=[...new Set(l.map(t=>t.categoria).filter(Boolean))];
  if(!cats.includes(filtro))filtro='';
  $('filtros').hidden=cats.length<2;
  $('filtros').replaceChildren(...['',...cats].map(c=>{const b=el('button',{type:'button',textContent:c||'Todos',onclick:()=>{filtro=c;obras();[...$('filtros').children].find(x=>x.textContent===(c||'Todos')).focus()}});b.setAttribute('aria-pressed',c===filtro);return b}));
  grade($('obras'),l.filter(t=>!filtro||t.categoria===filtro));
  $('vazio').hidden=l.length>0;$('vazio').textContent='Os trabalhos vão aparecer aqui assim que forem publicados.';
  const d=l.filter(t=>t.destaque).slice(0,6);$('destaques').hidden=!d.length;grade($('obras-destaque'),d);
}
contatos();
let ultimo='';
function receber(d){
  dados={contato:{...dados.contato,...d.contato},trabalhos:Array.isArray(d.trabalhos)?d.trabalhos:[]};
  aplicar({textos:d.textos||{},...Object.fromEntries(VIS.map(k=>[k,d[k]||{}])),cores:d.cores||(ultimo?COMUM.PAD:null)});contatos();obras();posicoes();
  dispatchEvent(new CustomEvent('dados',{detail:d}));
}
async function buscar(){
  // O endereço muda a cada busca para o navegador não devolver uma cópia antiga.
  let r=await fetch('dados/portfolio.json?t='+Date.now(),{cache:'no-store'}).catch(()=>null);
  if(!r?.ok)r=await fetch('dados/portfolio.json',{cache:'no-store'});
  if(!r.ok)throw 0;
  const t=await r.text();if(t===ultimo||J.open)return;const d=JSON.parse(t);receber(d);ultimo=t;
}
if(EDITOR){
  document.documentElement.style.scrollBehavior='auto';
  document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()},true);
  window.EDITOR={aplicar,receber,limites,caixa,BLOCO,ALVOS,MOVEIS,BL,GEO,mapa,mede,nome,ORIG,chave,modo,pagina:p=>{for(const x of PAG)$('p-'+x).hidden=x!==p;document.querySelectorAll('.topo nav a').forEach(a=>a.getAttribute('href')==='#'+p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));ajeita()}};
}else{
  buscar().catch(()=>{obras();$('vazio').textContent=location.protocol==='file:'?'Para ver os trabalhos, abra o site pelo endereço do GitHub Pages. Aberto direto da pasta do computador, o navegador bloqueia a lista.':'Não foi possível carregar os trabalhos. Atualize a página para tentar de novo.'});
  setInterval(()=>{if(!document.hidden)buscar().catch(()=>{})},20000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)buscar().catch(()=>{})});
}
}
