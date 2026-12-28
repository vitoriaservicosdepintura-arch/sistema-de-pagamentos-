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
    site: 'Olá! 😊 Sou a assistente do MkonPay. Em que posso ajudar? Posso explicar a app ou ajudar a escolher o plano certo.',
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
#mka-esc{display:none;position:absolute;z-index:5;left:-6px;top:0;width:24px;height:24px;padding:0;border-radius:50%;border:1.5px solid rgba(165,140,255,.8);background:#1b1540;color:#d9d0ff;font:800 13px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.4);-webkit-tap-highlight-color:transparent}\
#mka-esc::before{content:"";position:absolute;inset:-10px}\
#mka-volta{display:none;position:fixed;right:0;bottom:calc(150px + env(safe-area-inset-bottom));z-index:9980;width:30px;height:58px;padding:0 0 0 3px;border:1.5px solid rgba(165,140,255,.75);border-right:0;border-radius:16px 0 0 16px;background:linear-gradient(160deg,#2c2070,#120d30);color:#cdbfff;cursor:pointer;box-shadow:0 0 18px rgba(123,92,255,.45),0 8px 20px rgba(0,0,0,.35);opacity:.9;-webkit-tap-highlight-color:transparent}\
#mka-volta svg{width:18px;height:18px}\
#mka-volta.aviso::after{content:"";position:absolute;left:-4px;top:-4px;width:12px;height:12px;border-radius:50%;background:#ff3b5c;box-shadow:0 0 0 2px #fff}\
#mka-volta:focus-visible,#mka-esc:focus-visible{outline:3px solid #9d86ff;outline-offset:2px}\
@media (max-width:899px){#mka-esc{display:block}#mka-volta.on{display:grid;place-items:center}#mka-pilha.oculto #mka-robo{display:none}}\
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
.mka-on{position:absolute;right:6px;bottom:8px;z-index:3;width:15px;height:15px;border-radius:50%;background:#2fd66b;border:2.5px solid #120d2c;box-shadow:0 0 0 0 rgba(47,214,107,.6);animation:mkaOn 2s ease-out infinite}\
.mka-topo .mka-av .mka-on{right:-1px;bottom:1px;width:12px;height:12px;border-width:2px}\
@keyframes mkaOn{0%{box-shadow:0 0 0 0 rgba(47,214,107,.6)}70%{box-shadow:0 0 0 8px rgba(47,214,107,0)}100%{box-shadow:0 0 0 0 rgba(47,214,107,0)}}\
#mka-painel{width:min(360px,calc(100vw - 24px));height:min(540px,calc(100vh - 140px))}\
@media (max-width:560px){#mka-painel{left:12px;right:12px;width:auto;height:min(60vh,500px)}}\
.mka-topo{padding:10px 10px 10px 12px;gap:10px}\
.mka-topo .mka-av{width:46px;height:46px}\
.mka-topo b{font-size:15.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\
.mka-topo>div:nth-child(2){min-width:0;flex:1}\
.mka-topo .mka-acoes{flex:none}\
.mka-topo small{font-size:11.5px;white-space:nowrap}\
.mka-topo .mka-acoes a,.mka-topo .mka-acoes button{width:34px;height:34px;border-radius:11px}\
#mka-msgs{padding:12px 10px;gap:8px}\
.mka-m{font-size:14px;padding:9px 12px;border-radius:16px}\
.mka-form{padding:8px;gap:5px}\
.mka-form input[type=text]{min-height:42px;font-size:15px;border-radius:12px}\
.mka-ib{width:40px;height:42px;border-radius:12px}\
.mka-env{height:42px;width:42px;padding:0;border-radius:50%;display:grid;place-items:center}\
.mka-env svg{width:22px;height:22px}\
.mka-env.voz{background:linear-gradient(135deg,#3b82f6,#6d5cff)}\
.mka-imgs{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}\
.mka-imgs button{padding:0;border:1px solid var(--l);border-radius:10px;overflow:hidden;background:#000;cursor:zoom-in;width:108px;text-align:left;color:#cfc8f2;font-weight:600;font-size:11px;line-height:1.3;font-family:inherit}\
.mka-imgs img{display:block;width:108px;height:150px;object-fit:cover;object-position:top}\
.mka-imgs span{display:block;padding:4px 6px;background:#15112e}\
.mka-zoom{position:absolute;inset:0;z-index:5;background:rgba(6,4,16,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;gap:8px}\
.mka-zoom img{max-width:100%;max-height:calc(100% - 50px);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.6)}\
.mka-zoom button{border:0;border-radius:10px;padding:8px 14px;background:var(--r);color:#fff;font-weight:700;font-size:14px;font-family:inherit;cursor:pointer}\
.mka-vozbar{position:absolute;left:0;right:0;bottom:0;z-index:4;display:flex;align-items:center;gap:12px;padding:12px 14px;background:linear-gradient(180deg,rgba(13,10,31,.9),#0d0a1f);border-top:1px solid var(--l)}\
.mka-vozbar[hidden]{display:none}\
.mka-orbe{flex:none;width:46px;height:46px;border-radius:50%;cursor:pointer;background:radial-gradient(circle at 35% 30%,#9fd0ff,#3b82f6 45%,#6d5cff);box-shadow:0 0 20px rgba(80,130,255,.6);transition:transform .08s}\
.mka-vozbar.pensa .mka-orbe{animation:mkaPensa 1s ease-in-out infinite}\
@keyframes mkaPensa{50%{transform:scale(.85);opacity:.7}}\
.mka-vozbar b{flex:1;font-size:14px;color:#e9e4ff}\
.mka-vozbar b small{display:block;font-weight:500;font-size:12px;color:var(--s)}\
.mka-vozbar button{border:0;border-radius:999px;padding:10px 16px;background:#e5484d;color:#fff;font-weight:800;font-size:14px;font-family:inherit;cursor:pointer}\
.mka-topo .mka-acoes button#mka-ag[aria-pressed=true]{background:linear-gradient(135deg,#f5b400,#ff7a00);color:#1b1300}\
.mka-agbar{display:flex;align-items:center;gap:8px;padding:6px 12px;background:linear-gradient(90deg,rgba(245,180,0,.18),rgba(255,122,0,.12));border-bottom:1px solid rgba(245,180,0,.35);color:#ffd88a;font-size:12px;font-weight:700}\
.mka-agbar[hidden]{display:none}\
.mka-m.passo{align-self:flex-start;max-width:92%;background:none;border:1px dashed rgba(245,180,0,.45);color:#ffd88a;font-size:12.5px;padding:6px 10px;border-radius:12px}\
.mka-sim{display:flex;gap:8px;margin-top:8px}\
.mka-sim button{border:0;border-radius:999px;padding:8px 14px;font-weight:800;font-size:13px;font-family:inherit;cursor:pointer;background:#2fd66b;color:#06210f}\
.mka-sim button+button{background:rgba(255,255,255,.12);color:#fff}\
.mka-alvo{outline:3px solid #f5b400 !important;outline-offset:3px !important;box-shadow:0 0 0 8px rgba(245,180,0,.25) !important;transition:outline-color .2s}\
#mka-painel.mini{opacity:0 !important;visibility:hidden;pointer-events:none;transform:scale(.3) translateY(60px) !important}\
#mka-bt.vivo .mka-pes::before{content:"";position:absolute;inset:6px 4px 2px;border-radius:50%;box-shadow:0 0 0 0 rgba(80,140,255,.7);animation:mkaVivo 1.6s ease-out infinite;pointer-events:none}\
#mka-bt.vivo.fala .mka-pes::before{animation-duration:.8s;box-shadow:0 0 0 0 rgba(157,134,255,.8)}\
@keyframes mkaVivo{0%{box-shadow:0 0 0 0 rgba(80,140,255,.7)}70%{box-shadow:0 0 0 14px rgba(80,140,255,0)}100%{box-shadow:0 0 0 0 rgba(80,140,255,0)}}\
.mka-fala.fixa{opacity:1;transform:none}\
@media (max-width:560px){#mka-painel{height:min(54vh,460px)}#mka-painel .mka-topo b{font-size:14.5px}}\
#mka-painel.full{left:0 !important;right:0 !important;top:0 !important;bottom:0 !important;width:auto !important;height:auto !important;border-radius:0 !important;border:0}\
#mka-painel.full .mka-topo{padding-top:calc(10px + env(safe-area-inset-top))}\
#mka-painel.full .mka-form{padding-bottom:calc(8px + env(safe-area-inset-bottom))}\
#mka-painel.full .mka-vozbar{padding-bottom:calc(12px + env(safe-area-inset-bottom))}\
.mka-m.agenda{align-self:center;background:rgba(47,214,107,.12);border:1px solid rgba(47,214,107,.4);color:#bff5d2;font-size:13px}\
#mka-bt[data-n]::after{content:attr(data-n);position:absolute;z-index:4;left:44px;top:4px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#ff3b5c;color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #fff}\
.mka-m.aviso{align-self:stretch;background:rgba(255,183,0,.12);border:1px solid rgba(255,183,0,.45);color:#ffe7ad;font-size:13.5px}\
.mka-m.mka-op{align-self:stretch;background:rgba(47,214,107,.13);border:1px solid rgba(47,214,107,.45);color:#d7f8e3;font-size:13.5px}\
.mka-m.mka-op.erro{background:rgba(255,183,0,.12);border-color:rgba(255,183,0,.45);color:#ffe7ad}\
.mka-m.mka-op button{margin-top:6px;border:0;border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:800;background:rgba(255,255,255,.15);color:#fff;cursor:pointer}\
.mka-inst{align-self:stretch;display:flex;gap:12px;align-items:center;padding:12px;border-radius:16px;background:linear-gradient(135deg,rgba(123,92,255,.22),rgba(47,214,107,.10));border:1px solid rgba(176,150,255,.45)}\
.mka-inst img{width:54px;height:54px;border-radius:14px;flex:none}\
.mka-inst b{display:block;font-size:14px;color:#fff}.mka-inst small{display:block;font-size:12px;color:#c9c3ee;margin-top:2px}\
.mka-inst .bt{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}\
.mka-inst button{border:0;border-radius:999px;padding:8px 14px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#7b5cff,#5b3fe0);color:#fff}\
.mka-inst button.n{background:transparent;color:#aaa4cc;font-weight:600;padding:8px 6px}\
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
    onda: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10v4M10 7v10M14 5v14M18 9v6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>',
    seta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    raio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor"/></svg>',
    min: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18h12" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
    som: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  /* ---------- DOM ---------- */
  var PESSOAL0 = /(^|[?&])assistente=1(&|$)/.test(location.search);
  var pilha = document.createElement('div'); pilha.id = 'mka-pilha'; pilha.className = 'mka' + (MODO !== 'site' ? ' mka-app so-icone' : '');
  var linkW = function(t){ return 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(t); };
  pilha.innerHTML = (MODO === 'app' ? '<a class="mka-whats" href="' + linkW('Olá! Sou cliente MkonPay e preciso de ajuda.') + '" target="_blank" rel="noopener" aria-label="Falar connosco no WhatsApp">' + ICON.whats + '</a>' : '')
    + '<div id="mka-robo" style="position:relative"><div class="mka-fala" id="mka-fala" role="status" aria-live="polite"></div>'
    + (PESSOAL0 ? '' : '<button type="button" id="mka-esc" aria-label="Esconder a assistente" title="Esconder a assistente">✕</button>')
    + '<button type="button" id="mka-bt" aria-expanded="false" aria-controls="mka-painel" aria-label="Abrir a assistente"><span class="mka-fx" aria-hidden="true"><i></i><i></i><i></i></span><span class="mka-pes">' + robo() + '<i class="mka-on" title="Online"></i></span><span class="mka-rot">' + ICON.chat + 'Assistente</span></button></div>';
  var painel = document.createElement('div'); painel.id = 'mka-painel'; painel.className = 'mka' + (MODO !== 'site' ? ' mka-app-p' : '');
  painel.setAttribute('role', 'dialog'); painel.setAttribute('aria-label', 'Assistente MkonPay'); painel.hidden = true;
  painel.innerHTML = '<div class="mka-topo"><div class="mka-av">' + robo() + '</div>'
    + '<div><b>Assistente MkonPay</b><small><i></i>Online</small></div>'
    + '<div class="mka-acoes">' + (MODO === 'app' ? '<a href="' + linkW('Olá! Sou cliente MkonPay e preciso de ajuda.') + '" target="_blank" rel="noopener" aria-label="Falar com uma pessoa no WhatsApp" title="Falar com uma pessoa">' + ICON.whats + '</a>' : '')
    + (MODO !== 'site' ? '<button type="button" id="mka-ag" aria-pressed="false" aria-label="Modo agente: a assistente usa a app por si" title="Modo agente: a assistente usa a app por si">' + ICON.raio + '</button>' : '')
    + '<button type="button" id="mka-som" aria-pressed="false" aria-label="Responder em voz alta" title="Responder em voz alta">' + ICON.som + '</button>'
    + '<button type="button" id="mka-min" aria-label="Minimizar (continua a ouvir)" title="Minimizar — continua a ouvir">' + ICON.min + '</button>'
    + '<button type="button" id="mka-fechar" aria-label="Fechar a assistente">✕</button></div>'
    + '<div class="mka-ola" id="mka-ola">Olá! Em que posso ajudar? 😊</div></div>'
    + '<div class="mka-agbar" id="mka-agbar" hidden>⚡ Modo agente ligado — peça e eu faço na app por si</div>'
    + '<div id="mka-msgs" aria-live="polite"></div>'
    + '<div class="mka-prev" id="mka-prev" hidden><img alt="Imagem a enviar"><span style="flex:1;font-size:13px;color:#aaa4cc">Imagem pronta a enviar</span><button type="button" id="mka-tirar">Tirar</button></div>'
    + '<div class="mka-estado" id="mka-estado"></div>'
    + '<form class="mka-form" id="mka-form"><input type="file" id="mka-file" accept="image/*" hidden>'
    + '<button type="button" class="mka-ib" id="mka-clip" aria-label="Enviar uma imagem" title="Enviar uma imagem">' + ICON.clip + '</button>'
    + '<button type="button" class="mka-ib" id="mka-mic" aria-label="Falar por áudio" title="Falar por áudio">' + ICON.mic + '</button>'
    + '<label class="mka-sr" for="mka-txt">Mensagem</label><input type="text" id="mka-txt" autocomplete="off" placeholder="Escreva a sua pergunta…">'
    + '<button type="submit" class="mka-env voz" id="mka-env" aria-label="Conversar por voz" title="Conversar por voz">' + ICON.onda + '</button></form>'
    + '<div class="mka-vozbar" id="mka-vozbar" hidden><span class="mka-orbe" id="mka-orbe"></span><b id="mka-vozest">A ouvir…<small>Fale à vontade, eu respondo em voz alta</small></b><button type="button" id="mka-vozfim">Terminar</button></div>';
  function montar(){ document.body.appendChild(pilha); document.body.appendChild(painel); ligar(); iniciarAgenda(); iniciarPessoal(); vigiarAvisos(); }

  /* ---------- saudação com o nome do cadastro e a hora do aparelho ---------- */
  // apaga os áudios antigos guardados neste aparelho (voz de homem; e os que liam as instruções de sotaque em voz alta)
  try{ Object.keys(localStorage).forEach(function(k){ if (/^mka_(frase_v[1-7]_|sauda_v[1-3]$|curtas_v[1-3]$)/.test(k)) localStorage.removeItem(k); }); }catch(e){}
  var SAUDA_K = 'mka_sauda_v4', ultimaSauda = 0, saudando = false;
  function nomeUser(){
    try { var n = String((CFG.nome && CFG.nome()) || '').trim().split(/\s+/)[0] || ''; n = n.replace(/[^\p{L}\p{M}'-]/gu, '').slice(0, 30);
      return n ? n.charAt(0).toUpperCase() + n.slice(1) : ''; } catch (e) { return ''; }
  }
  function periodo(){ var h = new Date().getHours(); return h >= 5 && h < 12 ? 'dia' : h >= 12 && h < 20 ? 'tarde' : 'noite'; }
  // o mesmo texto que o servidor monta (português)
  function textoSauda(p, nome, deNovo){
    var n = nome ? ', ' + nome : '';
    return deNovo ? 'Olá de novo' + n + '! Bora continuar? O que quer que eu faça agora?'
      : {dia: 'Bom dia', tarde: 'Boa tarde', noite: 'Boa noite'}[p] + n + '! Que bom ter você por aqui. Bora trabalhar? O que quer que eu faça?';
  }
  try{ if (!localStorage.getItem('mka_nuvem_v2')){ localStorage.removeItem('mka_nuvem_off'); localStorage.setItem('mka_nuvem_v2','1'); } }catch(e){}
  function nuvemOff(){ try{ return Date.now() < (+localStorage.getItem('mka_nuvem_off') || 0); }catch(e){ return false; } }
  function marcaNuvemOff(){ try{ localStorage.setItem('mka_nuvem_off', String(Date.now() + 60000)); }catch(e){} }
  function tocarGuardado(v, fim){
    if (v && v.t) proxTexto = v.t;
    if (!audioCtx()){ fim(); return; }
    var vai = function(){ paraBuffer(v).then(function(ab){ if (painel.hidden){ fim(); return; } tocar(ab, avAtivo(), fim); }).catch(fim); };
    if (ac.state === 'running') vai();
    else { // o navegador só deixa tocar depois de um toque: fala assim que a pessoa tocar no ecrã
      var um = function(){ document.removeEventListener('pointerdown', um, true); audioCtx(); vai(); };
      document.addEventListener('pointerdown', um, true); setTimeout(function(){ ac && ac.state !== 'running' && fim(); }, 1500);
    }
  }
  function saudar(deNovo, depois){
    saudando = true; ultimaSauda = Date.now();
    var fim = function(){ saudando = false; if (depois){ var f = depois; depois = null; f(); } };
    var p = periodo(), nome = nomeUser(), pt = emPt(), lg = pt ? 'pt' : String(IDIOMA.code || 'en').slice(0, 5);
    var local = pt ? textoSauda(p, nome, deNovo) : '', chave = lg + '|' + p + '|' + nome + '|' + (deNovo ? 1 : 0);
    var mostra = function(t){ ola.textContent = t.split(/[!.?]/)[0] + '! 😊'; ola.classList.add('on'); clearTimeout(ola._t); ola._t = setTimeout(function(){ ola.classList.remove('on'); }, 3200); bolha('assistant', t); };
    var g = {}; try { g = JSON.parse(localStorage.getItem(SAUDA_K) || '{}') || {}; } catch (e) {}
    if (g[chave] && g[chave].t){ mostra(g[chave].t); tocarGuardado(g[chave], fim); return; }
    if (local) mostra(local);
    var desistiu = false, aparelho = function(){ if (desistiu) return; desistiu = true; if (!local) mostra(BOAS[MODO] || BOAS.site); if (!vozAparelho(local || BOAS[MODO] || BOAS.site, avAtivo(), lg, fim)) fim(); };
    if (local && nuvemOff()){ aparelho(); return; }
    var tempoS = setTimeout(aparelho, 7000);
    fetch(URL_IA, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({saudacao: {nome: nome, periodo: p, de_novo: !!deNovo}, idioma: pt ? null : {code: IDIOMA.code, nome: IDIOMA.nome}})})
      .then(function(r){ return r.json(); })
      .then(function(d){
        if (!d || !d.reply || !d.voz_token) throw 0;
        if (!local && !desistiu) mostra(d.reply);
        return fetch(URL_VOZ, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({tts: d.reply, token: d.voz_token, pt: pt, lang: lg})})
          .then(function(r){ return r.json().then(function(v){ if (!r.ok || !(v.audio || v.mp3)) throw 0; return v; }); })
          .then(function(v){
            var item = {t: d.reply, audio: v.audio, rate: v.rate, mp3: v.mp3, em: Date.now()};
            try { var ks = Object.keys(g).sort(function(a, b){ return (g[a].em || 0) - (g[b].em || 0); }); while (ks.length > 3) delete g[ks.shift()]; g[chave] = item; localStorage.setItem(SAUDA_K, JSON.stringify(g)); }
            catch (e) { try { var s1 = {}; s1[chave] = item; localStorage.setItem(SAUDA_K, JSON.stringify(s1)); } catch (e2) {} }
            clearTimeout(tempoS); if (!desistiu){ desistiu = true; tocarGuardado(item, fim); }
          });
      })
      .catch(function(){ clearTimeout(tempoS); marcaNuvemOff(); aparelho(); });
  }

  /* ---------- notificações da app: a assistente lê-as na hora ---------- */
  var avisosFila = [], avisosVistos = {};
  function vigiarAvisos(){
    if (MODO === 'site' || !window.MutationObserver) return;
    new MutationObserver(function(ms){ ms.forEach(function(m){ m.addedNodes.forEach(function(n){
      if (n.nodeType !== 1 || !n.classList || !n.classList.contains('toast-lb')) return;
      var c = n.cloneNode(true); c.querySelectorAll('button,.to-av').forEach(function(x){ x.remove(); });
      c.querySelectorAll('br').forEach(function(x){ x.replaceWith('. '); }); c.querySelectorAll('b,span,small,div').forEach(function(x){ x.append(' '); });
      var t = (c.textContent || '').replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim().slice(0, 220);
      if (!t || (avisosVistos[t] && Date.now() - avisosVistos[t] < 90000)) return;
      avisosVistos[t] = Date.now(); avisosFila.push(t); avisoNovo();
    }); }); }).observe(document.body, {childList: true});
  }
  function avisoNovo(){
    if (!avisosFila.length) return;
    if (painel.hidden){ bt.dataset.n = avisosFila.length; falaBalao('🔔 ' + avisosFila[avisosFila.length - 1].slice(0, 90), 6000); return; }
    if (mini) falaBalao('🔔 ' + avisosFila[avisosFila.length - 1].slice(0, 90), 6000);
    lerAvisos();
  }
  function lerAvisos(){
    if (!avisosFila.length || painel.hidden) return;
    if (saudando || ocupado || gravaV || fonte){ clearTimeout(lerAvisos._t); lerAvisos._t = setTimeout(lerAvisos, 2500); return; }
    var lista = avisosFila.splice(0, 3); bt.removeAttribute('data-n');
    lista.forEach(function(t){ var d = document.createElement('div'); d.className = 'mka-m aviso'; d.textContent = '🔔 ' + t; msgs.appendChild(d); });
    msgs.scrollTop = msgs.scrollHeight;
    var depois = function(){ if (modoVoz && !gravaV) ouvir(); if (avisosFila.length) setTimeout(lerAvisos, 600); };
    fetch(URL_IA, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({avisos: lista, idioma: emPt() ? null : {code: IDIOMA.code, nome: IDIOMA.nome}})})
      .then(function(r){ return r.json(); })
      .then(function(d){ if (!d || !d.reply) throw 0; lerVoz(d.reply, d.voz_token, depois, true); })
      .catch(function(){ if (!vozAparelho(lista.join('. '), avAtivo(), emPt() ? 'pt' : IDIOMA.code, depois)) depois(); });
  }

  /* ---------- ordens rápidas (abrir, fechar, encerrar…): feitas logo, sem esperar pela IA ---------- */
  var ABAS_ORD = [
    ['fin', 'o Painel', /\b(painel|inicio|principal|dashboard)\b/],
    ['despesas', 'o Financeiro', /\b(financeiro|financas|despesas?|entradas?|saidas?|gastos?|caixa|movimentos?)\b/],
    ['equipa', 'a Equipa', /\b(equipa|equipe|trabalhadores?|funcionarios?|colaboradores?|pessoal)\b/],
    ['registo', 'os Pagamentos', /\b(pagamentos?|horas?|registos?|registro|ponto|salarios?)\b/],
    ['relat', 'o Relatório total', /\brelatorios?\b/],
    ['resumo', 'o Resumo', /\bresumos?\b/],
    ['obras', 'as Obras', /\b(obras?|servicos?|projetos?|trabalhos)\b/],
    ['carteira', 'as Metas', /\b(metas?|carteira|poupancas?|objetivos?)\b/],
    ['pedidos', 'os Lembretes', /\b(lembretes?|pedidos?|agenda|tarefas?)\b/],
    ['empresa', 'o Cadastro', /\b(cadastro|empresa|perfil|setor|dados)\b/],
    ['clientes', 'a Central de clientes', /\b(clientes|central|crm|assinantes)\b/]
  ];
  function normaliza(t){ return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function comandoLocal(texto){
    if (MODO === 'site') return null;
    var t = normaliza(texto).replace(/^(por favor|assistente|ok|olha|ei|hey|entao|agora)\s+/, '').replace(/\s+(por favor|ai|agora|ja)$/, '');
    if (!t || t.split(' ').length > 7) return null;
    var fim = /^(fecha|fechar|feche|fecho|encerra|encerrar|encerre|termina|terminar|termine|sai|sair|tchau|adeus|ate ja|ate logo|desliga|desligar|chega|pode fechar)\b/;
    if (fim.test(t)){
      var resto = t.replace(fim, '').replace(/^\s*(o|a|os|as|esta|este|essa|esse|isto|isso)\s*/, '').trim();
      if (/^(janela|formulario|ecra|popup|aviso)/.test(resto)){
        var jan = Array.prototype.slice.call(document.querySelectorAll('[role=dialog],.modal,.folha,.sheet,.overlay,dialog')).filter(function(e){ return visivel(e) && !e.closest('#mka-painel'); }).pop();
        var bf = jan && Array.prototype.slice.call(jan.querySelectorAll('button,[data-act]')).filter(function(b){ return visivel(b) && /^(fechar|cancelar|voltar|×|✕|x)$/i.test((b.innerText || b.getAttribute('aria-label') || '').trim()) || /fechar|cancel/i.test(b.dataset.act || ''); })[0];
        if (bf){ bf.click(); return {txt: 'Fechei a janela.'}; }
        return null;
      }
      if (/^(conversa por voz|voz|microfone|audio)$/.test(resto)) return {txt: 'Conversa por voz terminada.', faz: terminarModoVoz};
      if (!resto || /^(assistente|chat|conversa|tudo|app)$/.test(resto)) return {txt: 'Até já! 👋', faz: function(){ fechar(); }, fecha: true};
      return null;
    }
    if (/^(esconde|esconder|esconda|oculta|ocultar|some|tira)( (o|me|te|voce))? ?(assistente|robo|boneco|bonequinho|voce|te|daqui|da tela|do ecra)\b/.test(t)) return {txt: 'Fico escondido aqui ao lado 😊 Toque na aba para me chamar.', faz: function(){ setTimeout(esconder, 1200); }, fecha: true};
    if (/^(minimiza|minimizar|minimize|esconde|esconder|baixa)\b/.test(t)) return {txt: 'Fico aqui em baixo 😊', faz: minimizar};
    var abre = /^(abre|abrir|abra|abri|vai (para|pra|ao|a|as|aos)|va (para|pra|ao|a)|ir (para|pra|ao|a)|mostra|mostrar|mostre|entra (em|no|na)|entrar (em|no|na)|leva me (ao|a|para)|quero ver|ver)\b/;
    if (!abre.test(t)) return null;
    var alvo = t.replace(abre, '').trim();
    if (/\b(nova|novo|criar|cria|adicionar|lancar|registar|registrar)\b/.test(alvo)) return null;   // pedidos de criar algo seguem para o agente
    for (var i = 0; i < ABAS_ORD.length; i++){
      var a = ABAS_ORD[i]; if (!a[2].test(alvo)) continue;
      if (!document.querySelector('main > section[data-tab="' + a[0] + '"]') && !document.querySelector('#tabbar [data-tab-btn="' + a[0] + '"]')) continue;
      return {txt: 'Pronto, abri ' + a[1] + '.', aba: a[0]};
    }
    return null;
  }
  function fazerComando(c, aoFim){
    if (c.aba){ var b2 = document.querySelector('#tabbar [data-tab-btn="' + c.aba + '"]');
      if (typeof window.mostrarTab === 'function' && document.querySelector('main > section[data-tab="' + c.aba + '"]')) window.mostrarTab(c.aba); else if (b2) b2.click(); }
    bolha('assistant', c.txt); hist.push({role: 'assistant', text: c.txt}); guarda();
    var depois = function(){ if (c.faz) c.faz(); if (aoFim && !c.fecha) aoFim(); };
    if (c.fecha || !falarCurto(c.txt, depois)) { if (!c.fecha) depois(); else setTimeout(depois, 700); }
  }
  // frases curtas com a voz da assistente, guardadas no aparelho depois da 1.ª vez
  var CURTAS_K = 'mka_curtas_v4';
  function falarCurto(t, fim){
    proxTexto = t;
    if (!falar && !modoVoz) return false;
    var g = {}; try { g = JSON.parse(localStorage.getItem(CURTAS_K) || '{}') || {}; } catch (e) {}
    var k = (emPt() ? 'pt|' : IDIOMA.code + '|') + t;
    if (g[k]){ tocarGuardado(g[k], fim); return true; }
    var feito = false, aparelho = function(){ if (feito) return; feito = true; if (!vozAparelho(t, avAtivo(), emPt() ? 'pt' : IDIOMA.code, fim)) fim(); };
    if (nuvemOff()){ aparelho(); return true; }
    var tempoC = setTimeout(aparelho, 2500);
    fetch(URL_IA, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({confirma: t})})
      .then(function(r){ return r.json(); })
      .then(function(d){ if (!d || !d.voz_token) throw 0;
        return fetch(URL_VOZ, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({tts: d.reply, token: d.voz_token, pt: emPt(), lang: emPt() ? 'pt' : IDIOMA.code})}).then(function(r){ return r.json(); }); })
      .then(function(v){ if (!v || !(v.audio || v.mp3)) throw 0; var it = {audio: v.audio, rate: v.rate, mp3: v.mp3, em: Date.now()};
        try { var ks = Object.keys(g).sort(function(a, b){ return g[a].em - g[b].em; }); while (ks.length > 14) delete g[ks.shift()]; g[k] = it; localStorage.setItem(CURTAS_K, JSON.stringify(g)); } catch (e) {}
        clearTimeout(tempoC); if (!feito){ feito = true; tocarGuardado(it, fim); } })
      .catch(function(){ clearTimeout(tempoC); marcaNuvemOff(); aparelho(); });
    return true;
  }

  /* ---------- operações diretas na app (registar horas, repetir semana), com desfazer ---------- */
  function fazerOperacoes(ops){
    var API = window.MK_API; if (!API || MODO === 'site') return;
    if (!agente){ var b0 = bolha('assistant', 'Para eu fazer isto por si, ligue o modo ⚡ (agente) no topo do chat.'); return; }
    ops.slice(0, 4).forEach(function(op){
      var fn = op && op.tipo === 'registar_horas' ? API.registarHoras : op && op.tipo === 'repetir_semana' ? API.repetirSemana : null;
      if (!fn) return;
      var r; try{ r = fn(op); }catch(e){ r = {ok: false, msg: 'Não consegui fazer isso agora.'}; }
      var d = document.createElement('div'); d.className = 'mka-m mka-op' + (r.ok ? '' : ' erro'); d.textContent = r.msg;
      if (r.desfazer){ var bt2 = document.createElement('button'); bt2.type = 'button'; bt2.textContent = '↩️ Desfazer';
        bt2.addEventListener('click', function(){ try{ r.desfazer(); }catch(e){} bt2.remove(); d.textContent = '↩️ Desfeito: voltei a pôr como estava.'; d.classList.add('erro'); });
        d.appendChild(document.createElement('br')); d.appendChild(bt2); }
      msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight;
      hist.push({role: 'user', text: '[resultado na app: ' + r.msg + ']', oculto: true});
    });
    guarda();
  }

  /* ---------- instalar a assistente no ecrã inicial (cartão no chat) ---------- */
  var INST_K = 'mka_inst_cartao';
  function instalado(){ try { return matchMedia('(display-mode: standalone)').matches || (window.top !== window && window.top.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (e) { return false; } }
  function instalarAssistente(){
    if (PESSOAL && window.parent !== window){ try { window.parent.postMessage({mka: 'instalar'}, location.origin); return; } catch (e) {} }
    var u = new URL('../assistente/?instalar=1', location.href).href;
    var w = window.open(u, '_blank'); if (!w) location.href = u;
  }
  function cartaoInstalar(forcar){
    if (MODO === 'site' || !msgs) return;
    if (!forcar && (instalado() || localStorage.getItem(INST_K))) return;
    var velho = msgs.querySelector('.mka-inst'); if (velho) velho.remove();
    var d = document.createElement('div'); d.className = 'mka-m mka-inst';
    d.innerHTML = '<img src="' + new URL('../assistente/icon-192.png?v=3', location.href).href + '" alt="">'
      + '<div><b>Ter a assistente no ecrã inicial</b><small>Um ícone só da assistente no seu telemóvel: toca e fala comigo logo, e eu lembro-o das coisas na hora.</small>'
      + '<div class="bt"><button type="button" class="s">📲 Instalar no ecrã inicial</button><button type="button" class="n">Agora não</button></div></div>';
    d.querySelector('.s').addEventListener('click', instalarAssistente);
    d.querySelector('.n').addEventListener('click', function(){ localStorage.setItem(INST_K, '1'); d.remove(); });
    msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight;
  }
  var PEDE_INST = /(instal|atalho|baixar|descarregar|ecr[ãa] (inicial|principal)|tela inicial)/i;

  /* ---------- assistente pessoal (ecrã inicial): abre em ecrã inteiro ---------- */
  var PESSOAL = /(^|[?&])assistente=1(&|$)/.test(location.search);
  function iniciarPessoal(){
    if (!PESSOAL) return;
    painel.classList.add('full');
    var tenta = 0, t = setInterval(function(){
      tenta++;
      var pronto = MODO === 'site' || document.body.classList.contains('logado');
      if (pronto && painel.hidden){ clearInterval(t); abrir(); }
      if (tenta > 120) clearInterval(t);
    }, 500);
  }

  /* ---------- agendados: lembretes e tarefas para uma data/hora ---------- */
  var AG_K = 'mka_agenda_' + MODO;
  function lerAgenda(){ try{ return JSON.parse(localStorage.getItem(AG_K) || '[]'); }catch(e){ return []; } }
  function gravarAgenda(l){ try{ localStorage.setItem(AG_K, JSON.stringify(l.slice(-60))); }catch(e){} }
  function isoLocal(d){ var o = -d.getTimezoneOffset(), s = o >= 0 ? '+' : '-', p = function(n){ return String(Math.floor(Math.abs(n))).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + s + p(o / 60) + ':' + p(o % 60); }
  function dataBonita(ms){ var d = new Date(ms); return d.toLocaleDateString('pt-PT', {weekday:'short', day:'2-digit', month:'2-digit'}) + ' às ' + d.toLocaleTimeString('pt-PT', {hour:'2-digit', minute:'2-digit'}); }
  function notificar(txt){
    try{
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      var op = {body: txt, icon: new URL('../assistente/icon-192.png', location.href).href, badge: new URL('../assistente/icon-192.png', location.href).href, tag: 'mka-' + Date.now()};
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function(r){ if (r && r.showNotification) r.showNotification('Assistente MkonPay', op); else new Notification('Assistente MkonPay', op); });
      else new Notification('Assistente MkonPay', op);
    }catch(e){}
  }
  function pedirNotificacoes(){ try{ if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(function(){}); }catch(e){} }
  var fila = [];
  function correrAgendado(it, atrasado){
    var quando = new Date(it.quando).toLocaleTimeString('pt-PT', {hour:'2-digit', minute:'2-digit'});
    notificar((it.tipo === 'tarefa' ? '⚡ Tarefa: ' : '⏰ Lembrete: ') + it.texto);
    if (painel.hidden && !mini) abrir();
    var d = document.createElement('div'); d.className = 'mka-m agenda'; d.textContent = (it.tipo === 'tarefa' ? '⚡ Tarefa agendada' : '⏰ Lembrete') + (atrasado ? ' (era para as ' + quando + ')' : '') + ': ' + it.texto; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight;
    var pedido = it.tipo === 'tarefa' && agente
      ? '[TAREFA AGENDADA' + (atrasado ? ' (estava marcada para as ' + quando + ')' : '') + '] Faz agora na app: ' + it.texto
      : '[LEMBRETE AGENDADO' + (atrasado ? ' (era para as ' + quando + ')' : '') + '] Lembra o utilizador disto numa frase curta e simpática, em voz alta: ' + it.texto + (it.tipo === 'tarefa' ? ' (o modo agente está desligado: pergunta se quer que o faças)' : '');
    fila.push(pedido); processarFila();
  }
  function processarFila(){ if (ocupado || !fila.length) return; enviar(fila.shift(), null, null, true); }
  function verAgenda(arranque){
    var l = lerAgenda(), agora = Date.now(), mudou = false;
    l.forEach(function(it){ if (!it.feito && it.quando <= agora){ it.feito = true; mudou = true; correrAgendado(it, arranque || agora - it.quando > 120000); } });
    if (mudou) gravarAgenda(l);
    processarFila();
  }
  function iniciarAgenda(){
    if (MODO === 'site') return;
    setTimeout(function(){ verAgenda(true); }, 4000);
    setInterval(function(){ verAgenda(false); }, 15000);
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) verAgenda(false); });
  }
  function aplicarAgenda(ag){
    if (!ag) return; var l = lerAgenda(), msg = [];
    (ag.cancelar || []).forEach(function(id){ var i = l.findIndex(function(x){ return x.id === id; }); if (i >= 0){ msg.push('❌ Cancelado: ' + l[i].texto); l.splice(i, 1); } });
    (ag.novos || []).forEach(function(n){ var ms = Date.parse(n.quando); if (!ms || !n.texto) return; var it = {id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), quando: ms, texto: String(n.texto).slice(0, 300), tipo: n.tipo === 'tarefa' ? 'tarefa' : 'lembrete', feito: false};
      l.push(it); msg.push('📅 Agendado para ' + dataBonita(ms) + ': ' + it.texto); });
    gravarAgenda(l);
    msg.forEach(function(t){ var d = document.createElement('div'); d.className = 'mka-m agenda'; d.textContent = t; msgs.appendChild(d); });
    if (msg.length){ msgs.scrollTop = msgs.scrollHeight; pedirNotificacoes(); }
  }

  /* ---------- lógica ---------- */
  var bt, robBt, robTopo, fala, msgs, form, txt, ola, mao, prev, estado, somBt;
  var mini = false;
  function avAtivo(){ return mini ? robBt : robTopo; }
  function minimizar(){
    mini = true; painel.classList.add('mini'); bt.setAttribute('aria-expanded', 'false');
    bt.classList.toggle('vivo', !!modoVoz);
    if (modoVoz){ fala.classList.add('on', 'fixa'); fala.textContent = estadoV === 'ouve' ? '🎙️ Continuo a ouvir…' : estadoV === 'fala' ? '🔊 A falar…' : '⏳ A pensar…'; }
    else falaBalao('Estou aqui em baixo 😊 Toque para voltar.', 2500);
  }
  // esconder a assistente no telemóvel: some o boneco e fica só uma aba pequena na borda direita para o trazer de volta
  var volta = null;
  function esconder(){
    if (!painel.hidden) fechar();
    pilha.classList.add('oculto'); try{ localStorage.setItem('mka_oculto', '1'); }catch(e){}
    if (!volta){
      volta = document.createElement('button'); volta.type = 'button'; volta.id = 'mka-volta'; volta.className = 'mka';
      volta.setAttribute('aria-label', 'Mostrar a assistente'); volta.title = 'Mostrar a assistente'; volta.innerHTML = ICON.chat;
      volta.addEventListener('click', function(){ mostrarAssistente(true); });
      document.body.appendChild(volta);
    }
    volta.classList.toggle('aviso', bt.hasAttribute('data-n'));
    volta.classList.add('on');
  }
  function mostrarAssistente(abrirJa){
    pilha.classList.remove('oculto'); try{ localStorage.removeItem('mka_oculto'); }catch(e){}
    if (volta) volta.classList.remove('on', 'aviso');
    if (abrirJa) falaBalao('Voltei! 😊 Toque em mim quando precisar.', 2600);
  }
  function restaurar(){
    mini = false; painel.classList.remove('mini'); bt.setAttribute('aria-expanded', 'true'); bt.classList.remove('vivo', 'fala');
    fala.classList.remove('on', 'fixa'); msgs.scrollTop = msgs.scrollHeight;
  }
  var hist = [], imgDados = null, falar = false, ocupado = false, agente = false, ultimaImg = null;
  try{ agente = MODO !== 'site' && localStorage.getItem('mka_agente') !== '0'; }catch(e){}
  try{ hist = JSON.parse(sessionStorage.getItem(CHAVE) || '[]'); }catch(e){}
  falar = true; try{ falar = localStorage.getItem('mka_voz2') !== '0'; }catch(e){}
  var guarda = function(){ try{ sessionStorage.setItem(CHAVE, JSON.stringify(hist.slice(-30))); }catch(e){} };
  var sessao = (function(){ try{ var x = sessionStorage.getItem('mka_s'); if(!x){ x = Math.random().toString(36).slice(2,8).toUpperCase(); sessionStorage.setItem('mka_s', x); } return x; }catch(e){ return ''; } })();

  function classeTemp(el, c, ms){ el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); setTimeout(function(){ el.classList.remove(c); }, ms); }
  /* ---------- avatar com olhos e boca animados (sobre a fotografia) ---------- */
  var AV_IMG = new Image(), avPronto = false, AVS = [];
  var OLHOS = [
    {cx:118, cy:114.6, rx:10.6, ry:3.5, ix:117.6, iy:114.4, r:4.4, mx:3, my:.8},
    {cx:173, cy:114.2, rx:10.6, ry:3.5, ix:172.4, iy:114, r:4.4, mx:3, my:.8}
  ];
  // assistente (mulher): sorriso aberto; a boca abre a partir da linha dos dentes de cima
  var BOCA = {cx:147, meia:27, y0:176.5, curva:8.5, y1:200, x0:112, x1:184, max:4.4};
  // zona da boca trabalhada à parte e fundida com bordas suaves (sem cortes nem 'boca de fantoche')
  var BZ = {x:110, y:152, w:76, h:52, cy:177, rx:36, ry:21}, bocaCv = document.createElement('canvas'), bocaG = null;
  bocaCv.width = BZ.w; bocaCv.height = BZ.h;
  AV_IMG.onload = function(){ avPronto = true; amostrarCores(); };
  AV_IMG.src = '/assets/assistente-avatar.png?v=2';
  var OLHOS_IMG = new Image(), olhosOk = false; OLHOS_IMG.onload = function(){ olhosOk = true; }; OLHOS_IMG.src = '/assets/assistente-olhos.png?v=1';
  function amostrarCores(){
    try{
      var c = document.createElement('canvas'); c.width = AV_IMG.width; c.height = AV_IMG.height; var g = c.getContext('2d'); g.drawImage(AV_IMG, 0, 0);
      var px = function(x, y){ var d = g.getImageData(Math.round(x) - 1, Math.round(y) - 1, 3, 3).data, r = 0, gg = 0, b = 0; for (var k = 0; k < 36; k += 4){ r += d[k]; gg += d[k+1]; b += d[k+2]; } return 'rgb(' + Math.round(r/9) + ',' + Math.round(gg/9) + ',' + Math.round(b/9) + ')'; };
      OLHOS.forEach(function(o){ o.pele = px(o.cx + 3, o.cy + o.ry + 5); o.escl = px(o.ix + o.r + 2.4, o.iy + .6); });
    }catch(e){}
  }
  /* ---------- sincronização labial com fotografias reais (visemas) e expressão conforme o texto ----------
     As bocas e as expressões são recortes reais da assistente a falar (assets/assistente-visemas.png), alinhados à fotografia.
     Pelo TEXTO: cada letra vira uma forma de boca (a, é, i, ó, u, m/b/p, f/v…) numa linha do tempo; essa linha só avança
     enquanto há som (assim as pausas e vírgulas ficam no sítio certo). Pelo SOM: a força da voz decide quanto a boca abre.
     A expressão (sorriso, dúvida, pena, riso) vem de cada frase do texto. */
  var VIS_IMG = new Image(), visOk = false, falaTxt = null;
  VIS_IMG.onload = function(){ visOk = true; }; VIS_IMG.src = '/assets/assistente-visemas.webp?v=1';
  var VIS_MAPA = {"boca":{"x":102,"y":144,"w":90,"h":66,"q":{"R":[0,0],"M":[90,0],"A":[180,0],"E":[270,0],"I":[360,0],"O":[450,0],"U":[540,0],"F":[630,0]}},"rosto":{"x":78,"y":86,"w":132,"h":58,"q":{"sorriso":[0,66],"duvida":[132,66],"pena":[264,66],"riso":[396,66]}}}, proxTexto = null;
  function visemaDe(c){
    if ('aá'.indexOf(c) >= 0) return 'A'; if ('eé'.indexOf(c) >= 0) return 'E'; if ('iíy'.indexOf(c) >= 0) return 'I';
    if ('oó'.indexOf(c) >= 0) return 'O'; if ('uú'.indexOf(c) >= 0) return 'U'; if ('mbp'.indexOf(c) >= 0) return 'M';
    if ('fv'.indexOf(c) >= 0) return 'F'; if ('szcçxj'.indexOf(c) >= 0) return 'I'; if ('tdnlr'.indexOf(c) >= 0) return 'E';
    if ('gkqh'.indexOf(c) >= 0) return 'A'; if (/[0-9]/.test(c)) return 'O'; return null;
  }
  function exprFrase(f){
    if (/\?\s*$/.test(f)) return 'duvida';
    if (/desculp|lament|infelizmente|n[aã]o consegui|n[aã]o foi poss|erro|problema|falhou|ups\b|sorry|unfortunately/i.test(f)) return 'pena';
    if (/haha|😂|😄|fant[aá]stico|parab[eé]ns|excelente|incr[ií]vel|uau/i.test(f)) return 'riso';
    return 'sorriso';
  }
  function prepararFala(texto){
    texto = String(texto || '').replace(/https?:\/\/\S+/g, ' ').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '');
    var frases = texto.match(/[^.!?…]+[.!?…]*/g) || [texto], seq = [], tot = 0;
    frases.forEach(function(f, fi){
      var ex = exprFrase(f), ant = null, s = f.toLowerCase();
      for (var i = 0; i < s.length; i++){
        var c = s[i], v = visemaDe(c), p;
        if (v){ p = 'AEIOU'.indexOf(v) >= 0 ? 1 : .65; if (v === ant && p < 1) continue; ant = v; }
        else if (/[,;:]/.test(c)){ v = 'R'; p = 2.2; ant = null; } else if (/[.!?…]/.test(c)){ v = 'R'; p = 3; ant = null; } else { v = 'R'; p = .35; ant = null; }
        seq.push({v: v, ini: tot, p: p, ex: ex}); tot += p;
      }
    });
    return {seq: seq, tot: tot, pos: 0, ult: 0, i: 0, ex: 0, exNome: seq.length ? seq[0].ex : 'sorriso'};
  }
  // avança a linha do tempo só enquanto há voz; devolve {v, prox, frac, ex}
  function passoFala(F, agora, abertura){
    if (!F || !F.seq.length) return null;
    var dt = F.ult ? Math.min(80, agora - F.ult) : 0; F.ult = agora;
    if (!F.vel){ var d = (F.dur || (F.tot * .075)) * .82; F.vel = F.tot / Math.max(.6, d) / 1000; }
    if (abertura > .06) F.pos = Math.min(F.tot - .01, F.pos + dt * F.vel);
    while (F.i < F.seq.length - 1 && F.seq[F.i + 1].ini <= F.pos) F.i++;
    while (F.i > 0 && F.seq[F.i].ini > F.pos) F.i--;
    var a = F.seq[F.i], b = F.seq[Math.min(F.seq.length - 1, F.i + 1)];
    return {v: a.v, prox: b.v, frac: Math.max(0, Math.min(1, (F.pos - a.ini) / a.p)), ex: a.ex};
  }
  function desenharVisemas(g, av, agora, amp){
    var M = VIS_MAPA, F = av.fala ? falaTxt : null, aa = amp ? amp.a : 0;
    // expressão: entra devagar quando fala e sai devagar quando acaba
    var alvoEx = F ? 1 : 0; av.exA = (av.exA || 0) + (alvoEx - (av.exA || 0)) * (alvoEx ? .08 : .04);
    var p = F ? passoFala(F, agora, aa) : null;
    if (p) av.exNome = p.ex;
    if (av.exA > .02 && av.exNome && M.rosto.q[av.exNome]){
      var q = M.rosto.q[av.exNome]; g.globalAlpha = Math.min(1, av.exA);
      g.drawImage(VIS_IMG, q[0], q[1], M.rosto.w, M.rosto.h, M.rosto.x, M.rosto.y, M.rosto.w, M.rosto.h); g.globalAlpha = 1;
    }
    // boca: abre com a força da voz; a forma vem do texto (ou do som, se não houver texto)
    av.ab = (av.ab || 0) + ((av.fala ? Math.min(1, aa * 1.5) : 0) - (av.ab || 0)) * .45;
    if (av.ab < .02 && !av.fala) return false;
    var forma = p ? p.v : (amp && amp.r > .45 ? 'O' : amp && amp.w > .45 ? 'E' : 'A'), prox = p ? p.prox : forma, fr = p ? p.frac : 0;
    if (forma === 'R') { forma = prox === 'R' ? 'R' : prox; fr = 0; }
    var B = M.boca, desenha = function(nome, al){ var qq = B.q[nome] || B.q.A; if (al <= .01) return; g.globalAlpha = al; g.drawImage(VIS_IMG, qq[0], qq[1], B.w, B.h, B.x, B.y, B.w, B.h); };
    desenha('R', 1);                                     // lábios fechados por baixo
    var abre = forma === 'M' ? 0 : av.ab;                // m/b/p fecham sempre
    desenha(forma, abre * (1 - fr * .5));
    if (prox !== forma && prox !== 'R' && prox !== 'M') desenha(prox, abre * fr * .5);
    g.globalAlpha = 1;
    return true;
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
    var usouVis = visOk && desenharVisemas(g, this, agora, amp);
    var d = this.boca * BOCA.max * (1 - .35 * this.larg), sx = 1 + .07 * this.larg - .16 * this.red, x;
    if (!usouVis && (d > .15 || Math.abs(sx - 1) > .01)){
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
      if ((Math.abs(dx) > .15 || Math.abs(dy) > .15) && !(self.exA > .3)){
        g.save(); g.beginPath(); g.ellipse(o.cx, o.cy, o.rx, o.ry, 0, 0, Math.PI * 2); g.clip();
        g.fillStyle = '#d9cdc6'; g.beginPath(); g.arc(o.ix, o.iy, o.r + .9, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(o.ix + dx, o.iy + dy, o.r + .5, 0, Math.PI * 2); g.clip();
        g.drawImage(AV_IMG, o.ix - o.r - 1, o.iy - o.r - 1, 2 * o.r + 2, 2 * o.r + 2, o.ix - o.r - 1 + dx, o.iy - o.r - 1 + dy, 2 * o.r + 2, 2 * o.r + 2);
        g.restore();
      }
      if (pb > 0 && !olhosOk){
        g.save(); g.beginPath(); g.ellipse(o.cx, o.cy, o.rx + .6, o.ry + .9, 0, 0, Math.PI * 2); g.clip();
        g.fillStyle = o.pele || '#c9a08a'; g.fillRect(o.cx - o.rx - 2, o.cy - o.ry - 2, 2 * o.rx + 4, (2 * o.ry + 3) * pb); g.restore();
      }
    });
    // piscar: mistura a fotografia real dos olhos fechados (sem bordas desenhadas)
    if (pb > 0 && olhosOk){ g.globalAlpha = Math.min(1, pb * 1.15); g.drawImage(OLHOS_IMG, 0, 0); g.globalAlpha = 1; }
  };
  /* som: Web Audio com analisador para sincronizar a boca */
  var ac = null, an = null, abuf = null, fbuf = null, fonte = null, avFala = null, sint = 0, ultQ = 0, cache = {};
  function audioCtx(){
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    if (!ac){ ac = new C(); an = ac.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .35; abuf = new Float32Array(an.fftSize); fbuf = new Float32Array(an.frequencyBinCount); an.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume(); return ac;
  }
  (function(){ var desb = function(){ try{ audioCtx(); }catch(e){} if (ac && ac.state === 'running'){ ['pointerdown','keydown','touchend'].forEach(function(e){ document.removeEventListener(e, desb, true); }); } };
    ['pointerdown','keydown','touchend'].forEach(function(e){ document.addEventListener(e, desb, true); }); })();
  function pararVoz(){
    if (fonte){ try{ fonte.onended = null; fonte.stop(); }catch(e){} fonte = null; }
    sint = 0; falaTxt = null; AVS.forEach(function(a){ a.fala = false; a.cv.parentNode.classList.remove('fala'); });
    try{ if (window.speechSynthesis) speechSynthesis.cancel(); }catch(e){}
  }
  function tocar(ab, av, fim){
    pararVoz(); if (!ac) return;
    var s = ac.createBufferSource(); s.buffer = ab; s.connect(an); fonte = s; avFala = av; av.fala = true; av.cv.parentNode.classList.add('fala');
    falaTxt = proxTexto ? prepararFala(proxTexto) : null; if (falaTxt) falaTxt.dur = ab.duration * 1000; proxTexto = null;
    s.onended = function(){ if (fonte === s){ fonte = null; av.fala = false; falaTxt = null; av.cv.parentNode.classList.remove('fala'); } if (fim) fim(); };
    if (ac.state !== 'running'){ ac.resume().then(function(){ if (fonte === s) s.start(); }).catch(function(){ if (fim) fim(); }); return; }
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
    var lg = emPt() ? 'pt' : String(IDIOMA.code || 'pt').slice(0, 5); nome = nome + (lg === 'pt' ? '' : ':' + lg);
    if (cache[nome]) return cache[nome];
    // frase fixa com a voz da assistente (Leda; gerada uma vez no servidor e guardada também neste navegador)
    var k = 'mka_frase_v8_' + nome, guard = null; try{ guard = JSON.parse(localStorage.getItem(k) || 'null'); }catch(e){}
    cache[nome] = (guard && (guard.audio || guard.mp3) ? Promise.resolve(guard)
      : fetch(URL_VOZ, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({frase: nome.split(':')[0], lang: lg})})
          .then(function(r){ return r.json().then(function(d){ if (!r.ok || !(d.audio || d.mp3)) throw 0; try{ localStorage.setItem(k, JSON.stringify(d)); }catch(e){} return d; }); }))
      .then(paraBuffer);
    cache[nome].catch(function(){ delete cache[nome]; });
    return cache[nome];
  }
  function emPt(){ return !(window.IDIOMA && IDIOMA.code && IDIOMA.code !== 'pt'); }
  // voz do aparelho só como recurso; a assistente é mulher: prefere sempre uma voz feminina
  function vozAparelho(texto, av, lang, fim){
    if (!window.speechSynthesis){ if (fim) fim(); return false; }
    var vs = speechSynthesis.getVoices(), L = (lang || 'pt').slice(0, 2);
    if (!vs.length && !vozAparelho._esperou){ vozAparelho._esperou = 1; var feito = 0, seg = function(){ if (feito) return; feito = 1; if (!vozAparelho(texto, av, lang, fim) && fim) fim(); };
      try{ speechSynthesis.addEventListener('voiceschanged', seg, {once: true}); }catch(e){} setTimeout(seg, 1200); return true; }
    var daL = vs.filter(function(x){ return x.lang.replace('_', '-').slice(0, 2).toLowerCase() === L; });
    var pref = L === 'pt' ? daL.filter(function(x){ return /pt.PT/i.test(x.lang.replace('_', '-')); }).concat(daL) : daL;
    var masc = /duarte|daniel|ant[oó]nio|jorge|diogo|\bmale|mascul|homem|thiago|fabio|felipe|ricardo|joão|joao|guy|davis|ryan|eric|pmj|jmn|ptd/i;
    var v = pref.find(function(x){ return /joana|raquel|catarina|helena|in[eê]s|maria|luciana|francisca|fernanda|female|feminin|mulher|zira|samantha|sfs|jfb|afs/i.test(x.name); }) || pref.find(function(x){ return !masc.test(x.name); }) || pref[0];
    try{ pararVoz(); var u = new SpeechSynthesisUtterance(texto.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\*/g, '')); if (v){ u.voice = v; u.lang = v.lang; } else u.lang = L === 'pt' ? 'pt-PT' : (lang || 'en'); u.rate = 1.07; u.pitch = 1.05;
      u.onstart = function(){ avFala = av; av.fala = true; sint = 1; falaTxt = prepararFala(texto); falaTxt.dur = texto.length * 62; }; u.onend = function(){ av.fala = false; sint = 0; falaTxt = null; if (fim) fim(); }; speechSynthesis.speak(u); return true; }catch(e){ if (fim) fim(); return false; }
  }
  function dizer(nome, texto, av){
    proxTexto = texto;
    if (!audioCtx()) return;
    frase(nome).then(function(ab){ tocar(ab, av); }).catch(function(){ if (!emPt()) vozAparelho(texto, av, IDIOMA.code); });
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
    robTopo = new Avatar(painel.querySelector('.mka-av .mka-cv'), [56, 24, 180, 180]);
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

    bt.addEventListener('click', function(){ if (mini) restaurar(); else painel.hidden ? abrir() : fechar(); });
    document.getElementById('mka-min').addEventListener('click', minimizar);
    var escBt = document.getElementById('mka-esc');
    if (escBt) escBt.addEventListener('click', function(e){ e.stopPropagation(); esconder(); });
    try{ if (!PESSOAL0 && localStorage.getItem('mka_oculto') === '1' && matchMedia('(max-width:899px)').matches) esconder(); }catch(e){}
    // um aviso novo com a assistente escondida acende um ponto vermelho na aba
    new MutationObserver(function(){ if (volta) volta.classList.toggle('aviso', bt.hasAttribute('data-n')); }).observe(bt, {attributes: true, attributeFilter: ['data-n']});
    document.getElementById('mka-fechar').addEventListener('click', fechar);
    addEventListener('keydown', function(e){ if (e.key === 'Escape' && !painel.hidden) fechar(); });
    var agBt = document.getElementById('mka-ag');
    if (agBt){
      var mostraAg = function(){ agBt.setAttribute('aria-pressed', String(agente)); document.getElementById('mka-agbar').hidden = !agente; };
      mostraAg();
      agBt.addEventListener('click', function(){ agente = !agente; try{ localStorage.setItem('mka_agente', agente ? '1' : '0'); }catch(e){} mostraAg();
        bolha('assistant', agente ? 'Modo agente ligado ⚡ Agora posso usar a app por si: abrir menus, registar horas, lançar entradas e saídas, criar obras, ver resumos… É só pedir, por escrito ou por voz. Para apagar ou pagar, peço sempre a sua confirmação. Enquanto estiver ligado, eu vejo o ecrã da app para saber o que fazer.' : 'Modo agente desligado. Continuo aqui para explicar e ajudar.'); });
    }
    somBt.addEventListener('click', function(){ falar = !falar; somBt.setAttribute('aria-pressed', String(falar)); try{ localStorage.setItem('mka_voz2', falar ? '1' : '0'); }catch(e){} if (!falar) pararVoz(); });

    // imagem
    var file = document.getElementById('mka-file');
    document.getElementById('mka-clip').addEventListener('click', function(){ file.click(); });
    file.addEventListener('change', function(){ var f = file.files && file.files[0]; file.value = ''; if (f) reduzirImagem(f); });
    document.getElementById('mka-tirar').addEventListener('click', function(){ imgDados = null; prev.hidden = true; });
    // áudio
    document.getElementById('mka-mic').addEventListener('click', alternarGravacao);
    var envBt = document.getElementById('mka-env');
    var atualizaEnv = function(){ var temTxt = !!txt.value.trim() || !!imgDados; envBt.classList.toggle('voz', !temTxt); envBt.innerHTML = temTxt ? ICON.seta : ICON.onda;
      envBt.setAttribute('aria-label', temTxt ? 'Enviar' : 'Conversar por voz'); envBt.title = temTxt ? 'Enviar' : 'Conversar por voz'; };
    txt.addEventListener('input', atualizaEnv); window.__mkaEnv = atualizaEnv;
    form.addEventListener('submit', function(e){ e.preventDefault(); if (MODO !== 'site' && lerAgenda().length) pedirNotificacoes(); if (txt.value.trim() || imgDados){ enviar(txt.value.trim(), null); atualizaEnv(); } else if (modoVoz) terminarModoVoz(); else iniciarModoVoz(); });
    document.getElementById('mka-vozfim').addEventListener('click', terminarModoVoz);
    // tocar na bola: começa a gravar já (ou envia já o que disse), mesmo que a deteção automática não tenha apanhado a voz
    var orbeB = document.getElementById('mka-orbe'); orbeB.setAttribute('role', 'button'); orbeB.tabIndex = 0; orbeB.setAttribute('aria-label', 'Tocar para falar ou enviar');
    orbeB.addEventListener('click', function(){ if (!modoVoz || estadoV !== 'ouve') return; if (gravaV) acabarGravar(false, true); else { comecarGravar(); vozMs = 400; } });
  }

  function abrir(){
    painel.hidden = false; bt.setAttribute('aria-expanded', 'true'); fala.classList.remove('on');
    // animação de boas-vindas: painel salta, avatar aparece com brilhos e onda de luz, sorri e fala
    audioCtx();
    if (!reduzir){ classeTemp(painel, 'abre', 900); setTimeout(function(){ brilhos(painel.querySelector('.mka-av')); }, 300); classeTemp(bt.querySelector('.mka-fx'), 'on', 1600); }
    var deNovo = hist.length > 0;
    if (MODO !== 'site'){
      // painéis: "Bom dia, <nome>!" conforme a hora do aparelho, dito em voz alta; depois lê as notificações
      if (!msgs.childElementCount) hist.forEach(function(m){ if (m.oculto) return; var b = bolha(m.role, m.text, m.img); juntarImagens(b, m.imgs); });
      if (Date.now() - ultimaSauda > 20 * 60000){
        var esc0 = digita();
        setTimeout(function(){ esc0.remove(); saudar(deNovo, lerAvisos); if (!deNovo) cartaoInstalar(); }, reduzir ? 0 : 500);
      } else setTimeout(lerAvisos, 400);
    } else {
    ola.textContent = deNovo ? 'Olá de novo! Em que posso ajudar? 😊' : 'Olá! Em que posso ajudar? 😊';
    setTimeout(function(){ dizer(deNovo ? 'ola2' : 'ola', ola.textContent, robTopo); }, reduzir ? 0 : 350);
    ola.classList.add('on'); clearTimeout(ola._t); ola._t = setTimeout(function(){ ola.classList.remove('on'); }, 2600);
    if (!msgs.childElementCount){
      if (!hist.length){ var esc = digita(); setTimeout(function(){ esc.remove(); bolha('assistant', BOAS[MODO] || BOAS.site); cartaoInstalar(); }, reduzir ? 0 : 700); }
      else hist.forEach(function(m){ if (m.oculto) return; var b = bolha(m.role, m.text, m.img); juntarImagens(b, m.imgs); });
    }
    }
    setTimeout(function(){ txt.focus(); }, 250);
  }
  function fechar(){
    terminarModoVoz(); mini = false; painel.classList.remove('mini'); fala.classList.remove('fixa');
    painel.hidden = true; bt.setAttribute('aria-expanded', 'false'); bt.focus();
    pararGravacao(true);
    // animação de despedida: o avatar salta, as faíscas piscam e agradece em voz alta
    pararVoz(); audioCtx();
    if (!reduzir){ classeTemp(bt.querySelector('.mka-pes'), 'salta', 900); classeTemp(bt.querySelector('.mka-fx'), 'on', 1600); }
    falaBalao('Obrigada! Estou sempre à disposição 😊', 3600);
    dizer('obg', 'Obrigada! Estou sempre à disposição', robBt);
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
      imgDados = c.toDataURL('image/jpeg', .82); prev.querySelector('img').src = imgDados; prev.hidden = false; estado.textContent = ''; txt.focus(); if (window.__mkaEnv) __mkaEnv();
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
  function lerVoz(t, token, fim, forcar){
    proxTexto = t;
    var acabou = function(){ if (fim){ var f = fim; fim = null; f(); } };
    if ((!falar && !modoVoz && !forcar) || !t){ acabou(); return; }
    var meu = ++pedidoVoz; if (!audioCtx()){ acabou(); return; }
    var lg = emPt() ? 'pt' : IDIOMA.code;
    var nuvemOff = 0; try{ nuvemOff = +localStorage.getItem('mka_nuvem_off') || 0; }catch(e){}
    var aparelho = function(){ estado.textContent = ''; if (modoVoz) vozEstado('fala', 'A falar…'); if (!vozAparelho(t, avAtivo(), lg, acabou)) acabou(); };
    if (!token || Date.now() < nuvemOff){ aparelho(); return; }
    if (!modoVoz) estado.textContent = '🔊 A preparar a voz…'; else vozEstado('pensa', 'A preparar a resposta…');
    // a voz da nuvem (Gemini, voz Leda) tem 9 s para chegar; se não chegar, fala com a voz do telemóvel
    var desistiu = false, tempo = setTimeout(function(){ if (meu !== pedidoVoz) return; desistiu = true; aparelho(); }, 9000);
    fetch(URL_VOZ, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({tts: t, token: token, pt: emPt(), lang: lg})})
      .then(function(r){ return r.json().then(function(d){ if (!r.ok || !(d.audio || d.mp3)) throw 0; return d; }); })
      .then(paraBuffer)
      .then(function(ab){ clearTimeout(tempo); if (desistiu || meu !== pedidoVoz || painel.hidden){ return; } estado.textContent = ''; if (modoVoz) vozEstado('fala', 'A falar…'); tocar(ab, avAtivo(), acabou); })
      .catch(function(){ clearTimeout(tempo); if (!desistiu){ try{ localStorage.setItem('mka_nuvem_off', String(Date.now() + 60000)); }catch(e){} } if (desistiu || meu !== pedidoVoz) return; aparelho(); });
  }

  /* ---------- conversa por voz (como no ChatGPT): ouve, responde em voz alta e volta a ouvir ---------- */
  var modoVoz = false, micStream = null, micAn = null, micBuf = null, vadT = null, recV = null, pedV = [], gravaV = false, falaMs = 0, silMs = 0, ruido = .01, calib = 0, inicioV = 0, estadoV = '';
  function vozEstado(tipo, txtE, sub){
    estadoV = tipo;
    if (mini){ bt.classList.add('vivo'); bt.classList.toggle('fala', tipo === 'fala'); fala.classList.add('on', 'fixa'); fala.textContent = tipo === 'ouve' ? '🎙️ Continuo a ouvir…' : tipo === 'fala' ? '🔊 A falar…' : '⏳ ' + txtE; } var bar = document.getElementById('mka-vozbar'); bar.classList.toggle('pensa', tipo === 'pensa');
    document.getElementById('mka-vozest').innerHTML = txtE + '<small>' + (sub || (tipo === 'ouve' ? 'Fale à vontade (ou toque na bola para gravar)' : tipo === 'fala' ? 'Pode responder quando eu acabar' : 'Um momento…')) + '</small>';
  }
  function iniciarModoVoz(){
    if (modoVoz) return; if (!navigator.mediaDevices || !window.MediaRecorder){ estado.textContent = 'Este navegador não permite conversa por voz. Escreva a sua pergunta.'; return; }
    audioCtx();
    navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true, autoGainControl:true, channelCount:1}}).then(function(st){
      micStream = st; var src = ac.createMediaStreamSource(st); micAn = ac.createAnalyser(); micAn.fftSize = 2048; micAn.smoothingTimeConstant = 0;
      micBuf = new Float32Array(micAn.fftSize); micF = new Float32Array(micAn.frequencyBinCount); src.connect(micAn);
      modoVoz = true; document.getElementById('mka-vozbar').hidden = false; pararVoz(); ouvir();
    }).catch(function(){ estado.textContent = 'Sem acesso ao microfone. Autorize o microfone no navegador.'; });
  }
  /* deteção de voz humana: tom de voz (70–400 Hz), energia na banda da fala e espectro não plano.
     Vento e ruído (espectro plano ou só graves) e música contínua (sem as pausas entre sílabas) não contam. */
  var micF = null, janelaV = [], picoV = 0, ultVale = 0, vozMs = 0, vales = 0, ultVoz = 0, ultSom = 0;
  function vozHumana(rms, lim){
    if (rms < lim) return false;
    var sr = ac.sampleRate, n = micBuf.length, minL = Math.floor(sr / 400), maxL = Math.min(n >> 1, Math.floor(sr / 70)), e0 = 0, i, L;
    for (i = 0; i < n; i++) e0 += micBuf[i] * micBuf[i];
    var melhor = 0;
    for (L = minL; L <= maxL; L++){ var soma = 0; for (i = 0; i < n - L; i += 2) soma += micBuf[i] * micBuf[i + L]; var r = soma / (e0 * (n - L) / (2 * n) + 1e-9); if (r > melhor) melhor = r; }
    micAn.getFloatFrequencyData(micF);
    var hz = sr / micAn.fftSize, tot = 0, banda = 0, sl = 0, sp = 0, c = 0;
    for (var k = 1; k < micF.length; k++){ var f = k * hz; if (f < 80 || f > 8000) continue; var pw = Math.pow(10, micF[k] / 10) + 1e-14; tot += pw;
      if (f >= 250 && f <= 3800) banda += pw; if (f >= 300 && f <= 4000){ sl += Math.log(pw); sp += pw; c++; } }
    var plano = c ? Math.exp(sl / c) / (sp / c) : 1;
    var bd = banda / (tot + 1e-14);
    // tolerante: microfones de telemóvel (com redução de ruído) mudam o espectro; ruído e música são filtrados depois e no servidor
    return (melhor > .3 && bd > .3) || (bd > .5 && plano < .5);
  }
  function novoRec(){
    var tipo = ['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg'].find(function(t){ return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); }) || '';
    var r; try{ r = new MediaRecorder(micStream, tipo ? {mimeType: tipo, audioBitsPerSecond: 32000} : undefined); }catch(e){ return null; }
    var partes = []; r.ondataavailable = function(e){ if (e.data && e.data.size) partes.push(e.data); }; r._partes = partes; r._t = Date.now(); r.start(); return r;
  }
  // grava sempre em fundo (para não cortar a primeira sílaba) e renova a gravação enquanto ninguém fala
  function ouvir(){
    if (!modoVoz) return; vozEstado('ouve', 'A ouvir…'); gravaV = false; falaMs = 0; silMs = 0; calib = 0; janelaV = []; clearInterval(vadT);
    try{ if (recV && recV.state !== 'inactive'){ recV.onstop = null; recV.stop(); } }catch(e){} recV = novoRec();
    vadT = setInterval(function(){
      if (!modoVoz || estadoV !== 'ouve') return;
      micAn.getFloatTimeDomainData(micBuf); var q = 0; for (var i = 0; i < micBuf.length; i++) q += micBuf[i] * micBuf[i]; var rms = Math.sqrt(q / micBuf.length);
      var orbe = document.getElementById('mka-orbe'); orbe.style.transform = 'scale(' + (1 + Math.min(.45, rms * 8)).toFixed(3) + ')';
      if (calib < 10){ ruido = calib ? ruido * .8 + rms * .2 : rms; calib++; return; }
      var lim = Math.max(.008, ruido * 2), voz = vozHumana(rms, lim), agora = Date.now(); if (rms > lim) ultSom = agora;
      if (!gravaV){
        if (!voz) ruido = ruido * .97 + Math.min(rms, ruido * 3) * .03;
        janelaV.push(voz ? 1 : 0); if (janelaV.length > 8) janelaV.shift();
        if (janelaV.reduce(function(a, b){ return a + b; }, 0) >= 3) comecarGravar();
        else if (recV && agora - recV._t > 8000){ try{ recV.onstop = null; recV.stop(); }catch(e){} recV = novoRec(); }
      } else {
        // envelope: as pausas entre sílabas (vales) distinguem a fala de música ou de um som contínuo
        picoV = Math.max(rms, picoV * .93);
        if (rms < picoV * .45){ if (agora - ultVale > 120){ vales++; } ultVale = agora; }
        if (voz){ vozMs += 50; ultVoz = agora; }
        var falou = agora - inicioV, pausa = 1150 + Math.min(550, vozMs * .06);
        var continuo = voz && agora - ultVale > 2500;            // som sem pausas há 2,5 s: música ou ruído
        if ((agora - ultVoz > pausa && agora - ultSom > 450) || agora - ultVoz > pausa + 2000 || (continuo && falou > 8000) || falou > 60000) acabarGravar(continuo && falou > 8000);
      }
    }, 50);
  }
  function comecarGravar(){
    if (!recV) recV = novoRec(); if (!recV) return;
    gravaV = true; silMs = 0; inicioV = Date.now(); ultVoz = inicioV; ultSom = inicioV; ultVale = inicioV; vozMs = 200; vales = 0; picoV = 0;
    vozEstado('ouve', '🎙️ A gravar…', 'Faça uma pausa quando terminar (ou toque na bola para enviar)');
  }
  function acabarGravar(musica, forcar){
    var r = recV, dur = Date.now() - inicioV; recV = null; gravaV = false; estadoV = 'pensa'; clearInterval(vadT);
    var taxaVales = vales / Math.max(1, dur / 1000);
    var descartar = !forcar && ((musica && taxaVales < .8) || vozMs < 250 || (dur > 1200 && taxaVales < .7));
    if (!r){ ouvir(); return; }
    r.onstop = function(){
      if (!modoVoz) return;
      var blob = new Blob(r._partes, {type: r.mimeType || 'audio/webm'});
      if (descartar || blob.size < 2500){ ouvir(); return; }          // ruído, música, tosse…: continua a ouvir sem responder
      vozEstado('pensa', 'A pensar…');
      var fr = new FileReader(); fr.onload = function(){ enviar('', {data: String(fr.result).split(',')[1], tipo: blob.type}, function(){ if (modoVoz) ouvir(); }); }; fr.readAsDataURL(blob);
    };
    try{ r.stop(); }catch(e){ ouvir(); }
  }
  function terminarModoVoz(){
    if (!modoVoz) return; modoVoz = false; clearInterval(vadT); gravaV = false;
    try{ if (recV){ recV.onstop = null; recV.stop(); } }catch(e){} recV = null; try{ micStream.getTracks().forEach(function(t){ t.stop(); }); }catch(e){}
    micStream = null; document.getElementById('mka-vozbar').hidden = true; pararVoz(); pedidoVoz++;
    bt.classList.remove('vivo', 'fala'); if (mini){ fala.classList.remove('fixa'); falaBalao('Conversa por voz terminada.', 2000); }
  }

  /* imagens do ecrã que a assistente mostra */
  function zoom(src, leg){
    var z = document.createElement('div'); z.className = 'mka-zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', leg || 'Imagem');
    var im = document.createElement('img'); im.src = src; im.alt = leg || ''; var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Fechar';
    b.onclick = function(){ z.remove(); }; z.onclick = function(e){ if (e.target === z) z.remove(); }; z.appendChild(im); if (leg){ var p = document.createElement('div'); p.style.cssText = 'color:#e9e4ff;font-size:13px;text-align:center'; p.textContent = leg; z.appendChild(p); } z.appendChild(b); painel.appendChild(z); b.focus();
  }
  function juntarImagens(el, imgs){
    if (!imgs || !imgs.length) return; var w = document.createElement('div'); w.className = 'mka-imgs';
    imgs.slice(0, 3).forEach(function(m){ var b = document.createElement('button'); b.type = 'button'; b.title = 'Ver maior';
      var im = document.createElement('img'); im.src = m.url; im.alt = m.titulo || 'Ecrã da app'; im.loading = 'lazy'; var sp = document.createElement('span'); sp.textContent = m.titulo || '';
      b.appendChild(im); b.appendChild(sp); b.onclick = function(){ zoom(m.url, m.titulo); }; w.appendChild(b); });
    el.appendChild(w); msgs.scrollTop = msgs.scrollHeight;
  }

  /* ---------- modo agente: a assistente usa a app pelo utilizador ---------- */
  var REFS = [], rondas = 0;
  var PERIGO = /apagar|eliminar|excluir|remover|limpar tudo|repor|pagar|pago|marcar como pago|j[áa] paguei|aprovar|suspender|sair|terminar sess|cancelar (a )?conta|substituir|enviar ao cliente|enviar no whatsapp/i;
  function visivel(el){
    if (el.closest('#mka-painel,#mka-pilha')) return false;
    var r = el.getBoundingClientRect(); if (!r.width || !r.height) return false;
    var cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    return el.offsetParent !== null || cs.position === 'fixed';
  }
  var limpa = function(t, n){ return String(t || '').replace(/\s+/g, ' ').trim().slice(0, n); };
  function rotulo(el){
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)){
      var lb = el.id && document.querySelector('label[for="' + el.id + '"]'), pai = el.closest('label');
      var t = (lb && lb.innerText) || (pai && pai.innerText) || el.getAttribute('aria-label') || el.placeholder || el.name || '';
      if (!t){ var p = el.previousElementSibling; if (p && p.innerText) t = p.innerText; }
      return limpa(t, 50);
    }
    var t2 = limpa(el.innerText || el.getAttribute('aria-label') || el.title || el.value || '', 60);
    if (!/[\p{L}\p{N}]{3,}/u.test(t2)){ // ícone sem texto: junta o contexto da linha/cartão
      var linha = el.parentElement, k = 0; while (linha && k < 6 && !/[\p{L}]{4,}/u.test(linha.innerText || '')){ linha = linha.parentElement; k++; }
      var tt = limpa(el.getAttribute('aria-label') || el.title || '', 50); if (tt) return limpa(t2 + ' ' + tt, 60);
      var ic = /✏|📝|editar/i.test(t2) ? 'editar' : /🗑|❌|✕|×|apagar/i.test(t2) ? 'apagar' : t2;
      if (linha) t2 = ic + ' — ' + limpa(linha.innerText.replace(t2, ''), 45);
    }
    return t2;
  }
  function ecra(){
    REFS = [];
    var todos = Array.prototype.slice.call(document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[data-act],[role=button],[onclick]')).filter(visivel);
    var sec = document.querySelector('main > section.ativa');
    var nivel = function(el){ var cs = getComputedStyle(el.closest('[role=dialog],.modal,.folha,.sheet,.overlay,dialog') || document.body); return el.closest('[role=dialog],.modal,.folha,.sheet,.overlay,dialog') ? 0 : (sec && sec.contains(el)) ? 1 : el.closest('#tabbar,nav') ? 3 : 2; };
    todos.sort(function(a, b){ return nivel(a) - nivel(b); });
    var vistos = new Set(), linhas = [];
    todos.forEach(function(el){
      if (REFS.length >= 150 || vistos.has(el)) return; if (el.parentElement && el.parentElement.closest('button,a') && el.tagName !== 'INPUT') return;
      vistos.add(el);
      var tipo = el.tagName === 'SELECT' ? 'lista' : el.tagName === 'INPUT' ? (/checkbox|radio/.test(el.type) ? el.type : el.type === 'file' ? 'ficheiro' : 'campo') : el.tagName === 'TEXTAREA' ? 'texto' : 'botão';
      var r = rotulo(el); if (!r && tipo === 'botão') return;
      var extra = '';
      if (tipo === 'lista') extra = ' opções: ' + Array.prototype.slice.call(el.options, 0, 30).map(function(o){ return limpa(o.text, 30); }).join(' | ') + ' (atual: ' + limpa((el.selectedOptions[0] || {}).text, 30) + ')';
      else if (tipo === 'campo' || tipo === 'texto') extra = ' [' + el.type + ']' + (el.value ? ' valor="' + limpa(el.value, 40) + '"' : '');
      else if (tipo === 'checkbox' || tipo === 'radio') extra = el.checked ? ' (marcado)' : ' (não marcado)';
      var id = REFS.length; REFS.push(el);
      linhas.push('[' + id + '] ' + tipo + ': ' + (r || '(sem nome)') + extra + (nivel(el) === 0 ? ' (janela aberta)' : nivel(el) === 3 ? ' (menu)' : ''));
    });
    var janela = Array.prototype.slice.call(document.querySelectorAll('[role=dialog],.modal,.folha,.sheet,.overlay,dialog')).filter(function(e){ return visivel(e) && !e.closest('#mka-painel'); })[0];
    var visto = {}, abas = [];
    Array.prototype.slice.call(document.querySelectorAll('#tabbar [data-tab-btn],#tabbar [data-t]')).forEach(function(b){ var k = b.dataset.tabBtn || b.dataset.t; if (!k || visto[k] || k === 'mais') return; visto[k] = 1; abas.push(k + '=' + limpa((b.innerText || b.title).replace(/[^\p{L}\p{N} ]/gu, ''), 25)); });
    return { aba: sec ? sec.dataset.tab : '', abas: abas.join(', '), elementos: linhas.join('\n'), texto: limpa((janela ? 'JANELA ABERTA: ' + janela.innerText + '\n\n' : '') + (sec ? sec.innerText : document.body.innerText), 3500) };
  }
  var espera = function(ms){ return new Promise(function(ok){ setTimeout(ok, ms); }); };
  function perguntar(pergunta){
    return new Promise(function(ok){
      var d = bolha('assistant', pergunta); var w = document.createElement('div'); w.className = 'mka-sim';
      var s1 = document.createElement('button'); s1.type = 'button'; s1.textContent = 'Sim, pode fazer'; var s2 = document.createElement('button'); s2.type = 'button'; s2.textContent = 'Não';
      s1.onclick = function(){ w.remove(); ok(true); }; s2.onclick = function(){ w.remove(); ok(false); };
      w.appendChild(s1); w.appendChild(s2); d.appendChild(w); msgs.scrollTop = msgs.scrollHeight;
      if (modoVoz) lerVoz(pergunta, null);
    });
  }
  function mudarValor(el, v){
    var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    var set = Object.getOwnPropertyDescriptor(proto, 'value').set; set.call(el, v);
    el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true}));
  }
  function passo(t){ var d = document.createElement('div'); d.className = 'mka-m passo'; d.textContent = '⚡ ' + t; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; }
  async function executar(acoes){
    var feitas = [];
    for (var k = 0; k < acoes.length && k < 6; k++){
      var a = acoes[k] || {}, el = typeof a.id === 'number' ? REFS[a.id] : null;
      try{
        if (a.tipo === 'ir_para'){
          var bt2 = document.querySelector('#tabbar [data-tab-btn="' + a.aba + '"]');
          if (typeof window.mostrarTab === 'function' && document.querySelector('main > section[data-tab="' + a.aba + '"]')) window.mostrarTab(a.aba); else if (bt2) bt2.click();
          passo('Abri ' + (a.nome || a.aba)); feitas.push('abriu ' + a.aba); await espera(600); continue;
        }
        if (!el || !document.contains(el)){ feitas.push('elemento ' + a.id + ' já não existe'); continue; }
        el.scrollIntoView({block:'center', behavior: reduzir ? 'auto' : 'smooth'}); el.classList.add('mka-alvo'); await espera(reduzir ? 50 : 420);
        var nome = rotulo(el) || 'botão';
        if (a.tipo === 'clicar'){
          if (PERIGO.test(nome) && !(await perguntar('Posso tocar em "' + nome + '"? Esta ação pode apagar, pagar ou enviar algo.'))){ el.classList.remove('mka-alvo'); feitas.push('o utilizador NÃO autorizou tocar em "' + nome + '"'); passo('Cancelado: ' + nome); return {feitas: feitas, parar: true}; }
          el.click(); passo('Toquei em "' + nome + '"'); feitas.push('tocou em "' + nome + '"');
        } else if (a.tipo === 'escrever'){
          el.focus(); mudarValor(el, String(a.texto == null ? '' : a.texto)); passo('Escrevi "' + limpa(a.texto, 40) + '" em ' + nome); feitas.push('escreveu em ' + nome);
        } else if (a.tipo === 'escolher'){
          var alvo = String(a.opcao || '').toLowerCase(), op = Array.prototype.find.call(el.options || [], function(o){ return o.value.toLowerCase() === alvo || o.text.trim().toLowerCase() === alvo; }) || Array.prototype.find.call(el.options || [], function(o){ return o.text.toLowerCase().indexOf(alvo) >= 0; });
          if (op){ mudarValor(el, op.value); passo('Escolhi "' + limpa(op.text, 30) + '" em ' + nome); feitas.push('escolheu ' + op.text); } else feitas.push('opção "' + a.opcao + '" não existe em ' + nome);
        } else if (a.tipo === 'marcar'){
          if (!!el.checked !== !!a.valor) el.click(); passo((a.valor ? 'Marquei ' : 'Desmarquei ') + nome); feitas.push('marcou ' + nome);
        } else if (a.tipo === 'anexar_imagem'){
          if (!ultimaImg){ feitas.push('não há imagem enviada no chat para anexar'); }
          else { var bin = atob(ultimaImg.split(',')[1]), u8 = new Uint8Array(bin.length); for (var q = 0; q < bin.length; q++) u8[q] = bin.charCodeAt(q);
            var dt = new DataTransfer(); dt.items.add(new File([u8], 'foto.jpg', {type:'image/jpeg'})); el.files = dt.files; el.dispatchEvent(new Event('change', {bubbles:true})); passo('Anexei a imagem em ' + nome); feitas.push('anexou a imagem'); }
        }
        await espera(reduzir ? 80 : 380); el.classList.remove('mka-alvo'); await espera(250);
      }catch(e){ feitas.push('erro ao executar: ' + String(e).slice(0, 80)); }
    }
    return {feitas: feitas, parar: false};
  }

  function enviar(texto, audio, aoFim, oculto, semBolha){
    if (ocupado && !oculto && !semBolha){ if (aoFim) aoFim(); return; }
    if (!texto && !imgDados && !audio){ if (aoFim) aoFim(); return; }
    if (!oculto && !semBolha && texto && !audio && !imgDados){ var cl = comandoLocal(texto); if (cl){ txt.value = ''; if (window.__mkaEnv) __mkaEnv(); bolha('user', texto); hist.push({role: 'user', text: texto}); fazerComando(cl, aoFim); return; } }
    var img = oculto ? null : imgDados; if (!oculto){ imgDados = null; prev.hidden = true; txt.value = ''; if (window.__mkaEnv) __mkaEnv(); }
    if (img) ultimaImg = img;
    if (!oculto || /^\[(TAREFA|LEMBRETE)/.test(texto)) rondas = 0;
    if (!oculto && texto && MODO !== 'site' && PEDE_INST.test(texto) && !instalado()) setTimeout(function(){ cartaoInstalar(true); }, 2500);
    var bolhaEu = null;
    if (oculto) hist.push({role:'user', text: texto, oculto: true});
    else if (semBolha) {}
    else if (!audio){ bolhaEu = bolha('user', texto || (img ? '' : ''), img); hist.push({role:'user', text: texto || '(imagem)', img: img && img.length < 180000 ? img : null}); }
    else { bolhaEu = bolha('user', '🎤 …'); estado.textContent = 'A ouvir o seu áudio…'; }
    pedidoVoz++; pararVoz();
    var esc = digita(); ocupado = true; document.getElementById('mka-env').disabled = true;
    var ctx = {}; try{ ctx = (CFG.contexto && CFG.contexto()) || {}; }catch(e){}
    var corpo = { modo: MODO, sessao: sessao, contexto: ctx,
      messages: hist.filter(function(m){ return m.text; }).map(function(m){ return {role:m.role, text:m.text}; }).slice(-24),
      total_user: hist.filter(function(m){ return m.role === 'user' && !m.oculto; }).length + (audio ? 1 : 0),
      idioma: (window.IDIOMA && IDIOMA.code !== 'pt') ? {code: IDIOMA.code, nome: IDIOMA.nome} : null };
    if (img) corpo.imagem = img;
    if (audio){ corpo.audio = audio; corpo.rapido = true; }
    if (MODO !== 'site'){ var agora = new Date(); corpo.agora = isoLocal(agora); corpo.fuso = (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || '';
      corpo.agenda = lerAgenda().filter(function(x){ return !x.feito; }).map(function(x){ return {id: x.id, quando: isoLocal(new Date(x.quando)), texto: x.texto, tipo: x.tipo}; }).slice(0, 30); }
    if (agente && MODO !== 'site'){ try{ corpo.agente = ecra(); corpo.agente.imagem_no_chat = !!ultimaImg; corpo.agente.ronda = rondas; }catch(e){} }
    var continuar = false;
    fetch(URL_IA, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(corpo)})
      .then(function(r){ return r.json().then(function(d){ return {ok: r.ok, d: d}; }); })
      .then(async function(x){
        esc.remove(); estado.textContent = '';
        if (audio && x.d && x.d.vazio){ bolhaEu.remove(); if (aoFim){ var f0 = aoFim; aoFim = null; f0(); } return; }   // só ruído: continua a ouvir sem responder
        if (audio){ if (x.d && x.d.transcricao){ bolhaEu.textContent = '🎤 ' + x.d.transcricao; hist.push({role:'user', text: x.d.transcricao}); } else { bolhaEu.textContent = '🎤 (áudio)'; } }
        if (audio && x.d && x.d.comando_rapido){
          var cr = comandoLocal(x.d.transcricao);
          if (cr){ fazerComando(cr, aoFim); aoFim = null; return; }
          continuar = true; ocupado = false; enviar(x.d.transcricao, null, aoFim, false, true); aoFim = null; return;   // não era uma ordem simples: segue para a IA
        }
        if (!x.ok || !x.d.reply) throw new Error();
        var resp = String(x.d.reply).replace(/\*\*/g, '');
        var imgs = Array.isArray(x.d.imagens) ? x.d.imagens.filter(function(m){ return m && /^\/assets\/[\w.-]+\.(jpg|png|webp)$/.test(m.url); }) : [];
        var acoes = Array.isArray(x.d.acoes) ? x.d.acoes : [];
        aplicarAgenda(x.d.agenda);
        var interino = acoes.length && agente && x.d.continuar;
        hist.push({role:'assistant', text: resp, imgs: imgs.length ? imgs : undefined, oculto: interino || undefined}); guarda();
        if (interino) passo(resp); else { var bR = bolha('assistant', resp); juntarImagens(bR, imgs); }
        if (Array.isArray(x.d.operacoes) && x.d.operacoes.length) fazerOperacoes(x.d.operacoes);
        if (acoes.length && agente){
          ocupado = true; if (modoVoz) vozEstado('pensa', 'A trabalhar na app…');
          var res = await executar(acoes);
          rondas++;
          if (!res.parar && x.d.continuar && rondas < 10){ continuar = true;
            await espera(700); ocupado = false;
            enviar('[resultado das ações: ' + res.feitas.join('; ') + '. Ecrã atualizado — continua a tarefa ou conclui.]', null, aoFim, true); aoFim = null; return; }
          if (res.parar){ hist.push({role:'user', text: '[' + res.feitas.join('; ') + ']', oculto: true}); }
        }
        lerVoz(x.d.reply, x.d.voz_token, aoFim); aoFim = null;
        var a = x.d.acao;
        if (a && !(CFG.onAcao && CFG.onAcao(a, fechar))){
          if (a.tipo === 'whatsapp'){ var l = document.createElement('a'); l.className = 'mka-btn verde'; l.target = '_blank'; l.rel = 'noopener'; l.href = linkW(a.texto || 'Olá! Preciso de ajuda com o MkonPay.'); l.textContent = 'Falar com uma pessoa'; bolhaAcao(l); }
        }
      })
      .catch(function(){ esc.remove(); estado.textContent = '';
        if (audio && bolhaEu) bolhaEu.textContent = '🎤 (áudio)';
        bolha('assistant', 'Não consegui responder agora. Tente outra vez daqui a pouco' + (MODO === 'site' ? '.' : ', ou fale connosco no WhatsApp.'));
        if (aoFim){ var f = aoFim; aoFim = null; setTimeout(f, 800); }
      })
      .then(function(){ if (continuar) return; ocupado = false; document.getElementById('mka-env').disabled = false; guarda(); setTimeout(processarFila, 1500); });
  }

  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
  window.mkAssistente = { falarGravado: function(v){ tocarGuardado(v, function(){}); }, simularFala: function(texto, ms){ var a = painel.hidden ? robBt : robTopo; avFala = a; a.fala = true; sint = 1; falaTxt = prepararFala(texto); falaTxt.dur = ms || texto.length * 62; setTimeout(function(){ a.fala = false; sint = 0; falaTxt = null; }, ms || texto.length * 62); }, abrir: function(){ if (painel.hidden) abrir(); }, fechar: function(){ if (!painel.hidden) fechar(); }, avatares: function(){ return [robBt, robTopo]; } };
})();
