/* MkonPay · idiomas (site e app)
   PT-PT por defeito; EN e ES já traduzidos; qualquer outro idioma é reconhecido e traduzido com IA e fica guardado.
   Os dados das pessoas (nomes, notas, empresa…) e os números nunca vão para o tradutor: são trocados por {0}, {1}… e repostos depois. */
(function(){
  if(window.MKI18N) return;   // já carregado nesta página
  const TR_URL='https://wgvxcbfnqzhzjwecoqvg.supabase.co/functions/v1/traduzir-mkonpay';
  const ATRS=['placeholder','title','aria-label','alt'];
  const LETRA=/[A-Za-zÀ-ÿ]/;
  const NUM=/\d+(?:[.,:\/]\d+)*/g;
  const ORIG=new WeakMap(), FEITO=new WeakMap(), ATR=new WeakMap(), DIC={}, TENT={}, PEND={};
  const CFG={ignorar:null, dadosUtilizador:null, espera:150};
  const BASE={pt:'PT',en:'GB',es:'ES'};
  const bandeiraImg=p=>{ p=String(p||'').toUpperCase(); return /^[A-Z]{2}$/.test(p)?`<img class="mki-band" src="https://flagcdn.com/w40/${p.toLowerCase()}.png" alt="" width="20" height="15" loading="lazy">`:'<span class="mki-band-g">🌍</span>'; };
  const bandeira=p=>{ p=String(p||'').toUpperCase(); return /^[A-Z]{2}$/.test(p)?String.fromCodePoint(...[...p].map(c=>0x1F1E6+c.charCodeAt(0)-65)):'🌍'; };
  let IDIOMA={code:'pt',nome:'Português',pais:'PT'}, aplicar=false, T=null, aviso=null, pedido=0, uCache=null, uT=0;
  window.IDIOMA=IDIOMA;

  /* ---------- moldes: tira dados pessoais e números ---------- */
  function dadosUt(){
    if(uCache&&Date.now()-uT<1500) return uCache;
    let l=[]; try{ l=(CFG.dadosUtilizador?CFG.dadosUtilizador():[])||[]; }catch(e){}
    uCache=[...new Set(l.filter(s=>typeof s==='string').map(s=>s.trim()).filter(s=>s.length>=2&&s.length<=300))].sort((a,b)=>b.length-a.length);
    uT=Date.now(); return uCache;
  }
  const letras=(n,base)=>{ let s=''; do{ s=String.fromCharCode(base+n%26)+s; n=Math.floor(n/26)-1; }while(n>=0); return s; };
  function molde(txt){
    const vals=[]; let m=txt;
    dadosUt().forEach(u=>{ if(m.includes(u)){ const k=letras(vals.length,65); m=m.split(u).join('\uE000'+k+'\uE001'); vals.push({k,v:u}); } });
    const nums=[]; m=m.replace(NUM,x=>{ nums.push(x); return '\uE002'+letras(nums.length-1,97)+'\uE003'; });
    const ordem=[]; m=m.replace(/\uE000([A-Z]+)\uE001|\uE002([a-z]+)\uE003/g,(x,a,b)=>{ ordem.push(a?vals.find(z=>z.k===a).v:nums[nums.findIndex((_,i)=>letras(i,97)===b)]); return '{'+(ordem.length-1)+'}'; });
    return {m,vals:ordem};
  }
  function repor(t,vals){ let ok=true; const r=t.replace(/\{(\d+)\}/g,(x,i)=>{ if(vals[+i]===undefined){ ok=false; return x; } return vals[+i]; }); return ok&&vals.every((v,i)=>t.includes('{'+i+'}'))?r:null; }
  function temTexto(m){ return /[A-Za-zÀ-ÿ]{2}/.test(m.replace(/\{\d+\}/g,'')); }

  /* ---------- recolher e aplicar ---------- */
  function ignora(el){
    for(let e=el;e&&e!==document.documentElement;e=e.parentElement){
      if(e.nodeType!==1) continue;
      const t=e.tagName; if(t==='SCRIPT'||t==='STYLE'||t==='NOSCRIPT'||t==='svg'||t==='SVG'||t==='TEXTAREA'||t==='CODE'||t==='PRE') return true;
      if(e.hasAttribute('data-notr')||e.isContentEditable) return true;
      if(CFG.ignorar&&CFG.ignorar(e)) return true;
    }
    return false;
  }
  function recolher(){
    const textos=[], atrs=[];
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>{ if(!LETRA.test(n.data)||n.data.trim().length<2) return NodeFilter.FILTER_REJECT; return ignora(n.parentElement)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT; }});
    for(let n;(n=w.nextNode());){ if(!ORIG.has(n)||(n.data!==FEITO.get(n)&&n.data!==ORIG.get(n))) ORIG.set(n,n.data); textos.push(n); }
    document.querySelectorAll('['+ATRS.join('],[')+']').forEach(el=>{ if(ignora(el)) return;
      let m=ATR.get(el); if(!m){ m={}; ATR.set(el,m); }
      ATRS.forEach(a=>{ const v=el.getAttribute(a); if(v==null||!LETRA.test(v)) return; if(!m[a]||(v!==m[a].tr&&v!==m[a].pt)) m[a]={pt:v,tr:null}; atrs.push([el,a]); }); });
    return {textos,atrs};
  }
  function traduzirTexto(pt,D,falta){
    const nu=pt.trim(); if(!nu) return null;
    const {m,vals}=molde(nu); if(!temTexto(m)) return null;
    const t=D[m]; if(!t){ falta.add(m); return null; }
    const r=repor(t,vals); return r==null?null:pt.replace(nu,r);
  }
  function aplicarTudo(code){
    const {textos,atrs}=recolher(), D=DIC[code]||{}, falta=new Set();
    aplicar=true;
    textos.forEach(n=>{ const pt=ORIG.get(n);
      if(code==='pt'){ if(n.data!==pt) n.data=pt; FEITO.delete(n); return; }
      const novo=traduzirTexto(pt,D,falta); if(novo!=null){ if(n.data!==novo) n.data=novo; FEITO.set(n,novo); } else { if(n.data!==pt) n.data=pt; FEITO.delete(n); } });   // ainda sem tradução: mostra o original, nunca o idioma anterior
    atrs.forEach(([el,a])=>{ const m=ATR.get(el)[a];
      if(code==='pt'){ if(el.getAttribute(a)!==m.pt) el.setAttribute(a,m.pt); m.tr=null; return; }
      const novo=traduzirTexto(m.pt,D,falta); if(novo!=null){ el.setAttribute(a,novo); m.tr=novo; } else if(el.getAttribute(a)!==m.pt){ el.setAttribute(a,m.pt); m.tr=null; } });
    setTimeout(()=>{ aplicar=false; },0);
    return [...falta];
  }
  function mostrarAviso(on,txt){
    if(on&&!aviso){ aviso=document.createElement('div'); aviso.className='mki-aviso'; aviso.setAttribute('data-notr',''); aviso.setAttribute('role','status'); document.body.appendChild(aviso); }
    if(aviso){ if(on) aviso.textContent=txt||'🌐 …'; else { aviso.remove(); aviso=null; } }
  }
  async function carregarDic(code){
    if(DIC[code]) return;
    try{ DIC[code]=JSON.parse(localStorage.getItem('mk_tr_'+code)||'{}'); }catch(e){ DIC[code]={}; }
    try{ const r=await fetch(TR_URL+'?lang='+encodeURIComponent(code)); if(r.ok) Object.assign(DIC[code],await r.json()); }catch(e){}
  }
  function guardar(code){ try{ localStorage.setItem('mk_tr_'+code,JSON.stringify(DIC[code])); }catch(e){} }
  async function traduzirPagina(code){
    const meu=++pedido;
    if(code==='pt'){ aplicarTudo('pt'); mostrarAviso(false); clearTimeout(T); setTimeout(()=>{ if(IDIOMA.code==='pt') aplicarTudo('pt'); },400); return; }
    await carregarDic(code); if(meu!==pedido||IDIOMA.code!==code) return;
    const P=PEND[code]||(PEND[code]=new Set());
    const falta=aplicarTudo(code).filter(t=>!P.has(t));       // o que já está a ser traduzido não se pede outra vez
    if(!falta.length){ if(!P.size) mostrarAviso(false); return; }
    falta.forEach(t=>P.add(t));
    mostrarAviso(true,'🌐 '+IDIOMA.nome+'…');
    const lotes=[]; for(let i=0;i<falta.length;i+=120) lotes.push(falta.slice(i,i+120));
    let semResposta=0;
    await Promise.all(lotes.map(async l=>{ try{
      const r=await fetch(TR_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang:code,texts:l})}); const d=await r.json();
      (d.out||[]).forEach((t,i)=>{ if(t) DIC[code][l[i]]=t; else semResposta++; });
    }catch(e){ semResposta+=l.length; } finally{ l.forEach(t=>P.delete(t)); }
      if(IDIOMA.code===code) aplicarTudo(code);                  // aplica logo o que chegou, mesmo que outro pedido tenha começado
    }));
    guardar(code);
    if(IDIOMA.code!==code){ if(IDIOMA.code==='pt'||!(PEND[IDIOMA.code]||new Set()).size) mostrarAviso(false); return; }
    aplicarTudo(code); if(!P.size) mostrarAviso(false);
    // o serviço gratuito tem limite por minuto: o que faltar volta a ser pedido sozinho, com intervalos
    if(semResposta&&(TENT[code]=(TENT[code]||0)+1)<=4) setTimeout(()=>{ if(IDIOMA.code===code) traduzirPagina(code); },8000*TENT[code]);
  }
  // janelas de confirmação do navegador também traduzidas (com o que já está guardado)
  function traduzirFrase(txt){
    if(IDIOMA.code==='pt'||typeof txt!=='string') return txt;
    const D=DIC[IDIOMA.code]||{}, falta=new Set();
    const out=txt.split('\n').map(l=>traduzirTexto(l,D,falta)||l).join('\n');
    if(falta.size) fetch(TR_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang:IDIOMA.code,texts:[...falta]})}).then(r=>r.json()).then(d=>{ const l=[...falta]; (d.out||[]).forEach((t,i)=>{ if(t) D[l[i]]=t; }); guardar(IDIOMA.code); }).catch(()=>{});
    return out;
  }
  // traduz uma frase já, à espera da resposta (ex.: boas-vindas do assistente)
  async function traduzirAgora(txt,code){
    code=code||IDIOMA.code; if(code==='pt') return txt;
    await carregarDic(code); const D=DIC[code]; const falta=new Set();
    let r=traduzirTexto(txt,D,falta); if(r!=null) return r;
    try{ const l=[...falta]; const x=await fetch(TR_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang:code,texts:l})}); const d=await x.json();
      (d.out||[]).forEach((t,i)=>{ if(t) D[l[i]]=t; }); guardar(code); }catch(e){}
    r=traduzirTexto(txt,D,new Set()); return r!=null?r:txt;
  }
  ['alert','confirm','prompt'].forEach(f=>{ const o=window[f]; if(!o) return; window[f]=function(m,...r){ return o.call(window,traduzirFrase(m),...r); }; });

  /* ---------- seletor ---------- */
  const CSS=`.mki{position:relative;display:inline-block}
.mki-bt{display:inline-flex;align-items:center;gap:5px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff;border-radius:10px;padding:7px 10px;font:inherit;font-size:14px;line-height:1;cursor:pointer;min-height:0;width:auto;margin:0}
.mki-bt b{font-size:12.5px;letter-spacing:.04em}
.mki.claro .mki-bt{border-color:#d9c27a;background:#fff;color:#5b4300}
.mki-menu,.mki-menu *{box-sizing:border-box}
.mki-menu{position:absolute;right:0;top:calc(100% + 8px);width:290px;display:grid;grid-template-columns:minmax(0,1fr);gap:2px;background:#fff;border-radius:16px;box-shadow:0 18px 40px rgba(8,25,50,.3);padding:8px;z-index:400;text-align:left}
.mki-menu[hidden]{display:none !important}
.mki-menu button.mki-op{display:block;width:100%;max-width:100%;margin:0;text-align:left;border:0;background:none;padding:10px 12px;border-radius:10px;font:inherit;font-size:14.5px;font-weight:500;color:#13253b;cursor:pointer;min-height:0;box-shadow:none}
.mki-menu button.mki-op:hover,.mki-menu button.mki-op.on{background:#e8f1fc}.mki-menu button.mki-op.on{font-weight:700}
.mki-linha{display:flex;align-items:center;gap:4px}.mki-linha .mki-op{flex:1;min-width:0}
.mki-menu button.mki-x{flex:none;width:30px;height:30px;border:0;border-radius:8px;background:none;color:#8a97a8;font-size:14px;cursor:pointer;margin:0;padding:0;min-height:0}
.mki-menu button.mki-x:hover{background:#fdecec;color:#c62828}
.mki-form{border-top:1px solid #e3eaf3;margin:4px 0 0;padding:10px 6px 4px;display:grid;gap:6px}
.mki-form label{font-size:13px;font-weight:800;color:#13253b;line-height:1.3}.mki-form label em,.mki-dica em{font-style:normal;font-weight:600;color:#5a6f88}
.mki-dica{margin:0;font-size:12px;line-height:1.4;color:#33475e}
.mki-flag{display:inline-flex;line-height:1}
.mki img.mki-band{display:inline-block;max-width:none}
.mki-band{width:20px;height:15px;border-radius:3px;object-fit:cover;box-shadow:0 0 0 1px rgba(0,0,0,.12);vertical-align:-2px;margin-right:4px}.mki-bt .mki-band{margin:0}
.mki-band-g{font-size:15px;margin-right:4px}
.mki-form span{display:flex;gap:6px}
.mki-form input{flex:1 1 0;width:0;min-width:0;padding:9px 10px;border:1px solid #cfdbe9;border-radius:10px;font:inherit;font-size:14px;background:#fff;color:#13253b;margin:0;min-height:0}
.mki-form button{flex:none;width:44px;border:0;border-radius:10px;background:#2f6db5;color:#fff;font-weight:800;padding:0;margin:0;cursor:pointer;min-height:38px}
.mki-msg{font-size:12px;color:#5a6f88;min-height:14px}
.mki-aviso{position:fixed;right:16px;bottom:96px;z-index:500;background:#0e2a4a;color:#fff;padding:10px 14px;border-radius:12px;font-size:14px;box-shadow:0 10px 24px rgba(0,0,0,.25)}
@media (max-width:720px){.mki-menu{position:fixed;left:12px;right:12px;top:64px;width:auto}}`;
  const seletores=[];
  function montar(el,tema){
    if(!el) return;
    if(!document.getElementById('mki-css')){ const s=document.createElement('style'); s.id='mki-css'; s.textContent=CSS; document.head.appendChild(s); }
    el.classList.add('mki'); if(tema==='claro') el.classList.add('claro'); el.setAttribute('data-notr','');
    el.innerHTML=`<button type="button" class="mki-bt" aria-haspopup="true" aria-expanded="false" aria-label="Idioma · Language"><span class="mki-flag" aria-hidden="true"></span> <b></b></button>
      <div class="mki-menu" hidden>
        <button type="button" class="mki-op" data-lang="pt" data-nome="Português" data-pais="PT"><img class="mki-band" src="https://flagcdn.com/w40/pt.png" alt="" width="20" height="15"> Português (Portugal)</button>
        <button type="button" class="mki-op" data-lang="en" data-nome="English" data-pais="GB"><img class="mki-band" src="https://flagcdn.com/w40/gb.png" alt="" width="20" height="15"> English</button>
        <button type="button" class="mki-op" data-lang="es" data-nome="Español" data-pais="ES"><img class="mki-band" src="https://flagcdn.com/w40/es.png" alt="" width="20" height="15"> Español</button>
        <div class="mki-outros"></div>
        <form class="mki-form"><label>🌍 Não encontra o seu idioma?<br><em>Can't find your language?</em></label>
          <p class="mki-dica">Escreva o nome do seu idioma, na sua língua ou em português, e toque em →. O site, a app e o assistente passam a falar consigo nessa língua.<br><em>Type your language in your own words and tap →. The site, the app and the assistant will switch to it.</em></p>
          <span><input maxlength="40" autocomplete="off" placeholder="Français, Deutsch, 中文…" aria-label="O seu idioma · Your language"><button type="submit" aria-label="Traduzir · Translate">→</button></span>
          <small class="mki-msg"></small></form>
      </div>`;
    const bt=el.querySelector('.mki-bt'), menu=el.querySelector('.mki-menu');
    const fechar=()=>{ menu.hidden=true; bt.setAttribute('aria-expanded','false'); };
    bt.addEventListener('click',e=>{ e.preventDefault(); e.stopPropagation(); menu.hidden=!menu.hidden; bt.setAttribute('aria-expanded',String(!menu.hidden)); desenhar(); });
    document.addEventListener('click',e=>{ if(!menu.hidden&&!el.contains(e.target)) fechar(); });
    addEventListener('keydown',e=>{ if(e.key==='Escape'&&!menu.hidden){ fechar(); bt.focus(); } });
    menu.addEventListener('click',e=>{
      const x=e.target.closest('[data-rm]');
      if(x){ e.preventDefault(); e.stopPropagation(); const c=x.dataset.rm; let o=[]; try{ o=JSON.parse(localStorage.getItem('mk_idiomas')||'[]'); }catch(y){}
        try{ localStorage.setItem('mk_idiomas',JSON.stringify(o.filter(z=>z.code!==c))); localStorage.removeItem('mk_tr_'+c); }catch(y){} delete DIC[c];
        if(IDIOMA.code===c) escolher('pt','Português',false,'PT'); else desenhar(); return; }
      const b=e.target.closest('[data-lang]'); if(!b) return; e.preventDefault(); e.stopPropagation(); fechar(); escolher(b.dataset.lang,b.dataset.nome,false,b.dataset.pais,true); });
    menu.querySelector('form').addEventListener('submit',async e=>{
      e.preventDefault(); e.stopPropagation(); const inp=menu.querySelector('input'), msg=menu.querySelector('.mki-msg'), nome=inp.value.trim();
      if(!nome){ msg.textContent='✍️ Escreva um idioma · Type a language'; inp.focus(); return; }
      msg.textContent='🌐 …';
      try{ const r=await fetch(TR_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'idioma',nome})}); const d=await r.json();
        if(!d.ok){ msg.textContent='⚠️ Idioma não reconhecido · Language not recognised'; return; }
        if(!['pt','en','es'].includes(d.code)){ let o=[]; try{ o=JSON.parse(localStorage.getItem('mk_idiomas')||'[]'); }catch(x){} o=[{code:d.code,nome:d.nome,pais:d.pais},...o.filter(x=>x.code!==d.code)].slice(0,4); try{ localStorage.setItem('mk_idiomas',JSON.stringify(o)); }catch(x){} }
        inp.value=''; msg.textContent=''; fechar(); escolher(d.code,d.nome,d.rtl,d.pais,true);
      }catch(x){ msg.textContent='⚠️ Sem ligação · No connection'; }
    });
    seletores.push(el); desenhar();
  }
  function desenhar(){
    let outros=[]; try{ outros=JSON.parse(localStorage.getItem('mk_idiomas')||'[]'); }catch(e){}
    seletores.forEach(el=>{
      el.querySelector('.mki-bt b').textContent=(IDIOMA.code.split('-')[1]||IDIOMA.code).toUpperCase();
      el.querySelector('.mki-flag').innerHTML=bandeiraImg(IDIOMA.pais||BASE[IDIOMA.code]);
      el.querySelector('.mki-outros').innerHTML=outros.map(o=>{ const c=String(o.code).replace(/[^a-zA-Z0-9-]/g,''), n=String(o.nome).replace(/[<>&"]/g,'');
        return `<div class="mki-linha"><button type="button" class="mki-op" data-lang="${c}" data-nome="${n}" data-pais="${String(o.pais||'').replace(/[^A-Za-z]/g,'')}">${bandeiraImg(o.pais)} ${n}</button><button type="button" class="mki-x" data-rm="${c}" aria-label="Remover ${n} · Remove ${n}" title="Remover · Remove">✕</button></div>`; }).join('');
      el.querySelectorAll('[data-lang]').forEach(b=>b.classList.toggle('on',b.dataset.lang===IDIOMA.code));
    });
  }
  function escolher(code,nome,rtl,pais,explicito){
    const mudou=code!==IDIOMA.code;
    IDIOMA={code,nome:nome||code,rtl:!!rtl,pais:pais||BASE[code]||null}; window.IDIOMA=IDIOMA;
    try{ localStorage.setItem('mk_lang',JSON.stringify(IDIOMA)); }catch(e){}
    document.documentElement.lang=code==='pt'?'pt-PT':code;
    TENT[code]=0; desenhar(); traduzirPagina(code);
    if(explicito&&CFG.aoEscolher) try{ CFG.aoEscolher(IDIOMA,mudou); }catch(e){}
  }
  function init(opts){
    Object.assign(CFG,opts||{});
    const proprio=m=>{ const n=m.target.nodeType===1?m.target:m.target.parentElement; return !n||!!(n.closest&&n.closest('[data-notr]')); };
    new MutationObserver(ms=>{ if(aplicar||IDIOMA.code==='pt'||ms.every(proprio)) return; uCache=null; clearTimeout(T); T=setTimeout(()=>traduzirPagina(IDIOMA.code),CFG.espera); })
      .observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATRS});
    let g=null; try{ g=JSON.parse(localStorage.getItem('mk_lang')||'null'); }catch(e){}
    if(!g){ const n=(navigator.language||'pt').toLowerCase(); if(n.startsWith('en')) g={code:'en',nome:'English'}; else if(n.startsWith('es')) g={code:'es',nome:'Español'}; }
    if(g&&g.code&&g.code!=='pt') escolher(g.code,g.nome,g.rtl,g.pais); else desenhar();
    // outro separador mudou o idioma (ex.: site e app abertos ao mesmo tempo)
    addEventListener('storage',e=>{ if(e.key==='mk_lang'&&e.newValue){ try{ const x=JSON.parse(e.newValue); if(x.code!==IDIOMA.code) escolher(x.code,x.nome,x.rtl,x.pais); }catch(y){} } });
  }
  window.MKI18N={init,montar,escolher,atual:()=>IDIOMA,frase:traduzirFrase,agora:traduzirAgora,bandeira};
})();
