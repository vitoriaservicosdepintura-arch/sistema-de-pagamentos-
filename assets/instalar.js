/* MkonPay · faixa flutuante "Descarregar a app" (telemóvel e computador) */
(function(){
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return;
  var S = document.currentScript || {}, D = S.dataset || {};
  var naApp = D.local === 'app', atraso = +(D.atraso || 2500);
  var KEY = 'mk_inst_fechado';
  var pedido = window.mkPedidoInstalar || null, el = null, aberto = false, espera = null;
  var ua = navigator.userAgent, iOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /android/i.test(ua), movel = iOS || android || /mobi/i.test(ua);
  var forcar = /[?&]instalar=1/.test(location.search);

  function pronto(e){ pedido = e || window.mkPedidoInstalar; if (!el) return; el.classList.add('mki-pronto');
    if (espera){ clearTimeout(espera); espera = null; el.classList.remove('mki-espera'); var b = el.querySelector('.mki-bt'); b.textContent = 'Instalar'; b.disabled = false;
      el.querySelector('.mki-t span').textContent = 'Pronta a instalar ✓'; b.focus(); } }
  addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); window.mkPedidoInstalar = e; pronto(e); });
  document.addEventListener('mk-instalavel', function(){ pronto(window.mkPedidoInstalar); });
  var suporta = 'onbeforeinstallprompt' in window;
  // app Android (APK): se o ficheiro existir no site, o Android descarrega e instala a app verdadeira
  var APK = '/download/MkonPay.apk', apkOk = false;
  if (android) fetch(APK, {method:'HEAD', cache:'no-store'}).then(function(r){ apkOk = r.ok && !/text\/html/.test(r.headers.get('content-type')||''); }).catch(function(){});
  addEventListener('appinstalled', function(){ pedido = null; fechar(true); try{ localStorage.setItem('mk_inst_feito','1'); }catch(x){} });

  function fechadoRecente(){ try{ var t = +localStorage.getItem(KEY) || 0; return Date.now() - t < 3*24*3600*1000; }catch(x){ return false; } }
  if (!forcar && fechadoRecente()) return;
  // já instalada neste aparelho? então não mostra
  if (navigator.getInstalledRelatedApps) navigator.getInstalledRelatedApps().then(function(l){ if (l && l.length){ try{ localStorage.setItem('mk_inst_feito','1'); }catch(x){} if (el){ el.remove(); el = null; } } }).catch(function(){});
  try{ if (localStorage.getItem('mk_inst_feito') && !forcar) return; }catch(x){}

  var css = '\
#mk-inst{position:fixed;z-index:9990;left:50%;transform:translate(-50%,140%);bottom:calc(16px + env(safe-area-inset-bottom));width:min(560px,calc(100% - 20px));display:flex;align-items:center;gap:12px;padding:12px 12px 12px 8px;border-radius:22px;background:linear-gradient(135deg,#13285a,#0e2a4a 60%,#16336e);color:#fff;box-shadow:0 14px 34px rgba(8,18,40,.35),0 2px 0 rgba(255,255,255,.08) inset;font-family:"Figtree",system-ui,-apple-system,"Segoe UI",sans-serif;transition:transform .5s cubic-bezier(.2,1.3,.4,1),opacity .3s;opacity:0}\
#mk-inst.mki-on{transform:translate(-50%,0);opacity:1}\
#mk-inst.mki-app{bottom:calc(108px + env(safe-area-inset-bottom))}\
@media (min-width:900px){#mk-inst{left:auto;right:22px;transform:translate(0,140%);width:440px}#mk-inst.mki-on{transform:none}#mk-inst.mki-app{bottom:22px}}\
#mk-inst .mki-x{flex:none;width:34px;height:34px;border:0;border-radius:50%;background:transparent;color:#fff;font-size:22px;line-height:1;cursor:pointer;opacity:.85}\
#mk-inst .mki-x:hover,#mk-inst .mki-x:focus-visible{background:rgba(255,255,255,.12);opacity:1;outline:none}\
#mk-inst .mki-ico{flex:none;width:58px;height:58px;border-radius:16px;overflow:hidden;box-shadow:0 4px 0 #e8b530,0 6px 14px rgba(0,0,0,.35)}\
#mk-inst .mki-ico img{width:100%;height:100%;display:block}\
#mk-inst .mki-t{flex:1;min-width:0;display:grid;gap:1px}\
#mk-inst .mki-t small{font-size:13px;opacity:.85}\
#mk-inst .mki-t b{font-family:"Sora","Figtree",system-ui,sans-serif;font-size:21px;letter-spacing:-.01em}\
#mk-inst .mki-t span{font-size:12.5px;color:#ffd36b}\
#mk-inst .mki-bt{flex:none;border:2px solid #fff;background:#fff;color:#0e2a4a;font:700 15px "Figtree",system-ui,sans-serif;padding:11px 16px;border-radius:12px;cursor:pointer;box-shadow:0 3px 0 #b9c7dc}\
#mk-inst.mki-pronto .mki-bt{background:#ffd36b;border-color:#ffd36b;box-shadow:0 3px 0 #b8860b;animation:mkiPulsa 1.2s ease-in-out infinite}\
@keyframes mkiPulsa{50%{transform:scale(1.06)}}\
#mk-inst.mki-espera .mki-bt{opacity:.8;cursor:progress}\
#mk-inst.mki-espera .mki-bt::before{content:"";display:inline-block;width:13px;height:13px;margin-right:7px;vertical-align:-2px;border:2px solid #0e2a4a;border-right-color:transparent;border-radius:50%;animation:mkiGira .8s linear infinite}\
@keyframes mkiGira{to{transform:rotate(360deg)}}\
#mk-inst .mki-bt:active{transform:translateY(2px);box-shadow:0 1px 0 #b9c7dc}\
#mk-inst .mki-bt:focus-visible{outline:3px solid #ffd36b;outline-offset:2px}\
@media (max-width:380px){#mk-inst .mki-t b{font-size:18px}#mk-inst .mki-ico{width:50px;height:50px}#mk-inst .mki-bt{padding:10px 12px;font-size:14px}}\
#mk-inst-ajuda{position:fixed;inset:0;z-index:9991;display:grid;place-items:end center;background:rgba(8,18,40,.5);padding:12px;font-family:"Figtree",system-ui,sans-serif}\
@media (min-width:700px){#mk-inst-ajuda{place-items:center}}\
#mk-inst-ajuda>div{width:min(460px,100%);background:#fff;color:#13253b;border-radius:22px;padding:20px;display:grid;gap:12px;box-shadow:0 20px 50px rgba(0,0,0,.35)}\
#mk-inst-ajuda h3{margin:0;font:700 19px "Sora","Figtree",sans-serif;display:flex;gap:10px;align-items:center}\
#mk-inst-ajuda h3 img{width:40px;height:40px;border-radius:11px}\
#mk-inst-ajuda ol{margin:0;padding-left:22px;display:grid;gap:8px;font-size:15px;line-height:1.45}\
#mk-inst-ajuda .k{display:inline-block;padding:1px 7px;border-radius:7px;background:#eef3fa;border:1px solid #cfdbec;font-weight:700}\
#mk-inst-ajuda button{justify-self:stretch;border:0;border-radius:12px;padding:12px;background:#0e2a4a;color:#fff;font:700 15px "Figtree",sans-serif;cursor:pointer}\
@media (prefers-reduced-motion:reduce){#mk-inst{transition:none}}';

  function montar(){
    if (el) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'mk-inst'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Descarregar a app MkonPay');
    if (naApp) el.className = 'mki-app';
    el.innerHTML = '<button type="button" class="mki-x" aria-label="Fechar">×</button>'
      + '<span class="mki-ico"><img src="/app/icon-192.png" alt="" width="58" height="58"></span>'
      + '<span class="mki-t"><small>Descubra a APP</small><b>MkonPay</b><span>Telemóvel e computador</span></span>'
      + '<button type="button" class="mki-bt">Descarregar</button>';
    document.body.appendChild(el);
    el.querySelector('.mki-x').addEventListener('click', function(){ fechar(false); });
    el.querySelector('.mki-bt').addEventListener('click', instalar);
    if (pedido) el.classList.add('mki-pronto');
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ el.classList.add('mki-on'); aberto = true; }); });
  }
  function fechar(instalada){
    if (!el) return; el.classList.remove('mki-on'); aberto = false;
    if (!instalada) try{ localStorage.setItem(KEY, String(Date.now())); }catch(x){}
    setTimeout(function(){ if (el && !aberto){ el.remove(); el = null; } }, 500);
  }
  function instalar(){
    var p = pedido || window.mkPedidoInstalar;
    if (p){
      p.prompt();
      p.userChoice.then(function(r){ if (r && r.outcome === 'accepted') fechar(true); }).catch(function(){});
      pedido = null; window.mkPedidoInstalar = null; return;
    }
    if (iOS){ ajuda(); return; }
    if (android && apkOk){ var a = document.createElement('a'); a.href = APK; a.download = 'MkonPay.apk'; document.body.appendChild(a); a.click(); a.remove(); ajudaApk(); return; }
    if (suporta){
      // o navegador ainda está a preparar a instalação: espera por ele em vez de mandar o utilizador ao menu
      if (espera) return;
      var b = el.querySelector('.mki-bt'); b.textContent = 'A preparar…'; b.disabled = true; el.classList.add('mki-espera');
      el.querySelector('.mki-t span').textContent = 'A preparar a instalação';
      espera = setTimeout(function(){ espera = null; el.classList.remove('mki-espera'); b.disabled = false; b.textContent = 'Descarregar';
        el.querySelector('.mki-t span').textContent = 'Telemóvel e computador';
        ajuda(); }, 45000);
      return;
    }
    ajuda();
  }
  function ajuda(){
    var passos;
    if (iOS) passos = '<li>Carregue em <span class="k">Partilhar ⬆️</span> na barra do Safari.</li><li>Escolha <span class="k">Adicionar ao ecrã principal ➕</span>.</li><li>Carregue em <span class="k">Adicionar</span>. O MkonPay fica no ecrã como uma app.</li>';
    else if (android) passos = '<li>Carregue no menu <span class="k">⋮</span> do navegador, em cima à direita.</li><li>Escolha <span class="k">Instalar app</span> ou <span class="k">Instale e crie um atalho</span>.</li><li>Confirme em <span class="k">Instalar</span>.</li>';
    else passos = '<li>Use o <b>Chrome</b> ou o <b>Edge</b>.</li><li>Na barra de endereço, carregue no ícone <span class="k">⊕ Instalar</span> (à direita), ou no menu <span class="k">⋮</span> → <span class="k">Transmitir, guardar e partilhar</span> → <span class="k">Instalar MkonPay</span>.</li><li>Confirme em <span class="k">Instalar</span>. O MkonPay abre numa janela própria e fica no ambiente de trabalho.</li>';
    var a = document.createElement('div'); a.id = 'mk-inst-ajuda';
    a.innerHTML = '<div role="dialog" aria-label="Como instalar o MkonPay"><h3><img src="/app/icon-192.png" alt="">Instalar o MkonPay</h3><ol>' + passos + '</ol><button type="button">Percebi</button></div>';
    a.addEventListener('click', function(e){ if (e.target === a || e.target.tagName === 'BUTTON') a.remove(); });
    document.body.appendChild(a); a.querySelector('button').focus();
  }
  function ajudaApk(){
    var a = document.createElement('div'); a.id = 'mk-inst-ajuda';
    a.innerHTML = '<div role="dialog" aria-label="Instalar a app MkonPay"><h3><img src="/app/icon-192.png" alt="">A app está a descarregar</h3><ol>'
      + '<li>Quando terminar, toque em <span class="k">Abrir</span> na notificação (ou em Transferências → <span class="k">MkonPay.apk</span>).</li>'
      + '<li>Se o Android pedir, toque em <span class="k">Definições</span> e ative <span class="k">Permitir desta fonte</span>. Só é preciso da primeira vez.</li>'
      + '<li>Toque em <span class="k">Instalar</span>. O MkonPay fica no ecrã inicial como uma app.</li></ol><button type="button">Percebi</button></div>';
    a.addEventListener('click', function(e){ if (e.target === a || e.target.tagName === 'BUTTON') a.remove(); });
    document.body.appendChild(a);
  }
  window.mkMostrarInstalar = function(){ try{ localStorage.removeItem(KEY); }catch(x){} montar(); };
  function iniciar(){ setTimeout(montar, forcar ? 600 : atraso); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
