/* MkonPay · Assistente (robô) — site, painel dos assinantes e painel admin
   Uso: <script src="/assets/mk-assistente.js" data-modo="site|app|admin"></script>
   Opções extra em window.MK_ASSISTENTE = { contexto:()=>({...}), onAcao:(acao)=>bool, whats:'351…', rotulo:true } */
(function(){
  if (window.__mkAssistente) return; window.__mkAssistente = true;
  var S = document.currentScript || {}, D = S.dataset || {};
  var CFG = window.MK_ASSISTENTE || {};
  var MODO = D.modo || CFG.modo || 'site';
  var URL_IA = 'https://wgvxcbfnqzhzjwecoqvg.supabase.co/functions/v1/agente-mkonpay';
  var WHATS = CFG.whats || '351965838589';
  var CHAVE = 'mk_ass_' + MODO;
  var reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var BOAS = {
    site: 'Olá! 🤖 Sou o assistente do MkonPay. Em que posso ajudar? Posso explicar a app ou ajudar a escolher o plano certo.',
    app: 'Olá! 🤖 Em que posso ajudar? Pergunte-me como fazer qualquer coisa no MkonPay. Também pode enviar uma fotografia do ecrã ou falar comigo por áudio.',
    admin: 'Olá! 🤖 Em que posso ajudar? Posso explicar a Central de clientes, os planos, os pagamentos ou qualquer parte do sistema.'
  };

  /* ---------- estilos ---------- */
  var css = '\
.mka{--r:#7b5cff;--r2:#9d86ff;--f:#0d0a1f;--f2:#15112e;--l:rgba(255,255,255,.1);--t:#f4f2ff;--s:#aaa4cc;font-family:"Plus Jakarta Sans","Figtree",system-ui,-apple-system,"Segoe UI",sans-serif}\
#mka-pilha{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:9980;display:flex;flex-direction:column;align-items:flex-end;gap:12px}\
#mka-pilha.mka-app{bottom:calc(98px + env(safe-area-inset-bottom))}\
@media (min-width:900px){#mka-pilha.mka-app{bottom:22px}}\
#mka-bt{display:inline-flex;align-items:center;gap:10px;height:64px;padding:0 22px 0 8px;border:0;border-radius:999px;background:#fff;color:#14112b;font-weight:800;font-size:17px;font-family:inherit;cursor:pointer;box-shadow:0 14px 34px rgba(20,10,60,.35),0 0 0 1px rgba(123,92,255,.15);transition:transform .2s}\
#mka-bt:hover{transform:translateY(-2px)}\
#mka-bt:focus-visible{outline:3px solid #9d86ff;outline-offset:3px}\
#mka-bt .mka-rob{width:52px;height:52px}\
#mka-pilha.so-icone #mka-bt{padding:0 6px;width:64px;justify-content:center}\
#mka-pilha.so-icone #mka-bt .mka-rot{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}\
@media (max-width:560px){#mka-bt{padding:0 6px;width:62px;height:62px;justify-content:center}#mka-bt .mka-rot{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}}\
.mka-whats{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:#1fa855;color:#fff;box-shadow:0 10px 26px rgba(0,0,0,.28);text-decoration:none}\
.mka-whats svg{width:30px;height:30px}\
.mka-whats:focus-visible{outline:3px solid #9d86ff;outline-offset:3px}\
.mka-fala{position:absolute;right:6px;bottom:calc(100% + 12px);width:max-content;max-width:260px;padding:12px 16px;border-radius:18px 18px 4px 18px;background:linear-gradient(135deg,#7b5cff,#5b3fe0);color:#fff;border:1px solid rgba(190,175,255,.45);font-weight:700;font-size:15px;line-height:1.35;font-family:inherit;box-shadow:0 14px 34px rgba(80,50,220,.45);opacity:0;transform:translateY(8px) scale(.9);transform-origin:100% 100%;transition:opacity .25s,transform .35s cubic-bezier(.2,1.4,.4,1);pointer-events:none}\
.mka-fala.on{opacity:1;transform:none}\
/* robô */\
.mka-rob{display:block;overflow:visible}\
.mka-rob .mka-olhos{transition:transform .12s ease-out}\
.mka-rob .mka-ol{transform-box:fill-box;transform-origin:center}\
.mka-rob .mka-fz{opacity:0}\
.mka-rob.feliz .mka-ol{opacity:0}.mka-rob.feliz .mka-fz{opacity:1}\
.mka-rob .mka-boca{opacity:0;transform-box:fill-box;transform-origin:center}\
.mka-rob.fala .mka-boca{opacity:1;animation:mkaBoca .28s ease-in-out infinite alternate}\
.mka-rob.feliz .mka-boca{opacity:1}\
.mka-rob .mka-ant{transform-box:fill-box;transform-origin:50% 100%}\
.mka-rob .mka-luz{animation:mkaLuz 2.4s ease-in-out infinite}\
.mka-rob.pisca .mka-ol{animation:mkaPisca .18s ease-in-out}\
.mka-rob.salta{animation:mkaSalta .9s cubic-bezier(.3,1.6,.5,1)}\
.mka-rob.acena{animation:mkaAcena 1.4s ease-in-out}\
.mka-rob.mka-flu{animation:mkaFlutua 3.2s ease-in-out infinite}\
.mka-mao{position:absolute;width:30px;height:33px;transform-origin:50% 95%;opacity:0;pointer-events:none;filter:drop-shadow(0 3px 5px rgba(0,0,0,.35))}\
.mka-mao svg{width:100%;height:100%;display:block}\
.mka-mao.on{opacity:1;animation:mkaMaoE .35s cubic-bezier(.3,1.6,.5,1) both,mkaMao .42s ease-in-out .3s 5 alternate}\
#mka-bt{position:relative}\
#mka-bt .mka-mao{left:-6px;top:-14px}\
.mka-fala.on{animation:mkaPop .45s cubic-bezier(.3,1.6,.5,1)}\
.mka-rob.pirueta{animation:mkaPirueta 1.1s cubic-bezier(.3,1.4,.5,1)}\
.mka-rob.flash .mka-luz{animation:mkaFlash .18s linear 6 alternate}\
.mka-rob.flash .mka-ant{animation:mkaAnt .2s ease-in-out 5 alternate}\
.mka-brilho{position:absolute;left:50%;top:50%;width:7px;height:7px;margin:-3.5px;border-radius:50%;pointer-events:none;animation:mkaBrilho .8s cubic-bezier(.2,.8,.3,1) forwards}\
.mka-brilho.e{border-radius:1px;width:9px;height:9px;margin:-4.5px;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}\
#mka-painel.abre{animation:mkaAbre .6s cubic-bezier(.2,1.35,.4,1) both}\
#mka-painel.abre .mka-topo{animation:mkaDesce .5s .12s cubic-bezier(.2,1.3,.4,1) both}\
#mka-painel.abre form,#mka-painel.abre .mka-form,#mka-painel.abre #mka-form{animation:mkaSobe .5s .25s cubic-bezier(.2,1.3,.4,1) both}\
.mka-onda{position:absolute;inset:-4px;border-radius:20px;border:2px solid #5ee7ff;pointer-events:none;animation:mkaOnda .9s ease-out forwards}\
@keyframes mkaMaoE{from{transform:scale(0) rotate(-40deg)}to{transform:scale(1) rotate(0)}}\
@keyframes mkaPop{0%{transform:translateY(10px) scale(.6)}100%{transform:none}}\
@keyframes mkaPirueta{0%{transform:scale(.6) rotate(-20deg)}35%{transform:translateY(-12px) scale(1.15) rotate(200deg)}65%{transform:translateY(0) scale(.95) rotate(360deg)}85%{transform:translateY(-4px) scale(1.04) rotate(360deg)}100%{transform:rotate(360deg)}}\
@keyframes mkaFlash{from{opacity:1;fill:#5ee7ff}to{opacity:1;fill:#fff}}\
@keyframes mkaAnt{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}\
@keyframes mkaBrilho{0%{transform:translate(0,0) scale(.4);opacity:1}100%{transform:translate(var(--x),var(--y)) scale(1);opacity:0}}\
@keyframes mkaAbre{0%{transform:scale(.3) translateY(60px) rotate(4deg);opacity:0}60%{opacity:1}100%{transform:none;opacity:1}}\
@keyframes mkaDesce{from{transform:translateY(-20px);opacity:0}to{transform:none;opacity:1}}\
@keyframes mkaSobe{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}\
@keyframes mkaOnda{from{transform:scale(.9);opacity:1}to{transform:scale(1.6);opacity:0}}\
@keyframes mkaBoca{to{transform:scaleY(.35)}}\
@keyframes mkaLuz{50%{opacity:.35}}\
@keyframes mkaPisca{50%{transform:scaleY(.1)}}\
@keyframes mkaSalta{30%{transform:translateY(-10px) rotate(-6deg)}60%{transform:translateY(0) rotate(4deg)}80%{transform:translateY(-3px)}}\
@keyframes mkaAcena{20%{transform:rotate(-10deg)}40%{transform:rotate(8deg)}60%{transform:rotate(-6deg)}80%{transform:rotate(3deg) translateY(2px)}}\
@keyframes mkaFlutua{50%{transform:translateY(-3px)}}\
@keyframes mkaMao{from{transform:rotate(-20deg)}to{transform:rotate(25deg)}}\
/* painel */\
#mka-painel{position:fixed;right:18px;bottom:calc(98px + env(safe-area-inset-bottom));z-index:9985;width:min(400px,calc(100vw - 24px));height:min(600px,calc(100vh - 130px));display:flex;flex-direction:column;border-radius:26px;overflow:hidden;background:var(--f);color:var(--t);border:1px solid var(--l);box-shadow:0 30px 80px rgba(10,5,40,.55),0 0 0 1px rgba(123,92,255,.2);transform-origin:100% 100%;transition:transform .35s cubic-bezier(.2,1.2,.4,1),opacity .25s}\
#mka-painel[hidden]{display:flex;transform:scale(.4) translateY(40px);opacity:0;pointer-events:none}\
.mka-app-p#mka-painel{bottom:calc(176px + env(safe-area-inset-bottom))}\
@media (min-width:900px){.mka-app-p#mka-painel{bottom:100px}}\
@media (max-width:560px){#mka-painel{left:10px;right:10px;width:auto;height:min(74vh,calc(100vh - 120px))}}\
.mka-topo{position:relative;display:flex;align-items:center;gap:12px;padding:14px 14px 14px 16px;background:radial-gradient(120% 140% at 10% 0%,rgba(123,92,255,.55),transparent 60%),linear-gradient(135deg,#1b1540,#110d27);border-bottom:1px solid var(--l)}\
.mka-topo .mka-av{position:relative;width:54px;height:54px;flex:none;border-radius:18px;background:rgba(255,255,255,.06);display:grid;place-items:center}\
.mka-topo .mka-av .mka-rob{width:46px;height:46px}\
.mka-topo .mka-av .mka-mao{right:-8px;top:-6px}\
.mka-topo b{display:block;font-size:17px;font-weight:800}\
.mka-topo small{display:flex;align-items:center;gap:6px;color:#c9c1f5;font-size:12.5px}\
.mka-topo small i{width:8px;height:8px;border-radius:50%;background:#3ddc84;box-shadow:0 0 8px #3ddc84}\
.mka-topo .mka-acoes{margin-left:auto;display:flex;gap:6px}\
.mka-topo .mka-acoes a,.mka-topo .mka-acoes button{width:38px;height:38px;border:0;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.1);color:#fff;font-size:18px;cursor:pointer;text-decoration:none}\
.mka-topo .mka-acoes a{background:#1fa855}\
.mka-topo .mka-acoes svg{width:20px;height:20px}\
.mka-topo .mka-acoes button[aria-pressed=true]{background:var(--r)}\
.mka-ola{position:absolute;left:78px;top:calc(100% + 8px);z-index:2;padding:9px 14px;border-radius:4px 16px 16px 16px;background:var(--r);color:#fff;font-weight:700;font-size:14px;box-shadow:0 10px 24px rgba(0,0,0,.35);opacity:0;transform:translateY(-6px);transition:opacity .25s,transform .3s;pointer-events:none}\
.mka-ola.on{opacity:1;transform:none}\
#mka-msgs{flex:1;overflow:auto;padding:18px 14px;display:flex;flex-direction:column;gap:10px;background:linear-gradient(180deg,#0d0a1f,#0a0818)}\
.mka-m{max-width:86%;padding:11px 14px;border-radius:18px;font-size:15px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word;animation:mkaEntra .3s cubic-bezier(.2,1.3,.4,1)}\
.mka-m.eu{align-self:flex-end;background:linear-gradient(135deg,#7b5cff,#6447f0);color:#fff;border-bottom-right-radius:5px}\
.mka-m.ela{align-self:flex-start;background:var(--f2);border:1px solid var(--l);border-bottom-left-radius:5px}\
.mka-m img{display:block;max-width:220px;max-height:220px;border-radius:12px;margin-bottom:6px}\
.mka-m.acao{background:none;border:0;padding:0}\
.mka-m .mka-btn{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:0 16px;border-radius:999px;border:0;background:var(--r);color:#fff;font-weight:800;font-size:14px;font-family:inherit;text-decoration:none;cursor:pointer}\
.mka-m .mka-btn.verde{background:#1fa855}\
@keyframes mkaEntra{from{opacity:0;transform:translateY(8px) scale(.96)}}\
.mka-esc{align-self:flex-start;display:flex;gap:5px;padding:13px 15px;border-radius:18px;background:var(--f2);border:1px solid var(--l)}\
.mka-esc i{width:7px;height:7px;border-radius:50%;background:var(--r2);animation:mkaPula 1s infinite}\
.mka-esc i:nth-child(2){animation-delay:.15s}.mka-esc i:nth-child(3){animation-delay:.3s}\
@keyframes mkaPula{50%{transform:translateY(-5px)}}\
.mka-prev{display:flex;align-items:center;gap:10px;padding:8px 14px 0}\
.mka-prev[hidden]{display:none}\
.mka-prev img{width:52px;height:52px;object-fit:cover;border-radius:10px;border:1px solid var(--l)}\
.mka-prev button{border:0;background:rgba(255,255,255,.1);color:#fff;border-radius:8px;padding:6px 10px;cursor:pointer;font-weight:600;font-size:13px;font-family:inherit}\
.mka-form{display:flex;align-items:center;gap:6px;padding:12px;border-top:1px solid var(--l);background:#0d0a1f}\
.mka-form input[type=text]{flex:1;min-width:0;min-height:46px;border-radius:14px;border:1.5px solid #2a2450;background:#151130;color:#fff;padding:0 12px;font-weight:500;font-size:16px;font-family:inherit}\
.mka-form input[type=text]:focus{outline:none;border-color:var(--r)}\
.mka-ib{flex:none;width:44px;height:46px;border:0;border-radius:14px;display:grid;place-items:center;background:rgba(255,255,255,.08);color:#e9e4ff;cursor:pointer}\
.mka-ib svg{width:22px;height:22px}\
.mka-ib:focus-visible,.mka-env:focus-visible{outline:3px solid #9d86ff;outline-offset:2px}\
.mka-ib.grava{background:#e5484d;color:#fff;animation:mkaGrava 1s ease-in-out infinite}\
@keyframes mkaGrava{50%{box-shadow:0 0 0 6px rgba(229,72,77,.3)}}\
.mka-env{flex:none;height:46px;padding:0 16px;border:0;border-radius:14px;background:var(--r);color:#fff;font-weight:800;font-size:15px;font-family:inherit;cursor:pointer}\
.mka-env[disabled]{opacity:.6}\
.mka-estado{padding:0 14px 8px;font-size:12.5px;color:var(--s);min-height:0}\
.mka-estado:empty{display:none}\
.mka-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}\
@media (prefers-reduced-motion:reduce){.mka-rob,.mka-rob *,.mka-mao,#mka-painel,#mka-painel *,.mka-m,.mka-fala,.mka-brilho,.mka-onda{animation:none !important;transition:none !important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- robô (SVG) ---------- */
  var uid = 0;
  function robo(){
    uid++;
    return '<svg class="mka-rob mka-flu" viewBox="0 0 64 64" aria-hidden="true">'
      + '<defs><linearGradient id="mkaC' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9dcef"/></linearGradient>'
      + '<radialGradient id="mkaV' + uid + '" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#1d2550"/><stop offset="1" stop-color="#070a1f"/></radialGradient>'
      + '<filter id="mkaB' + uid + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'
      + '<g class="mka-ant"><line x1="32" y1="12" x2="32" y2="5" stroke="#b8bdd6" stroke-width="2.4" stroke-linecap="round"/><circle class="mka-luz" cx="32" cy="4.5" r="3.4" fill="#5ee7ff" filter="url(#mkaB' + uid + ')"/></g>'
      + '<rect x="4" y="25" width="7" height="17" rx="3.5" fill="#c7cbe2"/><rect x="53" y="25" width="7" height="17" rx="3.5" fill="#c7cbe2"/>'
      + '<rect x="9" y="11" width="46" height="44" rx="17" fill="url(#mkaC' + uid + ')"/>'
      + '<rect x="14.5" y="20" width="35" height="24" rx="11" fill="url(#mkaV' + uid + ')"/>'
      + '<g class="mka-olhos" filter="url(#mkaB' + uid + ')">'
      +   '<rect class="mka-ol" x="22" y="26" width="6.5" height="9" rx="3.25" fill="#5ee7ff"/><rect class="mka-ol" x="35.5" y="26" width="6.5" height="9" rx="3.25" fill="#5ee7ff"/>'
      +   '<path class="mka-fz" d="M22 32 q3.25 -5 6.5 0 M35.5 32 q3.25 -5 6.5 0" stroke="#5ee7ff" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
      + '</g>'
      + '<path class="mka-boca" d="M28.5 39 q3.5 3 7 0" stroke="#5ee7ff" stroke-width="2" fill="none" stroke-linecap="round"/>'
      + '</svg>';
  }
  function maoRobo(){
    var u = 'm' + Math.random().toString(36).slice(2, 7);
    return '<svg viewBox="0 0 40 44" aria-hidden="true"><defs><linearGradient id="mkaM' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9dcef"/></linearGradient></defs>'
      + '<rect x="9" y="3" width="6.4" height="19" rx="3.2" fill="url(#mkaM' + u + ')" stroke="#b8bdd6" stroke-width=".8"/>'
      + '<rect x="16.8" y="1" width="6.4" height="20" rx="3.2" fill="url(#mkaM' + u + ')" stroke="#b8bdd6" stroke-width=".8"/>'
      + '<rect x="24.6" y="3.5" width="6.4" height="18" rx="3.2" fill="url(#mkaM' + u + ')" stroke="#b8bdd6" stroke-width=".8"/>'
      + '<rect x="1.5" y="17" width="6.2" height="14" rx="3.1" transform="rotate(-32 4.6 24)" fill="url(#mkaM' + u + ')" stroke="#b8bdd6" stroke-width=".8"/>'
      + '<rect x="7" y="15" width="26" height="20" rx="8" fill="url(#mkaM' + u + ')" stroke="#b8bdd6" stroke-width=".8"/>'
      + '<circle cx="12.2" cy="12" r="1.5" fill="#5ee7ff"/><circle cx="20" cy="10.5" r="1.5" fill="#5ee7ff"/><circle cx="27.8" cy="12.5" r="1.5" fill="#5ee7ff"/>'
      + '<circle cx="20" cy="25" r="3.6" fill="#1d2550"/><circle cx="20" cy="25" r="1.9" fill="#5ee7ff"/>'
      + '<rect x="11" y="34" width="18" height="8" rx="3" fill="#3b6dff"/><rect x="11" y="36.6" width="18" height="2" fill="#5ee7ff" opacity=".8"/></svg>';
  }
  var ICON = {
    whats: '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.3.6 4.4 1.7 6.3L3.2 29l7.3-1.9c1.8 1 3.8 1.5 5.5 1.5 7 0 12.7-5.6 12.7-12.6S23 3 16 3zm0 23.1c-1.8 0-3.6-.5-5.1-1.4l-.4-.2-4.3 1.1 1.2-4.2-.2-.4a10.4 10.4 0 0 1-1.6-5.5C5.6 9.9 10.3 5.3 16 5.3s10.4 4.6 10.4 10.3S21.7 26.1 16 26.1zm5.7-7.7c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.5-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.6.3-.5c.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.1 1.4 3.4c.2.2 2.4 3.6 5.7 5 .8.3 1.4.5 1.9.7.8.2 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>',
    clip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M21 12.5l-8.3 8.3a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    parar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>',
    som: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  /* ---------- DOM ---------- */
  var pilha = document.createElement('div'); pilha.id = 'mka-pilha'; pilha.className = 'mka' + (MODO !== 'site' ? ' mka-app so-icone' : '');
  var linkW = function(t){ return 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(t); };
  pilha.innerHTML = (MODO === 'app' ? '<a class="mka-whats" href="' + linkW('Olá! Sou cliente MkonPay e preciso de ajuda.') + '" target="_blank" rel="noopener" aria-label="Falar connosco no WhatsApp">' + ICON.whats + '</a>' : '')
    + '<div style="position:relative"><div class="mka-fala" id="mka-fala" role="status" aria-live="polite"></div>'
    + '<button type="button" id="mka-bt" aria-expanded="false" aria-controls="mka-painel">' + robo() + '<span class="mka-mao" aria-hidden="true">' + maoRobo() + '</span><span class="mka-rot">Assistente</span></button></div>';
  var painel = document.createElement('div'); painel.id = 'mka-painel'; painel.className = 'mka' + (MODO !== 'site' ? ' mka-app-p' : '');
  painel.setAttribute('role', 'dialog'); painel.setAttribute('aria-label', 'Assistente MkonPay'); painel.hidden = true;
  painel.innerHTML = '<div class="mka-topo"><div class="mka-av">' + robo() + '<span class="mka-mao" aria-hidden="true">' + maoRobo() + '</span></div>'
    + '<div><b>Assistente MkonPay</b><small><i></i>Online · responde em segundos</small></div>'
    + '<div class="mka-acoes">' + (MODO === 'app' ? '<a href="' + linkW('Olá! Sou cliente MkonPay e preciso de ajuda.') + '" target="_blank" rel="noopener" aria-label="Falar com uma pessoa no WhatsApp" title="Falar com uma pessoa">' + ICON.whats + '</a>' : '')
    + '<button type="button" id="mka-som" aria-pressed="false" aria-label="Ler as respostas em voz alta" title="Ler as respostas em voz alta">' + ICON.som + '</button>'
    + '<button type="button" id="mka-fechar" aria-label="Fechar o assistente">✕</button></div>'
    + '<div class="mka-ola" id="mka-ola">Olá! Em que posso ajudar? 😊</div></div>'
    + '<div id="mka-msgs" aria-live="polite"></div>'
    + '<div class="mka-prev" id="mka-prev" hidden><img alt="Imagem a enviar"><span style="flex:1;font-size:13px;color:#aaa4cc">Imagem pronta a enviar</span><button type="button" id="mka-tirar">Tirar</button></div>'
    + '<div class="mka-estado" id="mka-estado"></div>'
    + '<form class="mka-form" id="mka-form"><input type="file" id="mka-file" accept="image/*" hidden>'
    + '<button type="button" class="mka-ib" id="mka-clip" aria-label="Enviar uma imagem" title="Enviar uma imagem">' + ICON.clip + '</button>'
    + '<button type="button" class="mka-ib" id="mka-mic" aria-label="Falar por áudio" title="Falar por áudio">' + ICON.mic + '</button>'
    + '<label class="mka-sr" for="mka-txt">Mensagem</label><input type="text" id="mka-txt" autocomplete="off" placeholder="Escreva a sua pergunta…">'
    + '<button type="submit" class="mka-env" id="mka-env">Enviar</button></form>';
  function montar(){ document.body.appendChild(pilha); document.body.appendChild(painel); ligar(); }
  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);

  /* ---------- lógica ---------- */
  var bt, robBt, robTopo, fala, msgs, form, txt, ola, mao, prev, estado, somBt;
  var hist = [], imgDados = null, falar = false, ocupado = false;
  try{ hist = JSON.parse(sessionStorage.getItem(CHAVE) || '[]'); }catch(e){}
  try{ falar = localStorage.getItem('mka_voz') === '1'; }catch(e){}
  var guarda = function(){ try{ sessionStorage.setItem(CHAVE, JSON.stringify(hist.slice(-30))); }catch(e){} };
  var sessao = (function(){ try{ var x = sessionStorage.getItem('mka_s'); if(!x){ x = Math.random().toString(36).slice(2,8).toUpperCase(); sessionStorage.setItem('mka_s', x); } return x; }catch(e){ return ''; } })();

  function classeTemp(el, c, ms){ el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); setTimeout(function(){ el.classList.remove(c); }, ms); }
  var VOZ_URL = '/assets/voz/assistente-', vozAud = null;
  function emPt(){ return !(window.IDIOMA && IDIOMA.code && IDIOMA.code !== 'pt'); }
  function vozRobo(u){ u.pitch = 1.75; u.rate = 1.08; }
  function dizer(nome, texto, rob){
    try{ if (window.speechSynthesis) speechSynthesis.cancel(); if (vozAud){ vozAud.pause(); } }catch(e){}
    var fim = function(){ rob.classList.remove('fala'); };
    if (emPt()){
      vozAud = new Audio(VOZ_URL + nome + '.mp3'); vozAud.volume = .9;
      vozAud.onplaying = function(){ rob.classList.add('fala'); }; vozAud.onended = fim; vozAud.onpause = fim;
      vozAud.play().catch(fim); return;
    }
    if (!window.speechSynthesis) return;
    try{ var u = new SpeechSynthesisUtterance(texto.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')); u.lang = IDIOMA.code; vozRobo(u);
      u.onstart = function(){ rob.classList.add('fala'); }; u.onend = fim; speechSynthesis.speak(u); }catch(e){}
  }
  function brilhos(av){
    if (reduzir) return;
    var cores = ['#5ee7ff', '#9d86ff', '#ffffff', '#7b5cff', '#ffd76a'];
    for (var i = 0; i < 14; i++){
      var b = document.createElement('span'); b.className = 'mka-brilho' + (i % 2 ? ' e' : '');
      var ang = i / 14 * Math.PI * 2 + Math.random() * .4, dist = 34 + Math.random() * 26;
      b.style.setProperty('--x', Math.cos(ang) * dist + 'px'); b.style.setProperty('--y', Math.sin(ang) * dist + 'px');
      b.style.background = cores[i % cores.length]; b.style.animationDelay = (Math.random() * .12) + 's';
      av.appendChild(b); setTimeout(function(x){ return function(){ x.remove(); }; }(b), 1100);
    }
    var o = document.createElement('span'); o.className = 'mka-onda'; av.appendChild(o); setTimeout(function(){ o.remove(); }, 950);
  }
  function falaBalao(texto, ms){ fala.textContent = texto; fala.classList.add('on'); clearTimeout(fala._t); fala._t = setTimeout(function(){ fala.classList.remove('on'); }, ms || 3000); }

  function ligar(){
    bt = document.getElementById('mka-bt'); robBt = bt.querySelector('.mka-rob'); robTopo = painel.querySelector('.mka-av .mka-rob');
    fala = document.getElementById('mka-fala'); msgs = document.getElementById('mka-msgs'); form = document.getElementById('mka-form'); txt = document.getElementById('mka-txt');
    ola = document.getElementById('mka-ola'); mao = painel.querySelector('.mka-mao'); prev = document.getElementById('mka-prev'); estado = document.getElementById('mka-estado'); somBt = document.getElementById('mka-som');
    somBt.setAttribute('aria-pressed', String(falar));

    // olhos seguem o rato (fechado) e piscam
    var olhosBt = robBt.querySelector('.mka-olhos');
    addEventListener('pointermove', function(e){
      if (reduzir || !painel.hidden) return;
      var r = robBt.getBoundingClientRect(), cx = r.left + r.width/2, cy = r.top + r.height/2;
      var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d/220);
      olhosBt.style.transform = 'translate(' + (dx/d*4*k).toFixed(2) + 'px,' + (dy/d*3*k).toFixed(2) + 'px)';
    }, {passive:true});
    if (!reduzir) setInterval(function(){ [robBt, robTopo].forEach(function(r){ classeTemp(r, 'pisca', 200); }); }, 4200);

    bt.addEventListener('click', function(){ painel.hidden ? abrir() : fechar(); });
    document.getElementById('mka-fechar').addEventListener('click', fechar);
    addEventListener('keydown', function(e){ if (e.key === 'Escape' && !painel.hidden) fechar(); });
    somBt.addEventListener('click', function(){ falar = !falar; somBt.setAttribute('aria-pressed', String(falar)); try{ localStorage.setItem('mka_voz', falar ? '1' : '0'); }catch(e){} if (!falar && window.speechSynthesis) speechSynthesis.cancel(); });

    // imagem
    var file = document.getElementById('mka-file');
    document.getElementById('mka-clip').addEventListener('click', function(){ file.click(); });
    file.addEventListener('change', function(){ var f = file.files && file.files[0]; file.value = ''; if (f) reduzirImagem(f); });
    document.getElementById('mka-tirar').addEventListener('click', function(){ imgDados = null; prev.hidden = true; });
    // áudio
    document.getElementById('mka-mic').addEventListener('click', alternarGravacao);
    form.addEventListener('submit', function(e){ e.preventDefault(); enviar(txt.value.trim(), null); });
  }

  function abrir(){
    painel.hidden = false; bt.setAttribute('aria-expanded', 'true'); fala.classList.remove('on');
    // animação de boas-vindas: painel salta, robô dá uma pirueta, antena pisca, brilhos, olhos felizes e acena com a mão de robô
    if (!reduzir){ classeTemp(painel, 'abre', 700); classeTemp(robTopo, 'pirueta', 1100); classeTemp(robTopo, 'flash', 1200);
      robTopo.classList.add('feliz'); setTimeout(function(){ robTopo.classList.remove('feliz'); }, 2400);
      setTimeout(function(){ brilhos(painel.querySelector('.mka-av')); }, 250);
      mao.classList.remove('on'); void mao.offsetWidth; setTimeout(function(){ mao.classList.add('on'); }, 500); setTimeout(function(){ mao.classList.remove('on'); }, 2900); }
    var deNovo = hist.length > 0;
    ola.textContent = deNovo ? 'Olá de novo! Em que posso ajudar? 😊' : 'Olá! Em que posso ajudar? 😊';
    dizer(deNovo ? 'ola2' : 'ola', ola.textContent, robTopo);
    ola.classList.add('on'); clearTimeout(ola._t); ola._t = setTimeout(function(){ ola.classList.remove('on'); }, 2600);
    if (!msgs.childElementCount){
      if (!hist.length){ var esc = digita(); setTimeout(function(){ esc.remove(); bolha('assistant', BOAS[MODO] || BOAS.site); }, reduzir ? 0 : 700); }
      else hist.forEach(function(m){ bolha(m.role, m.text, m.img); });
    }
    setTimeout(function(){ txt.focus(); }, 250);
  }
  function fechar(){
    painel.hidden = true; bt.setAttribute('aria-expanded', 'false'); bt.focus();
    pararGravacao(true);
    // animação de despedida: acena com a mão de robô, olhos felizes, agradece em voz alta
    var maoBt = bt.querySelector('.mka-mao');
    if (!reduzir){ classeTemp(robBt, 'acena', 1400); classeTemp(robBt, 'flash', 1000); robBt.classList.add('feliz'); setTimeout(function(){ robBt.classList.remove('feliz'); }, 3000);
      maoBt.classList.remove('on'); void maoBt.offsetWidth; maoBt.classList.add('on'); setTimeout(function(){ maoBt.classList.remove('on'); }, 2600); }
    falaBalao('Obrigado! Estou sempre à disposição 😊', 3600);
    dizer('obg', 'Obrigado! Estou sempre à disposição', robBt);
  }

  function bolha(role, texto, img){
    var d = document.createElement('div'); d.className = 'mka-m ' + (role === 'user' ? 'eu' : 'ela');
    if (img){ var im = document.createElement('img'); im.src = img; im.alt = 'Imagem enviada'; d.appendChild(im); }
    if (texto) d.appendChild(document.createTextNode(texto));
    if (role !== 'user') d.dataset.tr = '1';
    msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d;
  }
  function bolhaAcao(el){ var d = document.createElement('div'); d.className = 'mka-m acao'; d.appendChild(el); msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; }
  function digita(){ var e = document.createElement('div'); e.className = 'mka-esc'; e.innerHTML = '<i></i><i></i><i></i>'; msgs.appendChild(e); msgs.scrollTop = msgs.scrollHeight; robTopo.classList.add('fala'); return { remove: function(){ e.remove(); robTopo.classList.remove('fala'); } }; }

  function reduzirImagem(f){
    if (!/^image\//.test(f.type)){ estado.textContent = 'Escolha uma imagem (JPG, PNG…).'; return; }
    var r = new FileReader();
    r.onload = function(){ var im = new Image(); im.onload = function(){
      var M = 1280, w = im.width, h = im.height, k = Math.min(1, M/Math.max(w, h));
      var c = document.createElement('canvas'); c.width = Math.round(w*k); c.height = Math.round(h*k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      imgDados = c.toDataURL('image/jpeg', .82); prev.querySelector('img').src = imgDados; prev.hidden = false; estado.textContent = ''; txt.focus();
    }; im.src = r.result; };
    r.readAsDataURL(f);
  }

  /* gravação de áudio → transcrição no servidor */
  var rec = null, pedacos = [], tGrav = null, inicio = 0, cancelar = false;
  function alternarGravacao(){ if (rec) pararGravacao(false); else gravar(); }
  function gravar(){
    if (!navigator.mediaDevices || !window.MediaRecorder){ estado.textContent = 'Este navegador não permite gravar áudio. Escreva a sua pergunta.'; return; }
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
      var tipo = ['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg'].find(function(t){ return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); }) || '';
      rec = new MediaRecorder(stream, tipo ? {mimeType: tipo} : undefined); pedacos = []; cancelar = false;
      rec.ondataavailable = function(e){ if (e.data && e.data.size) pedacos.push(e.data); };
      rec.onstop = function(){ stream.getTracks().forEach(function(t){ t.stop(); }); var blob = new Blob(pedacos, {type: rec.mimeType || 'audio/webm'}); rec = null; clearInterval(tGrav);
        var mic = document.getElementById('mka-mic'); mic.classList.remove('grava'); mic.innerHTML = ICON.mic; mic.setAttribute('aria-label', 'Falar por áudio');
        if (cancelar || blob.size < 1500){ estado.textContent = cancelar ? '' : 'O áudio ficou muito curto. Tente outra vez.'; return; }
        var fr = new FileReader(); fr.onload = function(){ enviar('', {data: String(fr.result).split(',')[1], tipo: blob.type}); }; fr.readAsDataURL(blob); };
      rec.start(); inicio = Date.now();
      var mic = document.getElementById('mka-mic'); mic.classList.add('grava'); mic.innerHTML = ICON.parar; mic.setAttribute('aria-label', 'Parar e enviar o áudio');
      estado.textContent = '🎙️ A gravar… toque em ■ para enviar';
      tGrav = setInterval(function(){ var s = Math.round((Date.now()-inicio)/1000); estado.textContent = '🎙️ A gravar 0:' + String(s).padStart(2,'0') + ' · toque em ■ para enviar'; if (s >= 60) pararGravacao(false); }, 500);
    }).catch(function(){ estado.textContent = 'Sem acesso ao microfone. Autorize o microfone no navegador ou escreva a pergunta.'; });
  }
  function pararGravacao(cancela){ if (rec){ cancelar = !!cancela; try{ rec.stop(); }catch(e){} } }

  function lerVoz(t){
    if (!falar || !window.speechSynthesis) return;
    try{ speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ''));
      u.lang = 'pt-PT'; var v = speechSynthesis.getVoices().find(function(x){ return /pt-PT/i.test(x.lang); }) || speechSynthesis.getVoices().find(function(x){ return /^pt/i.test(x.lang); }); if (v) u.voice = v;
      vozRobo(u); u.onstart = function(){ robTopo.classList.add('fala'); }; u.onend = function(){ robTopo.classList.remove('fala'); };
      speechSynthesis.speak(u); }catch(e){}
  }

  function enviar(texto, audio){
    if (ocupado) return;
    if (!texto && !imgDados && !audio) return;
    var img = imgDados; imgDados = null; prev.hidden = true; txt.value = '';
    var bolhaEu = null;
    if (!audio){ bolhaEu = bolha('user', texto || (img ? '' : ''), img); hist.push({role:'user', text: texto || '(imagem)', img: img && img.length < 180000 ? img : null}); }
    else { bolhaEu = bolha('user', '🎤 …'); estado.textContent = 'A ouvir o seu áudio…'; }
    var esc = digita(); ocupado = true; document.getElementById('mka-env').disabled = true;
    var ctx = {}; try{ ctx = (CFG.contexto && CFG.contexto()) || {}; }catch(e){}
    var corpo = { modo: MODO, sessao: sessao, contexto: ctx,
      messages: hist.filter(function(m){ return m.text; }).map(function(m){ return {role:m.role, text:m.text}; }).slice(-20),
      total_user: hist.filter(function(m){ return m.role === 'user'; }).length + (audio ? 1 : 0),
      idioma: (window.IDIOMA && IDIOMA.code !== 'pt') ? {code: IDIOMA.code, nome: IDIOMA.nome} : null };
    if (img) corpo.imagem = img;
    if (audio) corpo.audio = audio;
    fetch(URL_IA, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(corpo)})
      .then(function(r){ return r.json().then(function(d){ return {ok: r.ok, d: d}; }); })
      .then(function(x){
        esc.remove(); estado.textContent = '';
        if (audio){ if (x.d && x.d.transcricao){ bolhaEu.textContent = '🎤 ' + x.d.transcricao; hist.push({role:'user', text: x.d.transcricao}); } else { bolhaEu.textContent = '🎤 (áudio)'; } }
        if (!x.ok || !x.d.reply) throw new Error();
        hist.push({role:'assistant', text: x.d.reply}); guarda(); bolha('assistant', x.d.reply);
        if (audio && !falar && window.speechSynthesis){ var antes = falar; falar = true; lerVoz(x.d.reply); falar = antes; } else lerVoz(x.d.reply);
        var a = x.d.acao;
        if (a && !(CFG.onAcao && CFG.onAcao(a, fechar))){
          if (a.tipo === 'whatsapp'){ var l = document.createElement('a'); l.className = 'mka-btn verde'; l.target = '_blank'; l.rel = 'noopener'; l.href = linkW(a.texto || 'Olá! Preciso de ajuda com o MkonPay.'); l.textContent = 'Falar com uma pessoa'; bolhaAcao(l); }
        }
      })
      .catch(function(){ esc.remove(); estado.textContent = '';
        if (audio && bolhaEu) bolhaEu.textContent = '🎤 (áudio)';
        bolha('assistant', 'Não consegui responder agora. Tente outra vez daqui a pouco' + (MODO === 'site' ? '.' : ', ou fale connosco no WhatsApp.'));
      })
      .then(function(){ ocupado = false; document.getElementById('mka-env').disabled = false; guarda(); });
  }

  window.mkAssistente = { abrir: function(){ if (painel.hidden) abrir(); }, fechar: function(){ if (!painel.hidden) fechar(); } };
})();
