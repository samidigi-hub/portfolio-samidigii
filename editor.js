// Editor visual: prévia do site com seleção, movimento e zoom, mais as cores.
{
const $=i=>document.getElementById(i),{PAD,hex,contra,regras}=COMUM,{aviso,fazendo,gravar,reduzir,ext,TIPOS,LIMITE}=PAINEL;
const el=(t,p={},...f)=>{const e=Object.assign(document.createElement(t),p);e.append(...f);return e};
const Q=$('quadro'),P=$('palco'),F=$('folha'),C=$('capa-p');
let E=null,r={textos:{},posicoes:{},estilos:{},margens:{},imagens:{},cores:{...PAD}},salvo='',hist=[],fut=[],sel=new Set(),z=1,W=1280,H=800,aba='t-textos',margem=false,bl=null,pag='inicio',abriu=null;
const VIS=['posicoes','estilos','margens','imagens'],arquivos=new Map(),locais={};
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
  if(!sujo()){r={textos:COMUM.textos(d.textos),cores:{...PAD,...d.cores}};for(const k of VIS)r[k]=copia(d[k]||{});salvo=foto();hist=[];fut=[]}
  Object.assign(E.mapa,locais);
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
  const js=x=>JSON.stringify(x,null,1).replace(/</g,'\\u003c');
  fazendo('Salvando…',async()=>{
    // Fotos novas viram arquivos do site; na prévia continuam vindo deste computador até o GitHub publicar.
    const v=copia(r),novos=[],marca=Date.now().toString(36);let n=0;
    for(const[k,c]of Object.entries(v.imagens)){const f=arquivos.get(c.src);if(!f)continue;if(!f.path){f.path=`trabalhos/foto-${k}-${marca}-${++n}.${ext(f.file)}`;novos.push({path:f.path,file:f.file})}locais[f.path]=E.mapa[f.path]=c.src;c.src=f.path}
    try{await gravar('Edita o site pelo editor visual',novos,d=>{
      const velhas=Object.values(d.imagens||{}).map(c=>c.src),uso=Object.values(v.imagens).map(c=>c.src);
      Object.assign(d,{textos:v.textos,cores:v.cores});for(const k of VIS)d[k]=v[k];
      return velhas.filter(x=>/^trabalhos\/foto-/.test(x)&&!uso.includes(x))},()=>[
      {path:'dados/textos.js',content:`// Gerado pelo painel. Para mudar os textos, use painel.html\nwindow.TEXTOS=${js(v.textos)};\nwindow.VISUAL=${js(Object.fromEntries(VIS.map(k=>[k,v[k]])))};\n`},
      {path:'dados/cores.css',content:`/* Gerado pelo painel. Para mudar as cores, use painel.html */\n:root{${Object.entries(regras(v.cores)).map(x=>x.join(':')).join(';')}}\n`}])}
    catch(e){for(const f of arquivos.values())if(novos.some(x=>x.path===f.path))f.path='';throw e}
    const uso=Object.values(v.imagens).map(c=>c.src);for(const f of arquivos.values())if(!uso.includes(f.path))f.path='';
    r.imagens=copia(v.imagens);for(const[k,c]of Object.entries(r.imagens))if(locais[c.src])c.src=locais[c.src];
    salvo=foto();aviso('Salvo. Publicando no site, aguarde cerca de 1 minuto…',false,true);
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
function irPara(p){if(p===pag)return;bl=null;pag=$('o-pag').value=p;sel.clear();E.pagina(p);lado();medir();P.scrollTop=0}
$('o-tela').onchange=e=>{W=+e.target.value;sel.clear();bl=null;Q.style.width=W+'px';H=0;requestAnimationFrame(()=>setTimeout(()=>{E.aplicar(r);medir();ajustar();lado()},120))};

// ---------- seleção ----------
const vis=()=>E.MOVEIS.filter(e=>e.getClientRects().length&&(e.dataset.i||e.textContent));
const de=k=>E.MOVEIS.find(e=>E.nome(e)===k);
const ponto=e=>{const f=F.getBoundingClientRect();return[(e.clientX-f.left)/z,(e.clientY-f.top)/z]};
function acha(x,y){const s=5/z,m=vis().map(e=>[e,E.caixa(e)]).filter(([,c])=>x>=c.left-s&&x<=c.right+s&&y>=c.top-s&&y<=c.bottom+s).sort((a,b)=>a[1].width*a[1].height-b[1].width*b[1].height)[0];return m&&E.nome(m[0])}
const poe=(c,cl)=>{const d=el('div',{className:cl});Object.assign(d.style,{left:c.left*z+'px',top:c.top*z+'px',width:c.width*z+'px',height:c.height*z+'px'});return d};
const px=(e,o)=>{for(const k in o)e.style[k]=o[k]*z+'px';return e};
function marca(guias=[],laco){
  if(!E)return;if(aba!=='t-textos'){C.replaceChildren();return}
  if(margem){C.replaceChildren(...faixas());return}
  const l=[...sel].map(k=>de(k)).filter(e=>e?.getClientRects().length),f=[];
  for(const e of l){const c=E.caixa(e),g=E.GEO.get(e);f.push(poe(c,'cx on'));if(!g?.a){if(l.length===1)f.push(...alcas(c.left,c.top,c.width,c.height,0))}
    else{const x=(c.left+c.right)/2-g.w/2,y=(c.top+c.bottom)/2-g.h/2;f[f.length-1].classList.add('invis');const d=poe({left:x,top:y,width:g.w,height:g.h},'girado');d.style.transform=`rotate(${g.a}deg)`;f.push(d);if(l.length===1)f.push(...alcas(x,y,g.w,g.h,g.a))}}
  C.replaceChildren(...f,...guias.map(g=>g.t?Object.assign(px(el('div',{className:'med',textContent:g.t}),{left:g.left,top:g.top})):poe(g,'guia')),...(laco?[poe(laco,'laco')]:[]));
}
// Quatro cantos mudam o tamanho; o círculo gira.
function alcas(x,y,w,h,a){const cx=x+w/2,cy=y+h/2,r=a*Math.PI/180,q=(dx,dy,k)=>{const e=el('div',{className:'alca'+(k==='gira'?' gira':'')});e.dataset.h=k;return px(e,{left:cx+dx*Math.cos(r)-dy*Math.sin(r),top:cy+dx*Math.sin(r)+dy*Math.cos(r)})},b=5/z;
  const acima=cy-h/2-34/z<4/z&&Math.abs(a)<90;return[q(-w/2-b,-h/2-b,'nw'),q(w/2+b,-h/2-b,'ne'),q(-w/2-b,h/2+b,'sw'),q(w/2+b,h/2+b,'se'),q(0,(acima?1:-1)*(h/2+30/z),'gira')]}
const rot=k=>{const e=de(k),t=e.dataset.x?de(e.dataset.x):e;return t.dataset.l};
const bt=(t,f,c='')=>el('button',{type:'button',className:'bt vazado p '+c,textContent:t,onclick:f});
const tira=(o,k,m)=>{if(o[k]){delete o[k][m];if(!Object.keys(o[k]).length)delete o[k]}};
const pos=k=>{const p=r.posicoes[k]?.[E.modo()]||[];return[p[0]||0,p[1]||0,p[2]||0,p[3]||1]};
function poePos(k,p){const m=E.modo(),n=[Math.round(p[0]),Math.round(p[1]),Math.round(p[2]*10)/10||0,Math.round(p[3]*1000)/1000];if(!n[0]&&!n[1]&&!n[2]&&n[3]===1)tira(r.posicoes,k,m);else(r.posicoes[k]??={})[m]=n[2]||n[3]!==1?n:n.slice(0,2)}
// Traz para os dados o lugar em que o item aparece de fato, depois dos limites do bloco.
const fixa=()=>{for(const k of sel){const g=E.GEO.get(de(k));if(g){const p=pos(k);p[0]=g.x;p[1]=g.y;poePos(k,p)}}};
const volta180=a=>((a+180)%360+360)%360-180;
// Campo de número com barra deslizante.
function numero(id,t,v,min,max,passoN,f){const a=el('input',{type:'range',min,max,step:passoN,value:v,ariaLabel:t}),n=el('input',{type:'number',id,min,max,step:passoN,value:v});
  a.oninput=()=>{n.value=a.value;f(+a.value)};n.oninput=()=>{if(n.value===''||isNaN(n.value))return;const x=Math.min(max,Math.max(min,+n.value));a.value=x;f(x)};const l=el('label',{textContent:t,htmlFor:id});return el('div',{className:'num'},l,a,n)}
const escolha=(id,t,v,op,f)=>{const s=el('select',{id},...op.map(([a,b])=>el('option',{value:a,textContent:b})));s.value=v;s.onchange=()=>f(s.value);return el('label',{},t,s)};
function lado(){
  const S=$('sel');if(!E)return;
  if(margem){ladoMargem(S);return}
  if(!sel.size){S.replaceChildren(el('h2',{textContent:'Selecione algo na prévia'}),el('p',{textContent:'Clique em um texto, botão ou foto. O que você muda aparece na hora.'}),...E.MOVEIS.filter(e=>e.dataset.i&&r.imagens[e.dataset.i]?.oculta&&e.closest('.pg')?.id==='p-'+pag).map(e=>bt('Mostrar: '+e.dataset.l,()=>{foto_(e.dataset.i,'oculta',undefined);lado()})));return}
  const lugar=bt('Voltar ao lugar',()=>{passo();for(const k of sel)tira(r.posicoes,k,E.modo());tudo();lado()});
  if(sel.size>1){
    const al=(t,f)=>bt(t,()=>alinha(f));
    S.replaceChildren(el('h2',{textContent:sel.size+' itens selecionados'}),el('p',{textContent:'Arraste qualquer um para mover todos juntos.'}),el('div',{className:'alin'},al('À esquerda','e'),al('Pelo alto','c'),al('Ao centro','h'),al('Pelo meio','v'),al('À direita','d'),al('Pela base','b'),al('Espaço igual ↔','dh'),al('Espaço igual ↕','dv')),el('div',{className:'acoes'},lugar,bt('Limpar seleção',()=>{sel.clear();lado();marca()})));return}
  const k=[...sel][0],e=de(k),p=pos(k),f=[];
  const gira=[numero('sel-a','Ângulo (graus)',Math.round(volta180(p[2])*10)/10,-180,180,1,a=>{passo('ang:'+k);const q=pos(k);q[2]=a;poePos(k,q);tudo()}),numero('sel-s','Tamanho (%)',Math.round(p[3]*100),20,300,1,s=>{passo('tam:'+k);const q=pos(k);q[3]=s/100;poePos(k,q);tudo()})];
  if(e.dataset.i)f.push(...ladoFoto(k,e));
  else{
    const x=E.chave(e),a=el('textarea',{id:'sel-t',value:r.textos[x]||E.ORIG[x],maxLength:900,rows:e.matches('.bt')?1:3});
    a.oninput=()=>{muda(x,a.value);const c=$('x-'+x);if(c)c.value=a.value};
    f.push(el('label',{},rot(k),a));if(e.matches('.bt'))f.push(...ladoBotao(k,e));
    f.push(el('div',{className:'acoes'},bt('Texto original',()=>{passo();delete r.textos[x];campos();lado();tudo()}),bt('Esconder',()=>{passo();r.textos[x]='-';sel.clear();campos();lado();tudo();aviso('Escondido. Para mostrar de novo, use Desfazer ou apague o traço na lista de textos.')})));
  }
  S.replaceChildren(...f,...gira,el('div',{className:'acoes'},lugar));
}
const estilo=(k,c,v)=>{passo();const o=r.estilos[k]??={};v?o[c]=v:delete o[c];if(!Object.keys(o).length)delete r.estilos[k];tudo()};
function ladoBotao(k,e){
  const o=r.estilos[k]||{},f=[escolha('bt-cor','Cor do botão',o.cor||'',[['','Original'],['destaque','Destaque'],['principal','Principal'],['secundaria','Secundária'],['escuro','Escuro'],['branco','Branco'],['contorno','Só contorno']],v=>estilo(k,'cor',v)),escolha('bt-canto','Cantos',o.canto||'',[['','Retos'],['suave','Suaves'],['redondo','Redondos']],v=>estilo(k,'canto',v))];
  if(e.hasAttribute('href')&&e.id!=='enviar'){const P=[['','Destino original'],['#inicio','Página Início'],['#servicos','Página Serviços'],['#portfolio','Página Portfólio'],['#contato','Página Contato'],['whatsapp','Meu WhatsApp'],['outro','Outro endereço']],fixo=P.some(p=>p[0]===(o.link||''));
    const u=el('input',{id:'bt-url',type:'url',placeholder:'https://',value:fixo?'':o.link}),lu=el('label',{hidden:fixo},'Endereço',u);
    u.onchange=()=>{let h='';try{const x=new URL(u.value.trim());if(/^https?:$/.test(x.protocol))h=x.href}catch{}if(!h){aviso('Cole o endereço completo, começando com https://',true);return}aviso('');estilo(k,'link',h)};
    f.push(escolha('bt-link','Ao clicar, abre',fixo?o.link||'':'outro',P,v=>{lu.hidden=v!=='outro';if(v==='outro')u.focus();else estilo(k,'link',v)}),lu)}
  return f;
}
const foto_=(k,c,v)=>{passo(c==='alt'?'alt:'+k:'');const o=r.imagens[k]??={};v===''||v===undefined?delete o[c]:o[c]=v;if(!Object.keys(o).length)delete r.imagens[k];tudo()};
function ladoFoto(k,e){
  const o=r.imagens[k]||{},i=el('input',{type:'file',id:'i-arq',accept:'.png,.jpg,.jpeg,.webp,.gif,.svg',hidden:true}),f=[el('h2',{textContent:e.dataset.l}),i];
  i.onchange=async()=>{const a=i.files[0];if(!a)return;if(TIPOS[ext(a)]!=='imagem'||a.size>LIMITE){aviso('Use uma imagem PNG, JPEG, WebP, GIF ou SVG de até 25 MB.',true);return}
    const n=await reduzir(a,1800),u=URL.createObjectURL(n);E.mapa[u]=u;arquivos.set(u,{file:n,path:''});foto_(k,'src',u);lado();aviso('Foto trocada na prévia. Clique em “Salvar no site” para publicar.')};
  f.push(el('div',{className:'acoes'},bt('Trocar foto',()=>i.click(),'troca'),bt('Usar a original',()=>{passo();if(r.imagens[k])delete r.imagens[k].src;foto_(k,'alt','');hist.pop();lado()})));
  if(o.src)f.push(escolha('i-rec','Formato',o.recorte||'',[['','Como é'],['quadrado','Quadrado'],['circulo','Círculo'],['retrato','Retrato'],['paisagem','Paisagem']],v=>foto_(k,'recorte',v)),(()=>{const a=el('input',{id:'i-alt',value:o.alt||'',maxLength:160,placeholder:'Ex.: Renato com camisa da marca'});a.oninput=()=>foto_(k,'alt',a.value.trim());return el('label',{},'Descrição da foto para quem não enxerga',a)})());
  else if(k==='eu-foto')f.push(escolha('i-rec','Formato',o.recorte||'',[['','Como é'],['quadrado','Quadrado'],['circulo','Círculo'],['retrato','Retrato']],v=>foto_(k,'recorte',v)));
  const ck=(t,v,g)=>{const c=el('input',{type:'checkbox',checked:v});c.onchange=()=>g(c.checked);return el('label',{className:'check'},c,t)};
  if(k==='eu-foto')f.push(ck('Mostrar triângulos atrás',o.formas!==false,v=>foto_(k,'formas',v?undefined:false)));
  f.push(ck('Mostrar esta imagem no site',!o.oculta,v=>{foto_(k,'oculta',v?undefined:true)}));
  return f;
}
// ---------- alinhar vários ----------
function alinha(t){
  const l=[...sel].map(k=>({k,...E.limites(de(k))}));if(l.length<2)return;passo();fixa();
  const e=Math.min(...l.map(i=>i.c.left)),d=Math.max(...l.map(i=>i.c.right)),c=Math.min(...l.map(i=>i.c.top)),b=Math.max(...l.map(i=>i.c.bottom)),mv=(i,x,y)=>{const p=pos(i.k);p[0]+=poder(x,i.x0,i.x1);p[1]+=poder(y,i.y0,i.y1);poePos(i.k,p)};
  if(t==='dh'||t==='dv'){const[a,z1,w]=t==='dh'?['left','right','width']:['top','bottom','height'];l.sort((p,q)=>p.c[a]-q.c[a]);const u=l[l.length-1],g=(u.c[z1]-l[0].c[a]-l.reduce((s,i)=>s+i.c[w],0))/(l.length-1);let o=l[0].c[a];for(const i of l){const v=o-i.c[a];t==='dh'?mv(i,v,0):mv(i,0,v);o+=i.c[w]+g}}
  else for(const i of l){const q=i.c;t==='e'?mv(i,e-q.left,0):t==='d'?mv(i,d-q.right,0):t==='h'?mv(i,(e+d-q.left-q.right)/2,0):t==='c'?mv(i,0,c-q.top):t==='b'?mv(i,0,b-q.bottom):mv(i,0,(c+b-q.top-q.bottom)/2)}
  tudo();
}
// ---------- margens ----------
const LD=[['c','Espaço acima'],['b','Espaço abaixo'],['e','Margem esquerda'],['d','Margem direita']];
const bloco=()=>E.BL.find(b=>b.k===bl);
function faixas(){const b=bloco();if(!b?.el.getClientRects().length)return[];const m=E.mede(b),q=m.r,x0=q.left+m.e,x1=q.right-m.d,y0=m.t0+m.c,y1=m.t1-m.b,w=q.width,f=(l,t,a,h)=>poe({left:l,top:t,width:Math.max(0,a),height:Math.max(0,h)},'faixa'),p=(k,c,o)=>{const e=el('div',{className:'pux '+c});e.dataset.g=k;return px(e,o)};
  return[poe(q,'blc'),f(q.left,m.t0,w,m.c),f(q.left,y1,w,m.b),f(q.left,y0,m.e,y1-y0),f(x1,y0,m.d,y1-y0),p('c','v',{left:q.left,top:y0,width:w}),p('b','v',{left:q.left,top:y1,width:w}),p('e','h',{left:x0,top:y0,height:Math.max(20,y1-y0)}),p('d','h',{left:x1,top:y0,height:Math.max(20,y1-y0)})]}
const TETO={c:300,b:300,e:400,d:400};
function poeMargem(k,l,v){const w=E.BL.find(b=>b.k===k).el.getBoundingClientRect().width,t=l==='e'||l==='d'?Math.min(TETO[l],w*.4):TETO[l];((r.margens[k]??={})[E.modo()]??={})[l]=Math.round(poder(v,0,t))}
function ladoMargem(S){
  const b=bloco();if(!b){S.replaceChildren(el('h2',{textContent:'Margens da página'}),el('p',{textContent:'Clique em uma parte da página na prévia. Depois puxe as linhas azuis ou use os campos daqui.'}));return}
  const m=E.mede(b);
  S.replaceChildren(el('h2',{textContent:'Margens: '+b.l}),...LD.map(([k,t])=>numero('mg-'+k,t+' (px)',Math.round(m[k]),0,TETO[k],1,v=>{passo('mg:'+b.k+k);poeMargem(b.k,k,v);tudo()})),
    el('div',{className:'acoes'},bt('Usar laterais na página toda',()=>{passo();const q=E.mede(b);for(const o of E.BL)if(!o.solto&&o.el.getClientRects().length){poeMargem(o.k,'e',q.e);poeMargem(o.k,'d',q.d)}tudo();aviso('Margens laterais aplicadas nesta página.')}),bt('Margens originais',()=>{passo();tira(r.margens,b.k,E.modo());tudo();lado()})));
}
$('o-margens').onclick=()=>{margem=!margem;$('o-margens').setAttribute('aria-pressed',margem);sel.clear();if(!margem)bl=null;lado();marca()};
function muda(x,v){passo('t:'+x);v=v.trim();if(!v||v===E.ORIG[x])delete r.textos[x];else r.textos[x]=v;tudo()}
function escolhe(k,mais){if(mais){sel.has(k)?sel.delete(k):sel.add(k)}else{sel.clear();sel.add(k)}lado();marca()}

// ---------- arrastar ----------
let a=null;
const larga=cancela=>{if(!a)return;const x=a;a=null;if(cancela&&x.mg){r=JSON.parse(hist.pop());tudo();return}if(cancela&&x.ini){r.posicoes=x.ini;hist.pop();tudo()}else marca()};
// Faixa que o grupo inteiro pode andar sem sair do próprio bloco da página.
function faixa(){let f={x0:-1e5,x1:1e5,y0:-1e5,y1:1e5};for(const k of sel){const l=E.limites(de(k));f={x0:Math.max(f.x0,l.x0),x1:Math.min(f.x1,l.x1),y0:Math.max(f.y0,l.y0),y1:Math.min(f.y1,l.y1)}}return f}
const poder=(v,m,M)=>Math.min(M,Math.max(m,v));
function anda(base,dx,dy){r.posicoes=copia(base);for(const k of sel){const p=pos(k);p[0]+=dx;p[1]+=dy;poePos(k,p)}E.aplicar(r)}
// Guias inteligentes: bordas e centros dos outros itens, margens do bloco, centro da página e espaços iguais.
function encaixa(c,dx,dy,o){
  const s=6/z,gx=[],gy=[],m={left:c.left+dx,right:c.right+dx,top:c.top+dy,bottom:c.bottom+dy},eixo=(a,b,p,q,d)=>{
    const meu=[m[a],(m[a]+m[b])/2,m[b]];let best=null;
    for(const t of o)[t[a],(t[a]+t[b])/2,t[b]].forEach((v,j)=>meu.forEach((x,i)=>{const n=v-x,q=Math.abs(n)+(i===j?0:3/z);if(Math.abs(n)<s&&(!best||q<best.q-.01))best={n,v,q}}));
    // Espaços iguais entre três itens na mesma coluna ou linha.
    const viz=o.filter(t=>!t.pg&&t[p]<m[q]&&t[q]>m[p]).sort((x,y)=>x[a]-y[a]),h=m[b]-m[a];let ig=null;
    const tenta=(alvo,vaos)=>{const n=alvo-m[a];if(Math.abs(n)<s&&(!ig||Math.abs(n)<Math.abs(ig.n)))ig={n,vaos}};
    for(let i=0;i+1<viz.length;i++){const A=viz[i],B=viz[i+1],v=B[a]-A[b];if(v<4||v>400)continue;
      tenta(B[b]+v,[[A[b],B[a]],[B[b],B[b]+v]]);tenta(A[a]-v-h,[[A[a]-v,A[a]],[A[b],B[a]]]);if(v>h+8){const f=(v-h)/2;tenta(A[b]+f,[[A[b],A[b]+f],[B[a]-f,B[a]]])}}
    const n=best?best.n:ig?ig.n:0;return{d:d+n,best,ig:ig&&(!best||Math.abs(ig.n-n)<.6)?ig:null}};
  const X=eixo('left','right','top','bottom',dx),Y=eixo('top','bottom','left','right',dy);
  m.left=c.left+X.d;m.right=c.right+X.d;m.top=c.top+Y.d;m.bottom=c.bottom+Y.d;
  const linha=(a,b,p,q,vert)=>{const vs=new Set();for(const x of[m[a],(m[a]+m[b])/2,m[b]]){const l=o.filter(t=>[t[a],(t[a]+t[b])/2,t[b]].some(v=>Math.abs(v-x)<.6));if(!l.length||vs.has(Math.round(x)))continue;vs.add(Math.round(x));const i=Math.min(m[p],...l.map(t=>t[p])),f=Math.max(m[q],...l.map(t=>t[q]));(vert?gx:gy).push(vert?{left:x-.75/z,top:i,width:1.5/z,height:f-i}:{left:i,top:x-.75/z,width:f-i,height:1.5/z})}};
  if(X.best)linha('left','right','top','bottom',true);if(Y.best)linha('top','bottom','left','right',false);
  const cx=(m.left+m.right)/2,cy=(m.top+m.bottom)/2;
  for(const[i,f]of X.ig?.vaos||[])gx.push({left:i,top:cy,width:f-i,height:1.5/z},{t:Math.round(f-i)+' px',left:(i+f)/2,top:cy});
  for(const[i,f]of Y.ig?.vaos||[])gy.push({left:cx,top:i,width:1.5/z,height:f-i},{t:Math.round(f-i)+' px',left:cx,top:(i+f)/2});
  return[X.d,Y.d,gx,gy];
}
function referencias(){const bs=new Set([...sel].map(k=>de(k).closest(E.BLOCO))),l=vis().filter(t=>!sel.has(E.nome(t))&&bs.has(t.closest(E.BLOCO))).map(t=>{const c=E.caixa(t);return{left:c.left,right:c.right,top:c.top,bottom:c.bottom}});
  for(const b of E.BL)if(b.el.getClientRects().length&&[...bs].some(x=>x&&(x===b.el||b.el.contains(x)||x.contains(b.el)))){const m=E.mede(b);l.push({left:m.r.left+m.e,right:m.r.right-m.d,top:m.t0+m.c,bottom:m.t1-m.b,pg:1})}
  l.push({left:0,right:W,top:0,bottom:H,pg:1});return l}
C.addEventListener('pointerdown',e=>{
  if(!E||pin)return;P.focus({preventScroll:true});
  if(e.button===1){e.preventDefault();a={pan:[e.clientX,e.clientY,P.scrollLeft,P.scrollTop]};C.setPointerCapture(e.pointerId);return}
  if(e.button||aba!=='t-textos')return;
  const[x,y]=ponto(e);
  const h=e.target.dataset?.h,gg=e.target.dataset?.g;
  if(gg){a={mg:gg,v0:E.mede(bloco())[gg],p0:[x,y]};passo();C.setPointerCapture(e.pointerId);return}
  if(margem){const b=E.BL.filter(b=>b.el.getClientRects().length).map(b=>[b,E.mede(b).r]).filter(([,q])=>x>=q.left&&x<=q.right&&y>=q.top&&y<=q.bottom).sort((p,q)=>p[1].width*p[1].height-q[1].width*q[1].height)[0];bl=b?.[0].k||null;lado();marca();return}
  if(h){fixa();const k=[...sel][0],c=E.caixa(de(k)),q=pos(k),m=[(c.left+c.right)/2,(c.top+c.bottom)/2];a={h,k,q,m,d0:Math.hypot(x-m[0],y-m[1]),a0:Math.atan2(y-m[1],x-m[0]),ini:copia(r.posicoes)};passo();C.setPointerCapture(e.pointerId);return}
  const k=acha(x,y),mais=e.ctrlKey||e.metaKey||e.shiftKey||$('o-varios').checked,toque=e.pointerType!=='mouse';
  if(!k){if(toque)a={toca:[e.clientX,e.clientY],k:null,mais};else{if(!mais){sel.clear();lado()}a={laco:[x,y],antes:new Set(sel)};C.setPointerCapture(e.pointerId);marca()}return}
  if(toque&&!sel.has(k)){a={toca:[e.clientX,e.clientY],k,mais};return}
  let tira=false;if(!sel.has(k))escolhe(k,mais);else if(mais)tira=true;
  C.setPointerCapture(e.pointerId);a={k,tira,mais,p0:[x,y]};
});
C.addEventListener('pointermove',e=>{
  if(!a){if(margem){C.style.cursor='';return}if(e.target!==C&&e.target.dataset?.h)return;if(E&&e.pointerType==='mouse'&&aba==='t-textos'){const k=acha(...ponto(e));C.style.cursor=k?'move':'';marca();if(k&&!sel.has(k))C.append(poe(E.caixa(de(k)),'cx pre'))}return}
  if(a.pan){P.scrollLeft=a.pan[2]-(e.clientX-a.pan[0]);P.scrollTop=a.pan[3]-(e.clientY-a.pan[1]);return}
  if(a.toca)return;
  const[x,y]=ponto(e);
  if(a.mg){const s={c:1,b:-1,e:1,d:-1}[a.mg],v=a.mg==='c'||a.mg==='b'?y-a.p0[1]:x-a.p0[0];let n=a.v0+s*v;if(!e.altKey&&Math.abs(n-Math.round(n/10)*10)<2)n=Math.round(n/10)*10;poeMargem(bl,a.mg,n);
    // Puxar a borda de baixo muda a altura do bloco; a linha acompanha.
    E.aplicar(r);medir();return}
  if(a.h){const q=[...a.q];
    if(a.h==='gira'){let g=volta180(a.q[2]+(Math.atan2(y-a.m[1],x-a.m[0])-a.a0)*180/Math.PI);const r15=e.shiftKey?15:0;if(r15)g=Math.round(g/15)*15;else if(!e.altKey){const p=Math.round(g/45)*45;if(Math.abs(g-p)<3)g=p}q[2]=volta180(g)}
    else{let s=a.q[3]*Math.hypot(x-a.m[0],y-a.m[1])/Math.max(4,a.d0);if(!e.altKey&&Math.abs(s-1)<.03)s=1;q[3]=poder(s,.2,3)}
    poePos(a.k,q);E.aplicar(r);const c=E.caixa(de(a.k));marca([{t:a.h==='gira'?Math.round(q[2]*10)/10+'°':Math.round(q[3]*100)+'%',left:(c.left+c.right)/2,top:(c.top+c.bottom)/2}]);const i=$(a.h==='gira'?'sel-a':'sel-s');if(i){i.value=a.h==='gira'?+q[2].toFixed(1):Math.round(q[3]*100);i.previousSibling.value=i.value}return}
  if(a.laco){const l={left:Math.min(x,a.laco[0]),top:Math.min(y,a.laco[1]),width:Math.abs(x-a.laco[0]),height:Math.abs(y-a.laco[1])};
    sel=new Set(a.antes);for(const t of vis()){const c=E.caixa(t);if(c.left<l.left+l.width&&c.right>l.left&&c.top<l.top+l.height&&c.bottom>l.top)sel.add(E.nome(t))}marca([],l);return}
  let dx=x-a.p0[0],dy=y-a.p0[1];
  if(!a.ini){if(Math.hypot(dx,dy)*z<4||!sel.size)return;passo();fixa();a.ini=copia(r.posicoes);E.aplicar(r);a.f=faixa();const cs=[...sel].map(k=>E.caixa(de(k)));a.c={left:Math.min(...cs.map(c=>c.left)),right:Math.max(...cs.map(c=>c.right)),top:Math.min(...cs.map(c=>c.top)),bottom:Math.max(...cs.map(c=>c.bottom))};a.o=referencias()}
  let g=[],gx=[],gy=[];
  if($('o-guias').checked&&!e.altKey){let nx,ny;[nx,ny,gx,gy]=encaixa(a.c,poder(dx,a.f.x0,a.f.x1),poder(dy,a.f.y0,a.f.y1),a.o);dx=nx;dy=ny}
  const lx=poder(dx,a.f.x0,a.f.x1),ly=poder(dy,a.f.y0,a.f.y1);g=[...(Math.abs(lx-dx)>.5?[]:gx),...(Math.abs(ly-dy)>.5?[]:gy)];dx=lx;dy=ly;
  anda(a.ini,dx,dy);marca(g);
});
C.addEventListener('pointerup',e=>{
  if(!a)return;const x=a;a=null;
  if(x.toca){if(Math.hypot(e.clientX-x.toca[0],e.clientY-x.toca[1])<10){if(x.k)escolhe(x.k,x.mais);else if(!x.mais){sel.clear();lado();marca()}}return}
  if(x.k&&!x.ini){if(x.tira)escolhe(x.k,true);else if(!x.mais&&sel.size>1)escolhe(x.k)}
  if(x.laco||x.h||x.mg)lado();medir();marca();estado();
});
C.addEventListener('pointercancel',()=>larga(true));
C.addEventListener('dblclick',e=>{const k=acha(...ponto(e));if(k&&aba==='t-textos'){sel=new Set([k]);lado();marca();if($('i-arq'))$('i-arq').click();$('sel-t')?.focus();$('sel-t')?.select()}});
addEventListener('keydown',e=>{
  if($('oficina').hidden||!E||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  const c=e.ctrlKey||e.metaKey,t=e.key.toLowerCase();
  if(c&&t==='z'){e.preventDefault();e.shiftKey?volta(fut,hist):volta(hist,fut)}else if(c&&t==='y'){e.preventDefault();volta(fut,hist)}
  else if(document.activeElement!==P)return;
  else if(c&&t==='a'){e.preventDefault();sel=new Set(vis().map(E.nome));lado();marca()}
  else if(margem)return;else if(t==='escape'){sel.clear();lado();marca()}
  else if(sel.size&&/^arrow/.test(t)){e.preventDefault();const n=e.shiftKey?10:1,f=faixa(),d={arrowleft:[-n,0],arrowright:[n,0],arrowup:[0,-n],arrowdown:[0,n]}[t];passo('setas');fixa();anda(copia(r.posicoes),poder(d[0],f.x0,f.x1),poder(d[1],f.y0,f.y1));marca();estado()}
});

// ---------- lista de todos os textos ----------
const NP={inicio:'Página inicial',servicos:'Página Serviços',portfolio:'Página Portfólio',contato:'Página Contato'};
function campos(){
  const g={},vi={};
  for(const e of E.ALVOS){if(!e.dataset.l||vi[e.dataset.t])continue;vi[e.dataset.t]=1;const k=e.dataset.t,p=e.closest('.pg')?.id.slice(2),x=el('textarea',{id:'x-'+k,value:r.textos[k]||E.ORIG[k],placeholder:E.ORIG[k]||'Campo livre',rows:1,maxLength:900});
    x.oninput=()=>{muda(k,x.value);if($('sel-t')&&sel.has(k))$('sel-t').value=x.value};
    x.onfocus=()=>{if(p)irPara(p);sel=!margem&&e.getClientRects().length&&e.textContent?new Set([k]):new Set();lado();marca();if(sel.size){const c=E.caixa(e);P.scrollTo({top:c.top*z-P.clientHeight/3,left:Math.max(0,c.left*z-40)})}};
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
