// Editor visual: prévia do site com seleção, movimento e zoom, mais as cores.
{
const $=i=>document.getElementById(i),{PAD,hex,contra,regras}=COMUM,{aviso,fazendo,gravar}=PAINEL;
const el=(t,p={},...f)=>{const e=Object.assign(document.createElement(t),p);e.append(...f);return e};
const Q=$('quadro'),P=$('palco'),F=$('folha'),C=$('capa-p');
let E=null,r={textos:{},posicoes:{},cores:{...PAD}},salvo='',hist=[],fut=[],sel=new Set(),z=1,W=1280,H=800,aba='t-textos',pag='inicio',abriu=null;
const copia=x=>JSON.parse(JSON.stringify(x)),foto=()=>JSON.stringify(r),sujo=()=>!!salvo&&foto()!==salvo;

// ---------- abrir e aplicar ----------
const carrega=()=>abriu??=new Promise((ok,erro)=>{
  const t=setTimeout(()=>{abriu=null;erro(new Error('A prévia não abriu. Atualize a página e tente de novo.'))},20000);
  Q.onload=async()=>{E=Q.contentWindow.EDITOR;if(!E)return;clearTimeout(t);await Q.contentDocument.fonts?.ready;new ResizeObserver(medir).observe(Q.contentDocument.body);ok()};
  Q.style.width=W+'px';Q.style.height=H+'px';Q.src='index.html?editor='+Date.now();
});
async function abrir(d,t){
  aba=t;
  try{await carrega()}catch(e){aviso(e.message,true);return}
  if(!sujo()){r={textos:COMUM.textos(d.textos),posicoes:copia(d.posicoes||{}),cores:{...PAD,...d.cores}};salvo=foto();hist=[];fut=[]}
  E.receber({...d,...r});E.pagina(pag);campos();porCores();lado();tudo();if(!abrir.ja){abrir.ja=1;if(innerWidth<700){$('o-tela').value='390';$('o-tela').onchange({target:$('o-tela')})}else ajustar()}
}
function tudo(){E.aplicar(r);medir();marca();estado()}
function estado(){$('o-estado').textContent=sujo()?'Mudanças ainda não salvas':'Tudo salvo';$('o-salvar').disabled=$('o-descarta').disabled=!sujo();$('o-desfaz').disabled=!hist.length;$('o-refaz').disabled=!fut.length}
// Guarda o passo para o Desfazer. Digitação seguida no mesmo campo conta como um passo só.
let ultimoCampo='',hora=0;
function passo(campo=''){if(!campo||campo!==ultimoCampo||Date.now()-hora>1500){hist.push(foto());if(hist.length>100)hist.shift()}ultimoCampo=campo;hora=Date.now();fut=[]}
function volta(a,b){if(!a.length)return;b.push(foto());r=JSON.parse(a.pop());ultimoCampo='';campos();porCores();lado();tudo()}
$('o-desfaz').onclick=()=>volta(hist,fut);$('o-refaz').onclick=()=>volta(fut,hist);
$('o-descarta').onclick=()=>{hist.push(foto());fut=[];r=JSON.parse(salvo);campos();porCores();lado();tudo();aviso('Mudanças descartadas. Use Desfazer se quiser voltar atrás.')};
addEventListener('beforeunload',e=>{if(sujo())e.preventDefault()});
$('o-salvar').onclick=()=>{
  const ruim=Object.keys(PAD).find(k=>!hex($('ct-'+k).value));
  if(ruim){aviso(`O código em “${NC[ruim][0]}” não está certo. Use o formato #018BE0.`,true);return}
  if(contra('#FFFFFF',r.cores.tinta)<4.5){aviso('A cor dos textos está clara demais para ler no fundo branco. Escolha um tom mais escuro.',true);return}
  const v=copia(r),js=x=>JSON.stringify(x,null,1).replace(/</g,'\\u003c');
  fazendo('Salvando…',async()=>{
    await gravar('Edita o site pelo editor visual',[],d=>{d.textos=v.textos;d.posicoes=v.posicoes;d.cores=v.cores},()=>[
      {path:'dados/textos.js',content:`// Gerado pelo painel. Para mudar os textos, use painel.html\nwindow.TEXTOS=${js(v.textos)};\nwindow.POSICOES=${js(v.posicoes)};\n`},
      {path:'dados/cores.css',content:`/* Gerado pelo painel. Para mudar as cores, use painel.html */\n:root{${Object.entries(regras(v.cores)).map(x=>x.join(':')).join(';')}}\n`}]);
    salvo=JSON.stringify(v);aviso('Salvo. Publicando no site, aguarde cerca de 1 minuto…',false,true);
  }).then(estado);
};

// ---------- zoom e tamanho ----------
function medir(){if(!E)return;const h=Math.ceil(Q.contentDocument.body.getBoundingClientRect().height);if(h>50&&h!==H){H=h;Q.style.height=H+'px'}F.style.width=W*z+'px';F.style.height=H*z+'px';Q.style.transform=`scale(${z})`;$('z-val').textContent=Math.round(z*100)+'%';marca()}
function zoom(n,cx,cy){
  const b=P.getBoundingClientRect(),f=F.getBoundingClientRect();cx??=b.left+P.clientWidth/2;cy??=b.top+P.clientHeight/2;
  const x=(cx-f.left)/z,y=(cy-f.top)/z;z=Math.min(3,Math.max(.15,n));medir();const g=F.getBoundingClientRect();P.scrollLeft+=g.left+x*z-cx;P.scrollTop+=g.top+y*z-cy;
}
function ajustar(){z=Math.min(1,(P.clientWidth-4)/W);medir();P.scrollLeft=0}
$('z-mais').onclick=()=>zoom(z*1.2);$('z-menos').onclick=()=>zoom(z/1.2);$('z-ajusta').onclick=ajustar;
P.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||($('o-roda').checked&&!e.shiftKey)){e.preventDefault();zoom(z*Math.exp(-Math.sign(e.deltaY)*Math.min(100,Math.abs(e.deltaY*(e.deltaMode?33:1)))*.0014),e.clientX,e.clientY)}else if(e.shiftKey){e.preventDefault();P.scrollTop+=e.deltaY||e.deltaX}},{passive:false});
let pin=null;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
P.addEventListener('touchstart',e=>{if(e.touches.length===2){e.preventDefault();larga(true);pin={d:dist(e.touches),z}}},{passive:false});
P.addEventListener('touchmove',e=>{if(pin&&e.touches.length===2){e.preventDefault();zoom(pin.z*dist(e.touches)/pin.d,(e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2)}},{passive:false});
P.addEventListener('touchend',e=>{if(e.touches.length<2)pin=null});
$('o-pag').onchange=e=>irPara(e.target.value);
function irPara(p){if(p===pag)return;pag=$('o-pag').value=p;sel.clear();E.pagina(p);lado();medir();P.scrollTop=0}
$('o-tela').onchange=e=>{W=+e.target.value;sel.clear();Q.style.width=W+'px';H=0;requestAnimationFrame(()=>setTimeout(()=>{E.aplicar(r);medir();ajustar();lado()},120))};

// ---------- seleção ----------
const vis=()=>E.MOVEIS.filter(e=>e.getClientRects().length&&e.textContent);
const de=k=>E.MOVEIS.find(e=>E.nome(e)===k);
const ponto=e=>{const f=F.getBoundingClientRect();return[(e.clientX-f.left)/z,(e.clientY-f.top)/z]};
function acha(x,y){const s=5/z,m=vis().map(e=>[e,E.caixa(e)]).filter(([,c])=>x>=c.left-s&&x<=c.right+s&&y>=c.top-s&&y<=c.bottom+s).sort((a,b)=>a[1].width*a[1].height-b[1].width*b[1].height)[0];return m&&E.nome(m[0])}
const poe=(c,cl)=>{const d=el('div',{className:cl});Object.assign(d.style,{left:c.left*z+'px',top:c.top*z+'px',width:c.width*z+'px',height:c.height*z+'px'});return d};
function marca(guias=[],laco){
  if(!E)return;if(aba!=='t-textos'){C.replaceChildren();return}
  C.replaceChildren(...[...sel].map(k=>{const e=de(k);if(!e?.getClientRects().length||!e.textContent)return'';return poe(E.caixa(e),'cx on')}).filter(Boolean),...guias.map(g=>poe(g,'guia')),...(laco?[poe(laco,'laco')]:[]));
}
const rot=k=>{const e=de(k),t=e.dataset.x?de(e.dataset.x):e;return t.dataset.l};
function lado(){
  const S=$('sel');if(!E)return;
  if(!sel.size){S.replaceChildren(el('h2',{textContent:'Selecione um texto na prévia'}),el('p',{textContent:'Clique para selecionar, arraste para mover. O que você muda aparece na hora.'}));return}
  const bt=(t,f)=>el('button',{type:'button',className:'bt vazado p',textContent:t,onclick:f});
  const lugar=bt('Voltar ao lugar',()=>{passo();for(const k of sel){const p=r.posicoes[k];if(p){delete p[E.modo()];if(!Object.keys(p).length)delete r.posicoes[k]}}tudo()});
  if(sel.size>1){S.replaceChildren(el('h2',{textContent:sel.size+' textos selecionados'}),el('p',{textContent:'Arraste qualquer um para mover todos juntos.'}),el('div',{className:'acoes'},lugar,bt('Limpar seleção',()=>{sel.clear();lado();marca()})));return}
  const k=[...sel][0];if(de(k).dataset.m){S.replaceChildren(el('h2',{textContent:'Botão selecionado'}),el('p',{textContent:'Arraste para mover.'}),el('div',{className:'acoes'},lugar));return}
  const x=E.chave(de(k)),a=el('textarea',{id:'sel-t',value:r.textos[x]||E.ORIG[x],maxLength:900,rows:3});
  a.oninput=()=>{muda(x,a.value);const c=$('x-'+x);if(c)c.value=a.value};
  S.replaceChildren(el('label',{},rot(k),a),el('div',{className:'acoes'},lugar,bt('Texto original',()=>{passo();delete r.textos[x];campos();lado();tudo()}),bt('Esconder',()=>{passo();r.textos[x]='-';sel.clear();campos();lado();tudo();aviso('Texto escondido. Para mostrar de novo, use Desfazer ou apague o traço na lista de textos.')})));
}
function muda(x,v){passo('t:'+x);v=v.trim();if(!v||v===E.ORIG[x])delete r.textos[x];else r.textos[x]=v;tudo()}
function escolhe(k,mais){if(mais){sel.has(k)?sel.delete(k):sel.add(k)}else{sel.clear();sel.add(k)}lado();marca()}

// ---------- arrastar ----------
let a=null;
const larga=cancela=>{if(!a)return;const x=a;a=null;if(cancela&&x.ini){r.posicoes=x.ini;hist.pop();tudo()}else marca()};
// Faixa que o grupo inteiro pode andar sem sair do próprio bloco da página.
function faixa(){let f={x0:-1e5,x1:1e5,y0:-1e5,y1:1e5};for(const k of sel){const l=E.limites(de(k));f={x0:Math.max(f.x0,l.x0),x1:Math.min(f.x1,l.x1),y0:Math.max(f.y0,l.y0),y1:Math.min(f.y1,l.y1)}}return f}
const poder=(v,m,M)=>Math.min(M,Math.max(m,v));
function anda(base,dx,dy){const m=E.modo();r.posicoes=copia(base);for(const k of sel){const p=base[k]?.[m]||[0,0],n=[Math.round(p[0]+dx),Math.round(p[1]+dy)];(r.posicoes[k]??={})[m]=n;if(!n[0]&&!n[1]){delete r.posicoes[k][m];if(!Object.keys(r.posicoes[k]).length)delete r.posicoes[k]}}E.aplicar(r)}
C.addEventListener('pointerdown',e=>{
  if(!E||pin)return;P.focus({preventScroll:true});
  if(e.button===1){e.preventDefault();a={pan:[e.clientX,e.clientY,P.scrollLeft,P.scrollTop]};C.setPointerCapture(e.pointerId);return}
  if(e.button||aba!=='t-textos')return;
  const[x,y]=ponto(e),k=acha(x,y),mais=e.ctrlKey||e.metaKey||e.shiftKey||$('o-varios').checked,toque=e.pointerType!=='mouse';
  if(!k){if(toque)a={toca:[e.clientX,e.clientY],k:null,mais};else{if(!mais){sel.clear();lado()}a={laco:[x,y],antes:new Set(sel)};C.setPointerCapture(e.pointerId);marca()}return}
  if(toque&&!sel.has(k)){a={toca:[e.clientX,e.clientY],k,mais};return}
  let tira=false;if(!sel.has(k))escolhe(k,mais);else if(mais)tira=true;
  C.setPointerCapture(e.pointerId);a={k,tira,mais,p0:[x,y]};
});
C.addEventListener('pointermove',e=>{
  if(!a){if(E&&e.pointerType==='mouse'&&aba==='t-textos'){const k=acha(...ponto(e));C.style.cursor=k?'move':'';marca();if(k&&!sel.has(k))C.append(poe(E.caixa(de(k)),'cx pre'))}return}
  if(a.pan){P.scrollLeft=a.pan[2]-(e.clientX-a.pan[0]);P.scrollTop=a.pan[3]-(e.clientY-a.pan[1]);return}
  if(a.toca)return;
  const[x,y]=ponto(e);
  if(a.laco){const l={left:Math.min(x,a.laco[0]),top:Math.min(y,a.laco[1]),width:Math.abs(x-a.laco[0]),height:Math.abs(y-a.laco[1])};
    sel=new Set(a.antes);for(const t of vis()){const c=E.caixa(t);if(c.left<l.left+l.width&&c.right>l.left&&c.top<l.top+l.height&&c.bottom>l.top)sel.add(E.nome(t))}marca([],l);return}
  let dx=x-a.p0[0],dy=y-a.p0[1];
  if(!a.ini){if(Math.hypot(dx,dy)*z<4||!sel.size)return;a.ini=copia(r.posicoes);passo();E.aplicar(r);a.f=faixa();a.c=E.caixa(de(a.k));const m=E.modo();
    // Todos os limites partem de onde o texto está agora.
    a.p=a.ini[a.k]?.[m]||[0,0];a.outros=vis().filter(t=>!sel.has(E.nome(t))).map(t=>E.caixa(t))}
  dx=poder(dx,a.f.x0,a.f.x1);dy=poder(dy,a.f.y0,a.f.y1);
  const s=6/z,g=[];
  if(!e.altKey){
    const px=a.outros.find(o=>Math.abs(o.left-(a.c.left+dx))<s),py=a.outros.find(o=>Math.abs(o.top-(a.c.top+dy))<s);
    if(sel.size&&Math.abs(a.p[0]+dx)<s)dx=-a.p[0];else if(px){dx=px.left-a.c.left;const t=Math.min(px.top,a.c.top+dy);g.push({left:px.left,top:t,width:1.5/z,height:Math.max(px.bottom,a.c.bottom+dy)-t})}
    if(Math.abs(a.p[1]+dy)<s)dy=-a.p[1];else if(py){dy=py.top-a.c.top;const t=Math.min(py.left,a.c.left+dx);g.push({left:t,top:py.top,width:Math.max(py.right,a.c.right+dx)-t,height:1.5/z})}
  }
  anda(a.ini,dx,dy);marca(g);
});
C.addEventListener('pointerup',e=>{
  if(!a)return;const x=a;a=null;
  if(x.toca){if(Math.hypot(e.clientX-x.toca[0],e.clientY-x.toca[1])<10){if(x.k)escolhe(x.k,x.mais);else if(!x.mais){sel.clear();lado();marca()}}return}
  if(x.k&&!x.ini){if(x.tira)escolhe(x.k,true);else if(!x.mais&&sel.size>1)escolhe(x.k)}
  if(x.laco)lado();marca();estado();
});
C.addEventListener('pointercancel',()=>larga(true));
C.addEventListener('dblclick',e=>{const k=acha(...ponto(e));if(k&&aba==='t-textos'){sel=new Set([k]);lado();marca();$('sel-t')?.focus();$('sel-t')?.select()}});
addEventListener('keydown',e=>{
  if($('oficina').hidden||!E||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  const c=e.ctrlKey||e.metaKey,t=e.key.toLowerCase();
  if(c&&t==='z'){e.preventDefault();e.shiftKey?volta(fut,hist):volta(hist,fut)}else if(c&&t==='y'){e.preventDefault();volta(fut,hist)}
  else if(document.activeElement!==P)return;
  else if(c&&t==='a'){e.preventDefault();sel=new Set(vis().map(E.nome));lado();marca()}
  else if(t==='escape'){sel.clear();lado();marca()}
  else if(sel.size&&/^arrow/.test(t)){e.preventDefault();const n=e.shiftKey?10:1,f=faixa(),d={arrowleft:[-n,0],arrowright:[n,0],arrowup:[0,-n],arrowdown:[0,n]}[t];passo('setas');anda(copia(r.posicoes),poder(d[0],f.x0,f.x1),poder(d[1],f.y0,f.y1));marca();estado()}
});

// ---------- lista de todos os textos ----------
const NP={inicio:'Página inicial',servicos:'Página Serviços',portfolio:'Página Portfólio',contato:'Página Contato'};
function campos(){
  const g={},vi={};
  for(const e of E.ALVOS){if(!e.dataset.l||vi[e.dataset.t])continue;vi[e.dataset.t]=1;const k=e.dataset.t,p=e.closest('.pg')?.id.slice(2),x=el('textarea',{id:'x-'+k,value:r.textos[k]||E.ORIG[k],placeholder:E.ORIG[k]||'Campo livre',rows:1,maxLength:900});
    x.oninput=()=>{muda(k,x.value);if($('sel-t')&&sel.has(k))$('sel-t').value=x.value};
    x.onfocus=()=>{if(p)irPara(p);sel=e.getClientRects().length&&e.textContent?new Set([k]):new Set();lado();marca();if(sel.size){const c=E.caixa(e);P.scrollTo({top:c.top*z-P.clientHeight/3,left:Math.max(0,c.left*z-40)})}};
    (g[NP[p]||'Rodapé']??=[]).push(el('label',{},e.dataset.l,x))}
  $('textos').replaceChildren(...Object.entries(g).map(([n,f])=>el('fieldset',{},el('legend',{textContent:n}),...f)));
}

// ---------- cores ----------
const NC={azul:['Cor principal','Topo, abertura das páginas e contato'],vermelho:['Cor secundária','Blocos de serviço e chamada final'],amarelo:['Cor de destaque','Botões e faixas'],tinta:['Cor dos textos','Letras, botões escuros e rodapé']};
$('cores').replaceChildren(...Object.entries(NC).map(([k,[n,d]])=>{const i=el('input',{type:'color',id:'cp-'+k,ariaLabel:'Escolher '+n.toLowerCase()}),t=el('input',{id:'ct-'+k,maxLength:7,spellcheck:false});
  const poeCor=h=>{passo('c:'+k);r.cores[k]=h;amostra();tudo()};
  i.oninput=()=>{t.value=i.value.toUpperCase();poeCor(t.value)};t.oninput=()=>{const h=hex(t.value);if(h){i.value=h.toLowerCase();poeCor(h)}};
  return el('div',{className:'cor'},i,el('label',{},n,t),el('small',{textContent:d}))}));
function porCores(){for(const k in PAD){$('ct-'+k).value=r.cores[k];$('cp-'+k).value=r.cores[k].toLowerCase()}amostra()}
function amostra(){const c=regras(r.cores);$('amostra').replaceChildren(...Object.keys(PAD).map(k=>{const e=el('div',{textContent:NC[k][0]});e.style.background=c['--'+k];e.style.color=k==='tinta'?'#fff':c['--no-'+k];return e}))}
$('t-cores').onsubmit=e=>e.preventDefault();
$('b-cola').onclick=()=>{const l=($('cola').value.match(/#?\b(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)||[]).map(hex).filter(Boolean);
  if(!l.length){aviso('Não encontrei nenhum código. Use o formato #018BE0, separando por vírgula ou espaço.',true);return}
  passo();Object.keys(PAD).forEach((k,i)=>{if(l[i])r.cores[k]=l[i]});porCores();tudo();aviso('Paleta aplicada na prévia. Clique em “Salvar no site” para publicar.')};
$('cola').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('b-cola').click()}};
$('b-orig').onclick=()=>{passo();r.cores={...PAD};porCores();tudo()};
window.OFICINA={abrir};
}
