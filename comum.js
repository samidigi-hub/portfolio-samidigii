// Regras usadas pelo site e pelo painel.
{
const PAD={azul:'#018BE0',vermelho:'#E0011B',amarelo:'#E0C601',tinta:'#10243A'};
const hex=v=>{const m=String(v??'').trim().match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i);if(!m)return'';const h=m[1].length===3?m[1].replace(/./g,'$&$&'):m[1];return'#'+h.toUpperCase()};
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const contra=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)};
// Cores do site mais a cor da letra que fica legível sobre cada fundo.
const regras=c=>{const r={};for(const k in PAD)r['--'+k]=hex(c?.[k])||PAD[k];for(const k of['azul','vermelho','amarelo'])r['--no-'+k]=contra('#FFFFFF',r['--'+k])>=3?'#FFFFFF':r['--tinta'];return r};
// Versões antigas guardavam os serviços em lista; aqui viram campos simples (s-0-t, s-0-d...).
const textos=t=>{const{servicos,...o}=t||{};(servicos||[]).forEach((s,i)=>{for(const k in s||{})o[`s-${i}-${k}`]??=Array.isArray(s[k])?s[k].join('\n'):s[k]||'-'});return o};
window.COMUM={PAD,hex,contra,regras,textos};
}
