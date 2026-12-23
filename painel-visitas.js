// Aba Visitas: números, lista, avisos com som e ligação com a planilha.
{
const $=i=>document.getElementById(i),{aviso,fazendo,gravar}=PAINEL;
const el=(t,p={},...f)=>{const e=Object.assign(document.createElement(t),p);e.append(...f);return e};
const pega=k=>{try{return sessionStorage.getItem(k)||localStorage.getItem(k)||''}catch{return''}};
const poe=(s,k,v)=>{try{v===null?s.removeItem(k):s.setItem(k,v)}catch{}};
let V=new Map(),desde=0,primeira=true,per='7',mostra=20,novas=0,relogio=0,noServidor=0,buscando=false;
const conf=()=>PAINEL.dados().visitas||{};
const opc=()=>{try{return{aviso:true,som:true,...JSON.parse(localStorage.getItem('sam-opc')||'{}')}}catch{return{aviso:true,som:true}}};
const salvaOpc=o=>poe(localStorage,'sam-opc',JSON.stringify({...opc(),...o}));
async function pede(o,url=conf().url,codigo=pega('sam-vk')){
  let r;try{r=await fetch(url,{method:'POST',body:JSON.stringify({codigo,...o})});if(!r.ok)throw 0;r=await r.json()}
  catch{throw new Error('A planilha não respondeu. Confira o endereço e se a implantação está com acesso para “Qualquer pessoa”.')}
  if(r.erro==='codigo')throw new Error('O código de leitura não confere. Execute “configurar” no Apps Script e copie o código do registro.');
  if(r.erro)throw new Error('A planilha recusou o pedido. Tente de novo.');return r;
}

// ---------- som e notificação ----------
let som=null;
const audio=()=>{try{som??=new AudioContext();if(som.state==='suspended')som.resume()}catch{}return som};
addEventListener('pointerdown',()=>{if(opc().som)audio()});
function toca(){const a=audio();if(!a||a.state!=='running')return;[[880,0],[1174.7,.16],[1568,.32]].forEach(([f,t])=>{const o=a.createOscillator(),g=a.createGain(),i=a.currentTime+t;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,i);g.gain.exponentialRampToValueAtTime(.3,i+.02);g.gain.exponentialRampToValueAtTime(.0001,i+.45);o.connect(g).connect(a.destination);o.start(i);o.stop(i+.5)});window.TOCOU=(window.TOCOU||0)+1}
const quem=v=>[v.nome,v.empresa].filter(Boolean).join(', ')||(v.link?`Link de ${v.link}`:`Visitante ${v.visitante.slice(0,4).toUpperCase()}`);
async function notifica(l){
  novas+=l.length;selo();const o=opc();if(!o.aviso)return;
  const t=l.length>1?`${l.length} novas visitas no portfólio`:`Nova visita: ${quem(l[0])}`,d=l.length>1?l.map(quem).slice(0,4).join('; '):[l[0].aparelho,l[0].origem&&'veio de '+l[0].origem].filter(Boolean).join(', ');
  aviso(`${t}. ${d}`);if(o.som)toca();
  if('Notification'in window&&Notification.permission==='granted')try{const r=await navigator.serviceWorker?.getRegistration();const n={body:d,icon:'icone.svg',tag:'visita',silent:!o.som};r?r.showNotification(t,n):new Notification(t,n)}catch{}
}
function selo(){const b=document.querySelector('[data-aba=t-visitas]');b.textContent=novas&&$('t-visitas').hidden?`Visitas (${novas})`:'Visitas';document.title=(novas&&($('t-visitas').hidden||document.hidden)?`(${novas}) `:'')+'Painel do portfólio – SAMIDIGII'}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!$('t-visitas').hidden)novas=0;selo();busca()}});

