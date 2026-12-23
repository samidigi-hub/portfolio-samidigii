// Conta as visitas do site, sem nome nem endereço IP. O visitante pode se identificar se quiser, ou pedir para não ser contado.
{
const el=(t,p={},...f)=>{const e=Object.assign(document.createElement(t),p);e.append(...f);return e};
const pega=(s,k)=>{try{return s.getItem(k)||''}catch{return''}},poe=(s,k,v)=>{try{v===null?s.removeItem(k):s.setItem(k,v)}catch{}};
const L=(()=>{try{return localStorage}catch{return{getItem(){},setItem(){},removeItem(){}}}})(),T=(()=>{try{return sessionStorage}catch{return L}})();
const id=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
const autor=()=>pega(T,'sam-chave')||pega(L,'sam-chave'),fora=()=>pega(L,'sam-nao')||navigator.globalPrivacyControl||navigator.doNotTrack==='1'||navigator.webdriver;
let url='',seg=0,ligado=false,paginas=[],ultimoEnvio=0,convite=false,perguntou=false;
const UA=navigator.userAgent,robo=/bot|crawl|spider|preview|lighthouse/i.test(UA);
const aparelho=()=>/iPad|Tablet/i.test(UA)?'Tablet':/Mobi|Android|iPhone/i.test(UA)?'Celular':'Computador';
const navegador=()=>/Edg\//.test(UA)?'Edge':/OPR\//.test(UA)?'Opera':/SamsungBrowser/.test(UA)?'Samsung':/Firefox|FxiOS/.test(UA)?'Firefox':/Chrome|CriOS/.test(UA)?'Chrome':/Safari/.test(UA)?'Safari':'Outro';
const de=new URLSearchParams(location.search).get('de');if(de)poe(T,'sam-de',de.slice(0,80));
let origem='';try{const h=document.referrer&&new URL(document.referrer).hostname;origem=h&&h!==location.hostname?h.replace(/^www\./,''):''}catch{}
const NOMES={inicio:'Início',servicos:'Serviços',portfolio:'Portfólio',contato:'Contato'};
const pagina=()=>{const n=NOMES[location.hash.slice(1)]||'Início';if(!paginas.includes(n))paginas.push(n)};
function manda(fim){
  if(!ligado||fora())return;
  let v=pega(L,'sam-v'),s=pega(T,'sam-s');if(!v)poe(L,'sam-v',v=id());if(!s)poe(T,'sam-s',s=id());
  const c=JSON.stringify({a:'visita',sessao:s,visitante:v,segundos:seg,paginas:paginas.join(', '),aparelho:aparelho(),navegador:navegador(),idioma:navigator.language||'',fuso:Intl.DateTimeFormat().resolvedOptions().timeZone||'',origem,link:pega(T,'sam-de'),nome:pega(L,'sam-nome'),empresa:pega(L,'sam-empresa')});
  ultimoEnvio=seg;
  if(fim&&navigator.sendBeacon)navigator.sendBeacon(url,c);else fetch(url,{method:'POST',body:c,mode:'no-cors',keepalive:true}).catch(()=>{});
}
function liga(v){
  convite=!!v.convite;if(ligado||autor()||robo)return;url=v.url;ligado=true;seg=+pega(T,'sam-seg')||0;pagina();
  addEventListener('hashchange',pagina);
  setInterval(()=>{if(document.hidden)return;seg++;poe(T,'sam-seg',seg);
    // Primeiro registro com 3 segundos; depois aos 20 e a cada minuto.
    if(seg===3||seg===20||seg-ultimoEnvio>=60)manda();
    if(seg>=30&&convite&&!perguntou&&!document.querySelector('dialog[open]')&&!fora()&&!pega(L,'sam-nome')&&!pega(L,'sam-empresa')&&!pega(L,'sam-depois')){perguntou=true;pergunta()}},1000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&seg>=3)manda(true)});
}
document.head.append(el('style',{textContent:`#quem{position:fixed;z-index:20;left:16px;bottom:16px;width:min(420px,calc(100% - 32px));background:#fff;color:var(--tinta);border:3px solid var(--tinta);padding:18px;display:grid;gap:12px}#quem b{font-size:18px}#quem p,#priv p,#priv li{font-size:15px}#quem .acoes,#priv .acoes{display:flex;flex-wrap:wrap;gap:10px}#priv{width:min(620px,100% - 24px)}#priv>div{padding:24px;display:grid;gap:14px}#priv ul{margin:0;padding-left:1.1em}.lk{background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer;min-height:44px}`}));
function pergunta(){
  const n=el('input',{id:'q-nome',autocomplete:'name',maxLength:80}),m=el('input',{id:'q-empresa',autocomplete:'organization',maxLength:80});
  const f=el('form',{id:'quem'},el('b',{textContent:'Quer dizer quem está visitando?'}),el('p',{textContent:'É opcional. O Renato vê seu nome e sua empresa junto com esta visita.'}),el('label',{},'Nome',n),el('label',{},'Empresa ou organização',m),
    el('div',{className:'acoes'},el('button',{className:'bt',textContent:'Enviar'}),el('button',{type:'button',className:'bt vazado',textContent:'Agora não',onclick:()=>{poe(L,'sam-depois','1');f.remove()}})),el('button',{type:'button',className:'lk',textContent:'O que este site registra',onclick:priv}));
  f.setAttribute('aria-label','Identificação opcional');
  f.onsubmit=e=>{e.preventDefault();if(!n.value.trim()&&!m.value.trim()){n.focus();return}poe(L,'sam-nome',n.value.trim());poe(L,'sam-empresa',m.value.trim());manda();f.replaceChildren(el('b',{textContent:'Obrigado pela visita!'}));setTimeout(()=>f.remove(),2500)};
  document.body.append(f);
}
function priv(){
  document.getElementById('priv')?.remove();const nao=!!fora();
  const d=el('dialog',{id:'priv'},el('div',{},el('h2',{textContent:'Privacidade'}),el('p',{textContent:'Este site conta as visitas para o autor saber como o portfólio está sendo visto. Ficam registrados:'}),
    el('ul',{},...['Data, hora e tempo de visita','Páginas abertas','Tipo de aparelho, navegador, idioma e fuso horário','Site de onde você veio e o nome do link, se o endereço que você recebeu tiver um','Um código aleatório guardado neste navegador, para não contar a mesma pessoa duas vezes','Seu nome e sua empresa, só se você escrever'].map(t=>el('li',{textContent:t}))),
    el('p',{textContent:'O endereço IP não é registrado. Os dados ficam em uma planilha do autor no Google e não são vendidos nem publicados. Para pedir que apaguem os seus, use a página Contato.'}),
    el('p',{textContent:nao?'Este navegador não está sendo contado.':''}),
    el('div',{className:'acoes'},el('button',{type:'button',className:'bt',textContent:'Fechar',onclick:()=>d.close()}),el('button',{type:'button',className:'bt vazado',textContent:pega(L,'sam-nao')?'Voltar a contar minhas visitas':'Não contar minhas visitas',onclick:()=>{if(pega(L,'sam-nao'))poe(L,'sam-nao',null);else{for(const k of['sam-v','sam-nome','sam-empresa'])poe(L,k,null);poe(L,'sam-nao','1');document.getElementById('quem')?.remove()}d.close();priv()}}))));
  document.body.append(d);d.showModal();
}
addEventListener('dados',e=>{
  const v=e.detail.visitas;if(/[?&]editor\b/.test(location.search)||!v?.url)return;
  if(!document.getElementById('lk-priv')){const b=el('button',{type:'button',className:'lk',id:'lk-priv',textContent:'Privacidade',onclick:priv});document.getElementById('redes').parentNode.append(b)}
  liga(v);
});
}
