/* MkonPay · Assistente (robô) — site, painel dos assinantes e painel admin
   Uso: <script src="/assets/mk-assistente.js" data-modo="site|app|admin"></script>
   Opções extra em window.MK_ASSISTENTE = { contexto:()=>({...}), onAcao:(acao)=>bool, whats:'351…', rotulo:true } */
(function(){
  if (window.__mkAssistente) return; window.__mkAssistente = true;
  var S = document.currentScript || {}, D = S.dataset || {};
  var CFG = window.MK_ASSISTENTE || {};
  var MODO = D.modo || CFG.modo || 'site';
  var URL_IA = 'https://wgvxcbfnqzhzjwecoqvg.supabase.co/functions/v1/agente-mkonpay';
  var URL_VOZ = 'https://wehpnwotlifxbfpxqtqs.supabase.co/functions/v1/voz-assistente';
  var WHATS = CFG.whats || '351965838589';
  var CHAVE = 'mk_ass_' + MODO;
  var reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var BOAS = {
    site: 'Olá! 😊 Sou o assistente do MkonPay. Em que posso ajudar? Posso explicar a app ou ajudar a escolher o plano certo.',
    app: 'Olá! 😊 Em que posso ajudar? Pergunte-me como fazer qualquer coisa no MkonPay. Também pode enviar uma fotografia do ecrã ou falar comigo por áudio.',
    admin: 'Olá! 😊 Em que posso ajudar? Posso explicar a Central de clientes, os planos, os pagamentos ou qualquer parte do sistema.'
  };

  /* ---------- estilos ---------- */
  var css = '\
.mka{--r:#7b5cff;--r2:#9d86ff;--f:#0d0a1f;--f2:#15112e;--l:rgba(255,255,255,.1);--t:#f4f2ff;--s:#aaa4cc;font-family:"Plus Jakarta Sans","Figtree",system-ui,-apple-system,"Segoe UI",sans-serif}\
#mka-pilha{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:9980;display:flex;flex-direction:column;align-items:flex-end;gap:12px}\
#mka-pilha.mka-app{bottom:calc(98px + env(safe-area-inset-bottom))}\
@media (min-width:900px){#mka-pilha.mka-app{bottom:22px}}\
#mka-bt{position:relative;display:inline-flex;align-items:center;padding:0;border:0;background:none;color:#fff;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}\
#mka-bt:focus-visible{outline:3px solid #9d86ff;outline-offset:4px;border-radius:999px}\
#mka-bt .mka-pes{position:relative;z-index:2;width:78px;height:87px;margin-right:-30px;flex:none;filter:drop-shadow(0 10px 20px rgba(70,40,210,.5));transition:transform .25s cubic-bezier(.2,1.4,.4,1)}\
#mka-bt:hover .mka-pes{transform:translateY(-3px) scale(1.04)}\
.mka-cv{display:block;width:100%;height:100%}\
#mka-bt .mka-rot{display:inline-flex;align-items:center;gap:10px;height:54px;margin-top:22px;padding:0 24px 0 42px;border-radius:999px;background:linear-gradient(135deg,rgba(30,22,72,.94),rgba(12,9,30,.94));border:1.5px solid rgba(165,140,255,.8);box-shadow:0 0 0 4px rgba(123,92,255,.12),0 0 26px rgba(123,92,255,.55),0 14px 30px rgba(0,0,0,.45);font-weight:800;font-size:17px;letter-spacing:-.01em;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);transition:box-shadow .25s}\
#mka-bt:hover .mka-rot{box-shadow:0 0 0 5px rgba(123,92,255,.2),0 0 34px rgba(123,92,255,.75),0 14px 30px rgba(0,0,0,.45)}\
#mka-bt .mka-rot svg{width:24px;height:24px;color:#cdbfff;filter:drop-shadow(0 0 6px rgba(157,134,255,.8))}\
.mka-fx{position:absolute;left:-4px;top:2px;width:26px;height:26px;z-index:3;pointer-events:none}\
.mka-fx i{position:absolute;left:50%;top:50%;width:3px;height:11px;margin:-5.5px -1.5px;border-radius:3px;background:linear-gradient(#b9a6ff,#7b5cff);box-shadow:0 0 6px #9d86ff;opacity:.9}\
.mka-fx i:nth-child(1){transform:rotate(-70deg) translateY(-11px)}.mka-fx i:nth-child(2){transform:rotate(-35deg) translateY(-13px)}.mka-fx i:nth-child(3){transform:rotate(0deg) translateY(-11px)}\
.mka-fx.on i{animation:mkaFx .5s ease-in-out 3 alternate}\
@keyframes mkaFx{to{opacity:.2;height:5px}}\
#mka-pilha.so-icone #mka-bt .mka-rot,#mka-pilha.so-icone #mka-bt .mka-fx{display:none}\
#mka-pilha.so-icone #mka-bt .mka-pes{margin:0;width:70px;height:78px}\
@media (max-width:560px){#mka-bt .mka-rot{display:none}#mka-bt .mka-pes{margin:0;width:70px;height:78px}.mka-fx{display:none}}\
.mka-pes.salta,.mka-av.salta{animation:mkaSalta .9s cubic-bezier(.3,1.6,.5,1)}\
.mka-av.pop{animation:mkaPopAv .8s cubic-bezier(.2,1.5,.4,1)}\
@keyframes mkaPopAv{0%{transform:scale(.3) rotate(-25deg)}55%{transform:scale(1.18) rotate(6deg)}75%{transform:scale(.95) rotate(-2deg)}100%{transform:none}}\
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
.mka-fala.on{animation:mkaPop .45s cubic-bezier(.3,1.6,.5,1)}\
.mka-rob.pirueta{animation:mkaPirueta 1.1s cubic-bezier(.3,1.4,.5,1)}\
.mka-rob.flash .mka-luz{animation:mkaFlash .18s linear 6 alternate}\
.mka-rob.flash .mka-ant{animation:mkaAnt .2s ease-in-out 5 alternate}\
.mka-brilho{position:absolute;left:50%;top:50%;width:7px;height:7px;margin:-3.5px;border-radius:50%;pointer-events:none;animation:mkaBrilho .8s cubic-bezier(.2,.8,.3,1) forwards}\
.mka-brilho.e{border-radius:1px;width:9px;height:9px;margin:-4.5px;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}\
#mka-painel.abre{animation:mkaAbre .6s cubic-bezier(.2,1.35,.4,1) both}\
#mka-painel.abre .mka-av{animation:mkaPopAv .8s .1s cubic-bezier(.2,1.5,.4,1) both}\
#mka-painel.abre .mka-topo{animation:mkaDesce .5s .12s cubic-bezier(.2,1.3,.4,1) both}\
#mka-painel.abre form,#mka-painel.abre .mka-form,#mka-painel.abre #mka-form{animation:mkaSobe .5s .25s cubic-bezier(.2,1.3,.4,1) both}\
.mka-onda{position:absolute;inset:-4px;border-radius:50%;border:2px solid #5ee7ff;pointer-events:none;animation:mkaOnda .9s ease-out forwards}\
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
.mka-topo .mka-av{position:relative;width:58px;height:58px;flex:none;border-radius:50%;background:radial-gradient(circle at 40% 35%,#5c46ff,#1a1046);border:2px solid rgba(176,150,255,.85);box-shadow:0 0 18px rgba(123,92,255,.6)}\
.mka-topo .mka-av .mka-cv{border-radius:50%}\
.mka-topo .mka-av.fala{box-shadow:0 0 0 3px rgba(123,92,255,.35),0 0 24px rgba(123,92,255,.9)}\
\
\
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
  function robo(){ return '<canvas class="mka-cv" aria-hidden="true"></canvas>'; }
  var ICON = {
    whats: '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.3.6 4.4 1.7 6.3L3.2 29l7.3-1.9c1.8 1 3.8 1.5 5.5 1.5 7 0 12.7-5.6 12.7-12.6S23 3 16 3zm0 23.1c-1.8 0-3.6-.5-5.1-1.4l-.4-.2-4.3 1.1 1.2-4.2-.2-.4a10.4 10.4 0 0 1-1.6-5.5C5.6 9.9 10.3 5.3 16 5.3s10.4 4.6 10.4 10.3S21.7 26.1 16 26.1zm5.7-7.7c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.5-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.6.3-.5c.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.1 1.4 3.4c.2.2 2.4 3.6 5.7 5 .8.3 1.4.5 1.9.7.8.2 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>',
    clip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M21 12.5l-8.3 8.3a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    parar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A3.5 3.5 0 0 1 7.5 2h9A3.5 3.5 0 0 1 20 5.5v7a3.5 3.5 0 0 1-3.5 3.5H10l-4.6 3.6c-.6.5-1.4 0-1.4-.7V5.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="8.5" cy="9.2" r="1.2" fill="currentColor"/><circle cx="12" cy="9.2" r="1.2" fill="currentColor"/><circle cx="15.5" cy="9.2" r="1.2" fill="currentColor"/></svg>',
    som: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  /* ---------- DOM ---------- */
  var pilha = document.createElement('div'); pilha.id = 'mka-pilha'; pilha.className = 'mka' + (MODO !== 'site' ? ' mka-app so-icone' : '');
  var linkW = function(t){ return 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(t); };
  pilha.innerHTML = (MODO === 'app' ? '<a class="mka-whats" href="' + linkW('Olá! Sou cliente MkonPay e preciso de ajuda.') + '" target="_blank" rel="noopener" aria-label="Falar connosco no WhatsApp">' + ICON.whats + '</a>' : '')
    + '<div style="position:relative"><div class="mka-fala" id="mka-fala" role="status" aria-live="polite"></div>'
    + '<button type="button" id="mka-bt" aria-expanded="false" aria-controls="mka-painel" aria-label="Abrir o assistente"><span class="mka-fx" aria-hidden="true"><i></i><i></i><i></i></span><span class="mka-pes">' + robo() + '</span><span class="mka-rot">' + ICON.chat + 'Assistente</span></button></div>';
  var painel = document.createElement('div'); painel.id = 'mka-painel'; painel.className = 'mka' + (MODO !== 'site' ? ' mka-app-p' : '');
  painel.setAttribute('role', 'dialog'); painel.setAttribute('aria-label', 'Assistente MkonPay'); painel.hidden = true;
  painel.innerHTML = '<div class="mka-topo"><div class="mka-av">' + robo() + '</div>'
    + '<div><b>Assistente MkonPay</b><small><i></i>Online · responde em segundos</small></div>'
    + '<div class="mka-acoes">' + (MODO === 'app' ? '<a href="' + linkW('Olá! Sou cliente MkonPay e preciso de ajuda.') + '" target="_blank" rel="noopener" aria-label="Falar com uma pessoa no WhatsApp" title="Falar com uma pessoa">' + ICON.whats + '</a>' : '')
    + '<button type="button" id="mka-som" aria-pressed="false" aria-label="Responder em voz alta" title="Responder em voz alta">' + ICON.som + '</button>'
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

  /* ---------- lógica ---------- */
  var bt, robBt, robTopo, fala, msgs, form, txt, ola, mao, prev, estado, somBt;
  var hist = [], imgDados = null, falar = false, ocupado = false;
  try{ hist = JSON.parse(sessionStorage.getItem(CHAVE) || '[]'); }catch(e){}
  falar = true; try{ falar = localStorage.getItem('mka_voz2') !== '0'; }catch(e){}
  var guarda = function(){ try{ sessionStorage.setItem(CHAVE, JSON.stringify(hist.slice(-30))); }catch(e){} };
  var sessao = (function(){ try{ var x = sessionStorage.getItem('mka_s'); if(!x){ x = Math.random().toString(36).slice(2,8).toUpperCase(); sessionStorage.setItem('mka_s', x); } return x; }catch(e){ return ''; } })();

  function classeTemp(el, c, ms){ el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); setTimeout(function(){ el.classList.remove(c); }, ms); }
  /* ---------- avatar com olhos e boca animados (sobre a fotografia) ---------- */
  var AV_IMG = new Image(), avPronto = false, AVS = [];
  var OLHOS = [
    {cx:148.5, cy:108, rx:13.5, ry:4.6, ix:148.5, iy:107.6, r:4.9, mx:3.4, my:.9},
    {cx:198.2, cy:116.6, rx:10.4, ry:3.6, ix:199.4, iy:116.3, r:3.9, mx:2.8, my:.7}
  ];
  var BOCA = {cx:165.5, meia:26, y0:170.6, curva:3.4, y1:207, x0:120, x1:212, max:4.6};
  // zona da boca trabalhada à parte e fundida com bordas suaves (sem cortes nem 'boca de fantoche')
  var BZ = {x:122, y:150, w:88, h:62, cy:175, rx:40, ry:22}, bocaCv = document.createElement('canvas'), bocaG = null;
  bocaCv.width = BZ.w; bocaCv.height = BZ.h;
  AV_IMG.onload = function(){ avPronto = true; amostrarCores(); };
  AV_IMG.src = '/assets/assistente-avatar.png?v=1';
  function amostrarCores(){
    try{
      var c = document.createElement('canvas'); c.width = AV_IMG.width; c.height = AV_IMG.height; var g = c.getContext('2d'); g.drawImage(AV_IMG, 0, 0);
      var px = function(x, y){ var d = g.getImageData(Math.round(x) - 1, Math.round(y) - 1, 3, 3).data, r = 0, gg = 0, b = 0; for (var k = 0; k < 36; k += 4){ r += d[k]; gg += d[k+1]; b += d[k+2]; } return 'rgb(' + Math.round(r/9) + ',' + Math.round(gg/9) + ',' + Math.round(b/9) + ')'; };
      OLHOS.forEach(function(o){ o.pele = px(o.cx, o.cy - o.ry - 3); o.escl = px(o.ix + o.r + 2.4, o.iy + .6); });
    }catch(e){}
  }
  function Avatar(cv, rc){ this.cv = cv; this.g = cv.getContext('2d'); this.rc = rc; cv.width = rc[2]; cv.height = rc[3];
    this.ox = 0; this.oy = 0; this.tx = 0; this.ty = 0; this.pisT = 0; this.boca = 0; this.fala = false; AVS.push(this); }
  Avatar.prototype.olhar = function(x, y){ this.tx = Math.max(-1, Math.min(1, x)); this.ty = Math.max(-1, Math.min(1, y)); };
  Avatar.prototype.piscar = function(){ this.pisT = performance.now(); };
  function pesoBoca(x){ var u = (x - BOCA.cx) / ((BOCA.x1 - BOCA.x0) / 2); return Math.pow(Math.max(0, Math.cos(u * Math.PI / 2)), 1.3); }
  function topoBoca(x){ var xx = Math.max(BOCA.cx - BOCA.meia, Math.min(BOCA.cx + BOCA.meia, x)), u = (xx - BOCA.cx) / BOCA.meia; return BOCA.y0 - BOCA.curva * u * u; }
  Avatar.prototype.desenhar = function(agora, amp){
    if (!avPronto) return;
    var g = this.g, rc = this.rc, self = this;
    this.ox += (this.tx - this.ox) * .2; this.oy += (this.ty - this.oy) * .2;
    var pb = 0; if (this.pisT){ var e = (agora - this.pisT) / 85; if (e >= 2) this.pisT = 0; else pb = e < 1 ? e : 2 - e; }
    // sincronização labial: abertura (a), boca larga (w: e/i), boca redonda (r: o/u), sibilantes (s)
    var F = this.fala && amp ? amp : {a:0, w:0, r:0, s:0};
    var aA = F.a * (1 - .45 * F.s), aW = F.w, aR = F.r;
    this.boca += (aA - this.boca) * (aA > this.boca ? .55 : .3);
    this.larg = (this.larg || 0) + (aW - (this.larg || 0)) * .35;
    this.red = (this.red || 0) + (aR - (this.red || 0)) * .35;
    g.setTransform(1, 0, 0, 1, -rc[0], -rc[1]); g.clearRect(rc[0], rc[1], rc[2], rc[3]);
    g.drawImage(AV_IMG, 0, 0);
    var d = this.boca * BOCA.max * (1 - .35 * this.larg), sx = 1 + .07 * this.larg - .16 * this.red, x;
    if (d > .15 || Math.abs(sx - 1) > .01){
      if (!bocaG) bocaG = bocaCv.getContext('2d');
      var o = bocaG; o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, BZ.w, BZ.h);
      o.setTransform(sx, 0, 0, 1, (1 - sx) * BOCA.cx - BZ.x, -BZ.y);
      // lábio de cima e dentes ficam; só o lábio de baixo e o queixo descem, com mais força ao centro
      o.drawImage(AV_IMG, BZ.x, BZ.y, BZ.w, BOCA.y0 - BZ.y + 1, BZ.x, BZ.y, BZ.w, BOCA.y0 - BZ.y + 1);
      var meia = BOCA.meia * (1 - .25 * this.red);
      if (d > .15){
        o.beginPath();
        for (x = BOCA.cx - meia; x <= BOCA.cx + meia; x += 1.5){ var u = (x - BOCA.cx) / meia; o.lineTo(x, BOCA.y0 - BOCA.curva * u * u - .4); }
        for (x = BOCA.cx + meia; x >= BOCA.cx - meia; x -= 1.5){ var u2 = (x - BOCA.cx) / meia, f = Math.pow(Math.max(0, 1 - u2 * u2), .8); o.lineTo(x, BOCA.y0 - BOCA.curva * u2 * u2 + d * f + .4); }
        o.closePath(); var gr = o.createLinearGradient(0, BOCA.y0, 0, BOCA.y0 + d + 1); gr.addColorStop(0, '#1e0709'); gr.addColorStop(.65, '#3d1114'); gr.addColorStop(1, '#6b2a2c'); o.fillStyle = gr; o.fill();
      }
      var fim = BZ.y + BZ.h;
      for (x = BZ.x; x < BZ.x + BZ.w; x += 1.5){
        var w = pesoBoca(x), dd = d * w, ys = topoBoca(x), h = fim - ys;
        o.drawImage(AV_IMG, x, ys, 1.5, h, x, ys + dd, 1.9, h - dd);
      }
      // bordas suaves: máscara oval com degradê
      o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'destination-in';
      o.save(); o.translate(BZ.w / 2 + (BOCA.cx - BZ.x - BZ.w / 2), BZ.cy - BZ.y); o.scale(1, BZ.ry / BZ.rx);
      var mg = o.createRadialGradient(0, 0, BZ.rx * .5, 0, 0, BZ.rx); mg.addColorStop(0, 'rgba(0,0,0,1)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
      o.fillStyle = mg; o.fillRect(-BZ.rx, -BZ.rx, BZ.rx * 2, BZ.rx * 2); o.restore();
      o.globalCompositeOperation = 'source-over';
      g.drawImage(bocaCv, BZ.x, BZ.y);
    }
    // olhos: a íris mexe-se (segue o rato) e as pálpebras piscam
    OLHOS.forEach(function(o){
      var dx = self.ox * o.mx, dy = self.oy * o.my;
      if (Math.abs(dx) > .15 || Math.abs(dy) > .15){
        g.save(); g.beginPath(); g.ellipse(o.cx, o.cy, o.rx, o.ry, 0, 0, Math.PI * 2); g.clip();
        g.fillStyle = '#d9cdc6'; g.beginPath(); g.arc(o.ix, o.iy, o.r + .9, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(o.ix + dx, o.iy + dy, o.r + .5, 0, Math.PI * 2); g.clip();
        g.drawImage(AV_IMG, o.ix - o.r - 1, o.iy - o.r - 1, 2 * o.r + 2, 2 * o.r + 2, o.ix - o.r - 1 + dx, o.iy - o.r - 1 + dy, 2 * o.r + 2, 2 * o.r + 2);
        g.restore();
      }
      if (pb > 0){
        g.save(); g.beginPath(); g.ellipse(o.cx, o.cy, o.rx + .8, o.ry + 1, 0, 0, Math.PI * 2); g.clip();
        var hh = (2 * o.ry + 2) * pb; g.drawImage(AV_IMG, o.cx - o.rx - 1, o.cy - o.ry - 7, 2 * o.rx + 2, 6, o.cx - o.rx - 1, o.cy - o.ry - 1, 2 * o.rx + 2, hh);
        g.fillStyle = 'rgba(45,25,20,.85)'; g.fillRect(o.cx - o.rx - 1, o.cy - o.ry - 1 + hh - 1, 2 * o.rx + 2, 1); g.restore();
      }
    });
  };
  /* som: Web Audio com analisador para sincronizar a boca */
  var ac = null, an = null, abuf = null, fbuf = null, fonte = null, avFala = null, sint = 0, ultQ = 0, cache = {};
  function audioCtx(){
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    if (!ac){ ac = new C(); an = ac.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .35; abuf = new Float32Array(an.fftSize); fbuf = new Float32Array(an.frequencyBinCount); an.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume(); return ac;
  }
  function pararVoz(){
    if (fonte){ try{ fonte.onended = null; fonte.stop(); }catch(e){} fonte = null; }
    sint = 0; AVS.forEach(function(a){ a.fala = false; a.cv.parentNode.classList.remove('fala'); });
    try{ if (window.speechSynthesis) speechSynthesis.cancel(); }catch(e){}
  }
  function tocar(ab, av, fim){
    pararVoz(); if (!ac) return;
    var s = ac.createBufferSource(); s.buffer = ab; s.connect(an); fonte = s; avFala = av; av.fala = true; av.cv.parentNode.classList.add('fala');
    s.onended = function(){ if (fonte === s){ fonte = null; av.fala = false; av.cv.parentNode.classList.remove('fala'); } if (fim) fim(); };
    s.start();
  }
  function pcmBuffer(b64, rate){
    var bin = atob(b64), n = bin.length >> 1, ab = ac.createBuffer(1, n, rate || 24000), ch = ab.getChannelData(0);
    for (var i = 0; i < n; i++){ var v = bin.charCodeAt(2*i) | (bin.charCodeAt(2*i+1) << 8); if (v > 32767) v -= 65536; ch[i] = v / 32768; }
    return ab;
  }
  // áudio do servidor: PCM 16-bit (audio + rate) ou MP3 (mp3) → AudioBuffer
  function paraBuffer(d){
    if (d.mp3){ var bin = atob(d.mp3), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return new Promise(function(ok, falha){ ac.decodeAudioData(u.buffer, ok, falha); }); }
    return Promise.resolve(pcmBuffer(d.audio, d.rate));
  }
  function frase(nome){
    if (cache[nome]) return cache[nome];
    // frase fixa com a voz Puck (gerada uma vez no servidor e guardada também neste navegador)
    var k = 'mka_frase_v4_' + nome, guard = null; try{ guard = JSON.parse(localStorage.getItem(k) || 'null'); }catch(e){}
    cache[nome] = (guard && (guard.audio || guard.mp3) ? Promise.resolve(guard)
      : fetch(URL_VOZ, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({frase: nome})})
          .then(function(r){ return r.json().then(function(d){ if (!r.ok || !(d.audio || d.mp3)) throw 0; try{ localStorage.setItem(k, JSON.stringify(d)); }catch(e){} return d; }); }))
      .then(paraBuffer);
    cache[nome].catch(function(){ delete cache[nome]; });
    return cache[nome];
  }
  function emPt(){ return !(window.IDIOMA && IDIOMA.code && IDIOMA.code !== 'pt'); }
  // voz do aparelho só como recurso e só masculina (nunca a voz feminina por omissão)
  function vozAparelho(texto, av, lang){
    if (!window.speechSynthesis) return false;
    var vs = speechSynthesis.getVoices(), L = (lang || 'pt').slice(0, 2);
    var v = vs.find(function(x){ return x.lang.slice(0, 2) === L && /duarte|daniel|ant[oó]nio|jorge|diogo|male|mascul|homem|thiago|fabio|felipe|ricardo|joão|joao|guy|davis|ryan|eric/i.test(x.name); });
    if (!v) return false;
    try{ pararVoz(); var u = new SpeechSynthesisUtterance(texto.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\*/g, '')); u.voice = v; u.lang = v.lang; u.rate = 1.07; u.pitch = 1.05;
      u.onstart = function(){ avFala = av; av.fala = true; sint = 1; }; u.onend = function(){ av.fala = false; sint = 0; }; speechSynthesis.speak(u); return true; }catch(e){ return false; }
  }
  function dizer(nome, texto, av){
    if (!audioCtx()) return;
    if (emPt()){ frase(nome).then(function(ab){ tocar(ab, av); }).catch(function(){}); return; }
    vozAparelho(texto, av, IDIOMA.code);
  }
  function quadro(t){
    requestAnimationFrame(quadro);
    if (document.hidden || t - ultQ < 30) return; ultQ = t;
    var amp = 0;
    if (fonte && an){
      an.getFloatTimeDomainData(abuf); var q = 0; for (var i = 0; i < abuf.length; i++) q += abuf[i] * abuf[i];
      var aa = Math.min(1, Math.sqrt(q / abuf.length) * 7); aa = aa < .05 ? 0 : aa;
      an.getFloatFrequencyData(fbuf); var hz = ac.sampleRate / an.fftSize;
      var banda = function(a, b){ var e = 0; for (var k = Math.floor(a / hz); k <= Math.ceil(b / hz) && k < fbuf.length; k++) e += Math.pow(10, fbuf[k] / 10); return e; };
      var b1 = banda(250, 900), b2 = banda(900, 1700), b3 = banda(1800, 3200), b4 = banda(4000, 9000), tot = b1 + b2 + b3 + 1e-12;
      amp = { a: aa,
        w: Math.max(0, Math.min(1, (b3 / tot - .12) * 4)),
        r: Math.max(0, Math.min(1, (b2 / (b2 + b3 + 1e-12) - .6) * 3)) * (b1 / tot > .3 ? 1 : .4),
        s: Math.max(0, Math.min(1, (b4 / (tot + b4) - .35) * 3)) };
    }
    else if (sint){ var fase = t / 110; amp = { a: .2 + .6 * Math.abs(Math.sin(fase * 2.1)) * Math.abs(Math.sin(fase * .9 + 1)), w: (Math.sin(fase * 1.3) + 1) / 3, r: Math.max(0, Math.sin(fase * .7)) * .6, s: 0 }; }
    if (avFala){ var mv = avFala.fala && amp ? amp.a : 0; avFala.cv.style.transform = mv ? 'rotate(' + (Math.sin(t / 380) * 1.1 * mv).toFixed(2) + 'deg) translateY(' + (-mv * .8).toFixed(2) + 'px)' : ''; }
    for (var k = 0; k < AVS.length; k++){ var a = AVS[k]; if (a.cv.offsetParent !== null || a === avFala) a.desenhar(t, a === avFala ? amp : null); }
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
    bt = document.getElementById('mka-bt');
    robBt = new Avatar(bt.querySelector('.mka-cv'), [0, 0, 288, 322]);
    robTopo = new Avatar(painel.querySelector('.mka-av .mka-cv'), [62, 22, 172, 172]);
    requestAnimationFrame(quadro);
    fala = document.getElementById('mka-fala'); msgs = document.getElementById('mka-msgs'); form = document.getElementById('mka-form'); txt = document.getElementById('mka-txt');
    ola = document.getElementById('mka-ola'); prev = document.getElementById('mka-prev'); estado = document.getElementById('mka-estado'); somBt = document.getElementById('mka-som');
    somBt.setAttribute('aria-pressed', String(falar));

    // olhos seguem o rato e piscam; sem rato (telemóvel), olham à volta de vez em quando
    var ultRato = 0;
    addEventListener('pointermove', function(e){
      if (reduzir) return; ultRato = Date.now();
      [robBt, robTopo].forEach(function(a){
        var r = a.cv.getBoundingClientRect(); if (!r.width) return;
        var cx = r.left + r.width * .6, cy = r.top + r.height * .33;
        a.olhar((e.clientX - cx) / 260, (e.clientY - cy) / 200);
      });
    }, {passive:true});
    if (!reduzir){
      (function pisca(){ setTimeout(function(){ robBt.piscar(); robTopo.piscar(); pisca(); }, 2600 + Math.random() * 3400); })();
      setInterval(function(){ if (Date.now() - ultRato < 4000) return; var x = (Math.random() - .5) * 1.6, y = (Math.random() - .5) * .8; robBt.olhar(x, y); robTopo.olhar(x, y); setTimeout(function(){ robBt.olhar(0, 0); robTopo.olhar(0, 0); }, 1400); }, 3800);
    }

    bt.addEventListener('click', function(){ painel.hidden ? abrir() : fechar(); });
    document.getElementById('mka-fechar').addEventListener('click', fechar);
    addEventListener('keydown', function(e){ if (e.key === 'Escape' && !painel.hidden) fechar(); });
    somBt.addEventListener('click', function(){ falar = !falar; somBt.setAttribute('aria-pressed', String(falar)); try{ localStorage.setItem('mka_voz2', falar ? '1' : '0'); }catch(e){} if (!falar) pararVoz(); });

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
    // animação de boas-vindas: painel salta, avatar aparece com brilhos e onda de luz, sorri e fala
    audioCtx();
    if (!reduzir){ classeTemp(painel, 'abre', 900); setTimeout(function(){ brilhos(painel.querySelector('.mka-av')); }, 300); classeTemp(bt.querySelector('.mka-fx'), 'on', 1600); }
    var deNovo = hist.length > 0;
    ola.textContent = deNovo ? 'Olá de novo! Em que posso ajudar? 😊' : 'Olá! Em que posso ajudar? 😊';
    setTimeout(function(){ dizer(deNovo ? 'ola2' : 'ola', ola.textContent, robTopo); }, reduzir ? 0 : 350);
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
    // animação de despedida: o avatar salta, as faíscas piscam e agradece em voz alta
    pararVoz(); audioCtx();
    if (!reduzir){ classeTemp(bt.querySelector('.mka-pes'), 'salta', 900); classeTemp(bt.querySelector('.mka-fx'), 'on', 1600); }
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
  function digita(){ var e = document.createElement('div'); e.className = 'mka-esc'; e.innerHTML = '<i></i><i></i><i></i>'; msgs.appendChild(e); msgs.scrollTop = msgs.scrollHeight; return { remove: function(){ e.remove(); } }; }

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

  var pedidoVoz = 0;
  function lerVoz(t, token){
    if (!falar || !t) return;
    var meu = ++pedidoVoz; if (!audioCtx()) return;
    if (!token){ vozAparelho(t, robTopo, emPt() ? 'pt' : IDIOMA.code); return; }
    estado.textContent = '🔊 A preparar a voz…';
    fetch(URL_VOZ, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({tts: t, token: token, pt: emPt()})})
      .then(function(r){ return r.json().then(function(d){ if (!r.ok || !(d.audio || d.mp3)) throw 0; return d; }); })
      .then(paraBuffer)
      .then(function(ab){ if (meu !== pedidoVoz || painel.hidden) return; estado.textContent = ''; tocar(ab, robTopo); })
      .catch(function(){ if (meu !== pedidoVoz) return; estado.textContent = ''; vozAparelho(t, robTopo, emPt() ? 'pt' : IDIOMA.code); });
  }

  function enviar(texto, audio){
    if (ocupado) return;
    if (!texto && !imgDados && !audio) return;
    var img = imgDados; imgDados = null; prev.hidden = true; txt.value = '';
    var bolhaEu = null;
    if (!audio){ bolhaEu = bolha('user', texto || (img ? '' : ''), img); hist.push({role:'user', text: texto || '(imagem)', img: img && img.length < 180000 ? img : null}); }
    else { bolhaEu = bolha('user', '🎤 …'); estado.textContent = 'A ouvir o seu áudio…'; }
    pedidoVoz++; pararVoz();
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
        var resp = String(x.d.reply).replace(/\*\*/g, '');
        hist.push({role:'assistant', text: resp}); guarda(); bolha('assistant', resp);
        lerVoz(x.d.reply, x.d.voz_token);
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

  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
  window.mkAssistente = { abrir: function(){ if (painel.hidden) abrir(); }, fechar: function(){ if (!painel.hidden) fechar(); }, avatares: function(){ return [robBt, robTopo]; } };
})();