// ---------- buscar ----------
async function busca(mostraErro){
  if(buscando||!conf().url||!pega('sam-vk'))return;buscando=true;
  try{
    const r=await pede({a:'listar',desde:desde?desde-5000:0}),n=[];
    for(const v of r.visitas){const a=V.get(v.sessao);if(!a&&!primeira)n.push(v);V.set(v.sessao,v)}
    desde=r.agora;noServidor=r.agora-Date.now();primeira=false;$('v-email').checked=r.email;$('v-falha').hidden=true;
    if(n.length)notifica(n);if(!$('t-visitas').hidden)desenha();
  }catch(e){$('v-falha').hidden=false;$('v-falha').textContent=e.message;if(mostraErro)throw e}finally{buscando=false}
}
function vigia(){clearInterval(relogio);if(conf().url&&pega('sam-vk')){busca();relogio=setInterval(busca,20000)}}

// ---------- mostrar ----------
const dois=n=>String(n).padStart(2,'0');
const quando=t=>{const d=new Date(t);return`${dois(d.getDate())}/${dois(d.getMonth()+1)}/${d.getFullYear()} às ${dois(d.getHours())}:${dois(d.getMinutes())}:${dois(d.getSeconds())}`};
const tempo=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return[h&&h+' h',(h||m)&&m+' min',s%60+' s'].filter(Boolean).join(' ')};
const dia=(n=0)=>{const d=new Date();return+new Date(d.getFullYear(),d.getMonth(),d.getDate()-n)};
const inicio=()=>({h:dia(),7:dia(6),30:dia(29),a:+new Date(new Date().getFullYear(),0,1),t:0})[per];
function baldes(l){
  const M=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],b=[];
  if(per==='h')for(let h=0;h<24;h++)b.push([h+'h',`${h}h às ${h}h59`,d=>d.getHours()===h]);
  else if(per==='a')M.forEach((m,i)=>b.push([m,m+' de '+new Date().getFullYear(),d=>d.getMonth()===i]));
  else if(per==='t'){const y=new Date().getFullYear(),a=Math.min(y-3,...l.map(v=>new Date(v.inicio).getFullYear()));for(let i=a;i<=y;i++)b.push([''+i,''+i,d=>d.getFullYear()===i])}
  else for(let i=+per-1;i>=0;i--){const d=new Date(dia(i)),s=d.toDateString(),x=dois(d.getDate())+'/'+dois(d.getMonth()+1);b.push([x,x,e=>e.toDateString()===s])}
  return b.map(([c,n,f])=>[c,n,l.filter(v=>f(new Date(v.inicio))).length]);
}
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
function desenha(){
  const ok=!!conf().url&&!!pega('sam-vk');$('v-dados').hidden=!ok;$('v-liga').open=!ok;$('v-tit').textContent=ok?'Ligação com a planilha':'Ligar a contagem de visitas';if(!ok)return;
  const T=[...V.values()].sort((a,b)=>b.inicio-a.inicio),des=t=>T.filter(v=>v.inicio>=t).length,ag=Date.now()+noServidor;
  $('v-num').replaceChildren(...[['No site agora',T.filter(v=>v.ultimo>ag-95000).length],['Hoje',des(dia())],['Últimos 7 dias',des(dia(6))],['Este ano',des(+new Date(new Date().getFullYear(),0,1))],['Desde o início',T.length]].map(([t,n])=>el('div',{},el('span',{textContent:t}),el('b',{textContent:n.toLocaleString('pt-BR')}))));
  document.querySelectorAll('#v-per button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===per));
  let l=T.filter(v=>v.inicio>=inicio());const pes=new Set(l.map(v=>v.visitante)).size,id=l.filter(v=>v.nome||v.empresa).length,med=l.length?l.reduce((s,v)=>s+ +v.segundos,0)/l.length:0;
  $('v-res').textContent=l.length?`${plural(l.length,'visita','visitas')} de ${plural(pes,'visitante','visitantes')}, ${plural(id,'identificada','identificadas')}. Tempo médio no site: ${tempo(med)}.`:'Nenhuma visita neste período.';
  const b=baldes(l),mx=Math.max(1,...b.map(x=>x[2])),pula=Math.ceil(b.length/(innerWidth<700?6:12)),pico=b.findIndex(x=>x[2]===mx);
  $('v-graf').replaceChildren(...b.map(([c,n,q],i)=>{const e=el('div',{className:'col',tabIndex:0},el('i',{textContent:q&&(b.length<=12||i===pico)?q:''}),el('u'),el('small',{textContent:i%pula?'':c}));e.children[1].style.height=q?Math.max(2,q/mx*100)*1.3+'px':'0';e.dataset.d=`${n}: ${plural(q,'visita','visitas')}`;e.setAttribute('aria-label',e.dataset.d);return e}));
  if($('v-so').checked)l=l.filter(v=>v.nome||v.empresa||v.link);
  $('v-lista').replaceChildren(...l.slice(0,mostra).map(v=>{
    const vz=T.filter(x=>x.visitante===v.visitante).length,x=el('button',{type:'button',className:'bt perigo p',textContent:'Excluir'});let c=0;
    x.onclick=()=>{if(!c++){x.textContent='Confirmar?';setTimeout(()=>{c=0;x.textContent='Excluir'},4000);return}fazendo('Excluindo a visita…',async()=>{await pede({a:'apagar',sessao:v.sessao});V.delete(v.sessao);desenha();aviso('Visita excluída da planilha.')})};
    return el('li',{},el('div',{},el('b',{textContent:quem(v)}),el('small',{textContent:[v.link&&(v.nome||v.empresa)&&'pelo link de '+v.link,vz>1&&vz+' visitas deste navegador',v.ultimo>ag-95000&&'no site agora'].filter(Boolean).join(', ')})),
      el('div',{},el('span',{textContent:quando(v.inicio)}),el('small',{textContent:'Ficou '+tempo(v.segundos)})),
      el('div',{},el('span',{textContent:v.paginas}),el('small',{textContent:[v.aparelho,v.navegador,v.origem?'veio de '+v.origem:'acesso direto',v.fuso.split('/').pop().replace(/_/g,' ')&&'fuso de '+v.fuso.split('/').pop().replace(/_/g,' ')].filter(Boolean).join(', ')})),x)}));
  $('v-mais').hidden=l.length<=mostra;
}
document.querySelectorAll('#v-per button').forEach(b=>b.onclick=()=>{per=b.dataset.p;mostra=20;desenha()});
$('v-so').onchange=desenha;$('v-mais').onclick=()=>{mostra+=50;desenha()};
const dica=e=>{const c=e.target.closest?.('.col');$('v-dica').textContent=c?c.dataset.d:'Passe o mouse ou toque em uma barra para ver o número.'};
for(const t of['pointerover','focusin','pointerleave'])$('v-graf').addEventListener(t,dica);
$('v-csv').onclick=()=>{
  const q=x=>{x=String(x??'');if(/^[=+\-@]/.test(x))x="'"+x;return'"'+x.replace(/"/g,'""')+'"'},c=[['Quem','Nome','Empresa','Início','Tempo (s)','Páginas','Aparelho','Navegador','Veio de','Link','Fuso'],...[...V.values()].filter(v=>v.inicio>=inicio()).sort((a,b)=>b.inicio-a.inicio).map(v=>[quem(v),v.nome,v.empresa,quando(v.inicio),v.segundos,v.paginas,v.aparelho,v.navegador,v.origem,v.link,v.fuso])];
  const a=el('a',{href:URL.createObjectURL(new Blob(['\ufeff'+c.map(l=>l.map(q).join(';')).join('\r\n')],{type:'text/csv'})),download:'visitas.csv'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};

// ---------- opções ----------
async function permissao(){if(!('Notification'in window))return;if(Notification.permission==='default')await Notification.requestPermission();try{await navigator.serviceWorker?.register('sw.js')}catch{}}
function opcoes(){const o=opc();$('v-aviso').checked=o.aviso;$('v-som').checked=o.som;$('v-som').disabled=!o.aviso;$('v-convite').checked=conf().convite!==false;
  $('v-perm').textContent=!o.aviso?'Avisos desligados.':!('Notification'in window)?'Este navegador só mostra o aviso dentro do painel.':Notification.permission==='granted'?'O aviso também aparece na tela do aparelho enquanto o painel estiver aberto.':Notification.permission==='denied'?'O navegador bloqueou as notificações deste site. O aviso aparece só dentro do painel.':'Desligue e ligue o aviso para permitir a notificação na tela do aparelho.'}
$('v-aviso').onchange=async e=>{salvaOpc({aviso:e.target.checked});if(e.target.checked)await permissao();opcoes()};
$('v-som').onchange=e=>{salvaOpc({som:e.target.checked});if(e.target.checked){audio();setTimeout(toca,150)}};
$('v-teste').onclick=()=>{audio();setTimeout(toca,150)};
$('v-email').onchange=e=>{const l=e.target.checked;fazendo('Salvando…',async()=>{try{await pede({a:'email',ligado:l});aviso(l?'Aviso por e-mail ligado: no máximo um a cada 10 minutos.':'Aviso por e-mail desligado.')}catch(x){e.target.checked=!l;throw x}})};
$('v-convite').onchange=e=>{const c=e.target.checked;fazendo('Salvando…',async()=>{await gravar('Muda o convite de identificação',[],d=>{d.visitas={...d.visitas,convite:c}});aviso('Salvo. Publicando no site, aguarde cerca de 1 minuto…',false,true)})};
const base=()=>location.href.replace(/painel\.html.*$/,'');
$('v-empresa').oninput=()=>{const n=$('v-empresa').value.trim();$('v-url').value=n?base()+'?de='+encodeURIComponent(n)+'#portfolio':''};
const copia=async(t,m)=>{try{await navigator.clipboard.writeText(t);aviso(m)}catch{aviso('O navegador não deixou copiar. Selecione o texto e use Ctrl + C.',true)}};
$('v-copia').onclick=()=>{if($('v-url').value)copia($('v-url').value,'Link copiado. Envie só para essa empresa.');else{$('v-empresa').focus();aviso('Escreva o nome da empresa primeiro.',true)}};
$('v-codigo').onclick=()=>fazendo('Copiando…',async()=>{const r=await fetch('visitas-codigo.txt',{cache:'no-store'});if(!r.ok)throw new Error('Não encontrei o arquivo visitas-codigo.txt no site.');await copia(await r.text(),'Código copiado. Cole no Apps Script.')});
$('v-form').onsubmit=e=>{e.preventDefault();const u=$('v-end').value.trim(),c=$('v-chave').value.trim();
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)){aviso('O endereço precisa começar com https://script.google.com/macros/s/ e terminar em /exec.',true);return}
  fazendo('Testando a ligação…',async()=>{await pede({a:'listar',desde:Date.now()*2},u,c);const lem=!!localStorage.getItem('sam-chave');poe(sessionStorage,'sam-vk',c);poe(localStorage,'sam-vk',lem?c:null);
    if(conf().url!==u)await gravar('Liga a contagem de visitas',[],d=>{d.visitas={convite:true,...d.visitas,url:u}});
    $('v-chave').value='';V=new Map();desde=0;primeira=true;await busca(true);vigia();desenha();opcoes();aviso('Contagem ligada. As visitas começam a aparecer cerca de 1 minuto depois da publicação.',false,true)})};
window.VISITAS={abrir(){novas=0;selo();$('v-end').value=conf().url||'';opcoes();desenha();busca()}};
addEventListener('entrou',vigia);
}
