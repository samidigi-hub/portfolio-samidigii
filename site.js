{
// Os textos dos serviços ficam aqui. Os trabalhos e contatos ficam em dados/portfolio.json (edite pelo painel.html).
const SERVICOS=[
 {t:'Identidade visual',r:'Marca, tipografia, cores e aplicações',d:'A marca da sua empresa ou instituição e as regras para usá-la do mesmo jeito em todo lugar.',i:['Criação de marca','Escolha de tipos e cores','Aplicações em papel, tecido e tela'],f:'v',s:'livro',c:['#fff','#E0C601','#10243A']},
 {t:'Camisas',r:'Eventos, equipes e uniformes',d:'Arte de frente e costas para equipe, evento, turma ou instituição.',i:['Uniformes','Camisas de evento','Arquivo pronto para a estamparia'],f:'a',s:'camisa',c:['#fff','#E0011B','#018BE0']},
 {t:'Livros e cadernos',r:'Capas, miolo e apostilas',d:'Capa de livro, projeto de caderno e diagramação de material para ler ou imprimir.',i:['Capa de livro','Elaboração de cadernos','Apostilas em PDF'],f:'t',s:'caderno',c:['#018BE0','#E0C601','#fff']},
 {t:'Redes sociais',r:'Posts e capas para Instagram e Facebook',d:'Peças para divulgar, avisar e homenagear, no tamanho certo de cada rede.',i:['Capa do Facebook e do Instagram','Posts de divulgação','Reuniões, atividades e homenagens'],f:'c',s:'celular',c:['#E0011B','#018BE0','#fff']},
 {t:'Web design e sites',r:'Páginas que abrem bem no celular',d:'Desenho e construção de páginas para apresentar sua empresa, projeto ou evento.',i:['Site institucional','Página de divulgação','Portfólio'],f:'a',s:'navegador',c:['#018BE0','#E0011B','#E0C601']},
 {t:'Sistemas',r:'Cadastro, controle e rotinas da organização',d:'Sistemas sob medida para tirar cadastro e controle do papel.',i:['Cadastro de pessoas','Emissão de carteirinhas e fichas','Controle em planilhas'],f:'v',s:'sistema',c:['#018BE0','#E0C601','#E0011B']}
];
const $=i=>document.getElementById(i);
const el=(t,p={},...f)=>{const e=document.createElement(t);for(const k in p)k in e?e[k]=p[k]:e.setAttribute(k,p[k]);e.append(...f.filter(x=>x!=null));return e};
const seguro=u=>{try{const x=new URL(u,location.href);return /^https?:|^file:/.test(x.protocol)?x.href:''}catch{return''}};
let dados={contato:{whatsapp:'5597981014086',github:'https://github.com/samidigi-hub'},trabalhos:[]},filtro='';

$('resumo').innerHTML=SERVICOS.map(s=>`<li><a href="#servicos"><h3>${s.t}</h3><span>${s.r}</span></a></li>`).join('');
$('servicos-lista').innerHTML=SERVICOS.map(s=>`<article class="f-${s.f}"><div><h2>${s.t}</h2><p>${s.d}</p><ul>${s.i.map(x=>`<li>${x}</li>`).join('')}</ul><a class="bt" href="#contato" data-serv="${s.t}">Pedir orçamento</a></div><svg viewBox="0 0 240 236" aria-hidden="true" style="--a:${s.c[0]};--b:${s.c[1]};--c:${s.c[2]}"><use href="#${s.s}" width="240" height="236"/></svg></article>`).join('');
$('f-servico').innerHTML=[...SERVICOS.map(s=>s.t),'Comunicação para organização sem fins lucrativos','Outro'].map(t=>`<option>${t}</option>`).join('');

// ---------- páginas ----------
const PAG=['inicio','servicos','portfolio','contato'];
const TIT={servicos:'Serviços',portfolio:'Portfólio',contato:'Contato'};
function pagina(){
  const h=location.hash.slice(1),p=PAG.includes(h)?h:'inicio';
  for(const x of PAG)$('p-'+x).hidden=x!==p;
  document.querySelectorAll('.topo nav a').forEach(a=>a.getAttribute('href')==='#'+p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.title=(TIT[p]?TIT[p]+' – ':'')+'SAMIDIGII – Portfólio de Renato Samias';
  scrollTo({top:0,behavior:'instant'});
}
addEventListener('hashchange',pagina);pagina();
document.addEventListener('click',e=>{const b=e.target.closest('[data-serv]');if(b){$('f-servico').value=b.dataset.serv;mensagem()}});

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
  const y=yt(u),v=vm(u);
  if(m.tipo==='imagem')f.append(el('img',{src:u,alt:m.nome||t.titulo}));
  else if(y||v)f.append(el('iframe',{src:y?`https://www.youtube-nocookie.com/embed/${y}`:`https://player.vimeo.com/video/${v}`,title:'Vídeo: '+t.titulo,allow:'fullscreen; picture-in-picture; encrypted-media',referrerPolicy:'strict-origin-when-cross-origin',allowFullscreen:true}),el('div',{className:'arq'},el('span',{textContent:'Se o vídeo não abrir aqui:'}),el('a',{className:'bt vazado',href:u,target:'_blank',rel:'noopener',textContent:'Assistir no site'})));
  else if(m.tipo==='video')f.append(el('video',{src:u,controls:true,preload:'metadata',playsInline:true}));
  else f.append(el('div',{className:'arq'},el('b',{textContent:m.nome||(m.tipo==='pdf'?'Arquivo PDF':'Página do trabalho')}),el('a',{className:'bt',href:u,target:'_blank',rel:'noopener',textContent:m.tipo==='pdf'?'Abrir PDF':'Abrir link'})));
  return f;
}
const J=$('janela');
function abrir(t){
  const ms=t.midias||[],info=[t.cliente,t.categoria,t.ano].filter(Boolean).join(', ');
  const cp=t.capa&&!ms.some(m=>m.tipo==='imagem'||m.tipo==='video'||yt(m.src||'')||vm(m.src||''))?midia({tipo:'imagem',src:t.capa},t):null;
  $('ver').replaceChildren(el('div',{className:'cab'},el('div',{},el('h2',{id:'j-titulo',textContent:t.titulo}),el('p',{textContent:info,style:'margin-top:8px'})),el('button',{type:'button',className:'bt',textContent:'Fechar',onclick:()=>J.close()})));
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
fetch('dados/portfolio.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{dados={contato:{...dados.contato,...d.contato},trabalhos:Array.isArray(d.trabalhos)?d.trabalhos:[]};contatos();obras()}).catch(()=>{obras();$('vazio').textContent=location.protocol==='file:'?'Para ver os trabalhos, abra o site pelo endereço do GitHub Pages. Aberto direto da pasta do computador, o navegador bloqueia a lista.':'Não foi possível carregar os trabalhos. Atualize a página para tentar de novo.'});
}
