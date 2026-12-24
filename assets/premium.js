/* MkonPay — visual premium: ícones a traço no lugar dos emojis e dos ícones 3D.
   Só corre com <html class="mkp">. Muda apenas o que se vê: textos, dados e ações ficam iguais. */
(function(){
  if (!document.documentElement.classList.contains('mkp')) return;

  /* ---------- desenhos (24×24, traço) ---------- */
  var P = {
    nota:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v5M18 9.5v5"/>',
    cartao:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6.5 15h4"/>',
    certo:'<circle cx="12" cy="12" r="9"/><path d="m8 12.2 2.8 2.8L16 9.5"/>',
    visto:'<path d="M20 6 9 17l-5-5"/>',
    aviso:'<path d="M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6A2 2 0 0 0 22 18L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    pessoa:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    capacete:'<path d="M2.5 18.5h19M4.5 18.5v-2a7.5 7.5 0 0 1 15 0v2M10 9.5V6a2 2 0 0 1 4 0v3.5"/>',
    pessoas:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20.5c0-3.6 2.9-6.2 6.5-6.2s6.5 2.6 6.5 6.2"/><path d="M15.5 4.7a3.5 3.5 0 0 1 0 6.6M18 14.6c2.1.8 3.5 2.9 3.5 5.9"/>',
    alvo:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    tijolo:'<rect x="3" y="5" width="18" height="14" rx="1.2"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>',
    lixo:'<path d="M3.5 6h17M8.5 6V4h7v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14"/><path d="M10 11v6M14 11v6"/>',
    conversa:'<path d="M7.9 20.1A9 9 0 1 0 3.9 16L2.5 21.5z"/>',
    lista:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M9 10h6M9 14h6M9 18h3"/>',
    pincel:'<path d="M18.4 2.6a2 2 0 0 1 2.9 2.9L12 14.9l-2.9-2.9z"/><path d="M9.1 12c-2.5 0-4.6 2-4.6 4.5 0 1.5-1 2.5-2 3 1 .8 2.5 1.2 4 1.2 3 0 5.5-2.4 5.5-5.6z"/>',
    casa:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    barras:'<path d="M3.5 20.5h17"/><path d="M7 16.5V11M12 16.5V6.5M17 16.5v-3.5"/>',
    subir:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    predio:'<path d="M4.5 21V5a1 1 0 0 1 1-1h8.5a1 1 0 0 1 1 1v16M15 10h3.5a1 1 0 0 1 1 1v10M2.5 21h19"/><path d="M8 8h3.5M8 12h3.5M8 16h3.5"/>',
    lapis:'<path d="M16.8 3.2a2.7 2.7 0 0 1 3.9 3.9L7.5 20.3 3 21l.7-4.5z"/>',
    frasco:'<path d="M9 3h6M10 3v6L4.6 19a1.5 1.5 0 0 0 1.3 2h12.2a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7 15h10"/>',
    raio:'<path d="M13 2 3.5 14H12l-1 8 9.5-12H12z"/>',
    sino:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    cadeado:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    estrela:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    olho:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    mais:'<path d="M12 5v14M5 12h14"/>',
    chave:'<path d="M14.5 6.5a4.5 4.5 0 0 0 5.6 5.6L21 13l-7.5 7.5a2.1 2.1 0 0 1-3-3L18 10l-.9-.9a4.5 4.5 0 0 0-5.6-5.6l2.7 2.7-1.8 1.8z"/>',
    martelo:'<path d="M14 6.5 9.5 2 6 5.5l4.5 4.5"/><path d="m11.5 9-8.2 8.2a1.8 1.8 0 0 0 2.5 2.5L14 11.5"/><path d="M13 4.5 17.5 9 21 7.5 16.5 3z"/>',
    documento:'<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5M8.5 13h7M8.5 17h4.5"/>',
    calendario:'<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    regua:'<path d="M3 17 17 3l4 4L7 21z"/><path d="M7.5 12.5l2 2M10.5 9.5l2 2M13.5 6.5l2 2"/>',
    gota:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    definicoes:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
    guardar:'<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>',
    spray:'<rect x="7" y="9" width="9" height="12.5" rx="2"/><path d="M9.5 9V6h4v3M13.5 6h3l2-2M18 8h1.5M18 11h1.5"/>',
    nuvem:'<path d="M17.5 19a4.5 4.5 0 1 0-1-8.9A6 6 0 0 0 5 11.5 4 4 0 0 0 6 19z"/>',
    telemovel:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
    ficha:'<path d="M9 2.5v5M15 2.5v5M6 7.5h12v3.5a6 6 0 0 1-12 0zM12 17v4.5"/>',
    lampada:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
    chama:'<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-1.5-2-1.5-3C5.5 10 5 12 5 15c0 4 3 7 7 7z"/>',
    janela:'<rect x="4" y="3" width="16" height="18" rx="1.2"/><path d="M12 3v18M4 12h16"/>',
    camiao:'<path d="M2.5 6h11v10h-11zM13.5 9.5h4l3 3.5v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    floco:'<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8"/>',
    camara:'<path d="M3 8.5a2 2 0 0 1 2-2h2.2L8.8 4h6.4l1.6 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
    proibido:'<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
    fechar:'<path d="M18 6 6 18M6 6l12 12"/>',
    presente:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8S10.5 3.5 8 3.8 7 8 12 8zM12 8s1.5-4.5 4-4.2S17 8 12 8z"/>',
    escada:'<path d="M7 2.5v19M17 2.5v19M7 6.5h10M7 11.5h10M7 16.5h10"/>',
    lupa:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    caixa:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    ligacao:'<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    som:'<path d="M11 5 6 9H2.5v6H6l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    semsom:'<path d="M11 5 6 9H2.5v6H6l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/>',
    alfinete:'<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    bandeira:'<path d="M4.5 22V4M4.5 4h12l-2 4 2 4h-12"/>',
    email:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    enviar:'<path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    coroa:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    imagem:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    cone:'<path d="M9 3h6l4.5 17h-15z"/><path d="M6.6 13h10.8M7.8 8.5h8.4M2.5 20h19"/>',
    repetir:'<path d="M17 2.5L20.5 6 17 9.5"/><path d="M3.5 11.5V10a4 4 0 0 1 4-4h13"/><path d="M7 21.5L3.5 18 7 14.5"/><path d="M20.5 12.5V14a4 4 0 0 1-4 4h-13"/>',
    banco:'<path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2.5 10 12 4l9.5 6z"/>',
    ecra:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    escudo:'<path d="M12 3 4.5 6v6c0 5 3.3 8 7.5 9 4.2-1 7.5-4 7.5-9V6z"/>',
    quadrado:'<rect x="4" y="4" width="16" height="16" rx="2"/>',
    combustivel:'<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
    arquivo:'<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v12h14V8M10 12h4"/>',
    carteira:'<path d="M19 7V5.5A2.5 2.5 0 0 0 16.5 3H6a3 3 0 0 0 0 6h13a2 2 0 0 1 2 2v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5V6"/><path d="M16.5 14.5h.01"/>',
    camadas:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    grelha:'<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/>',
    serrote:'<path d="M3 15 15 3l3 3-12 12"/><path d="M6 12l1.5 1.5M9 9l1.5 1.5M12 6l1.5 1.5M18 6l3 3-3 3"/>',
    aperto:'<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2"/><path d="m14 14 2.5 2.5a1.4 1.4 0 0 0 2-2L15 11l-3 3-1.5-1.5L13 10 9.5 6.5 3 13"/><path d="M21 13l-3.5-3.5M3 7l4-4 4 4"/>',
    relogio:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    seta_baixo:'<path d="M12 4v16M6 14l6 6 6-6"/>',
    seta_cima:'<path d="M12 20V4M6 10l6-6 6 6"/>',
    planta:'<path d="M12 21v-9M12 12c0-4 3-7 8-7 0 5-3 7-8 7zM12 14c0-3-2.5-5.5-7-5.5 0 4 2.5 5.5 7 5.5z"/>',
    calculadora:'<rect x="5" y="2.5" width="14" height="19" rx="2.2"/><rect x="8" y="5.5" width="8" height="4" rx="1"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>',
    globo:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'
  };
  var E = {
    '💶':'nota','💵':'nota','💰':'nota','🪙':'nota','💸':'nota','💳':'cartao','✅':'certo','✔':'visto','✓':'visto','☑':'certo',
    '⚠':'aviso','❗':'aviso','‼':'aviso','👷':'capacete','🦺':'capacete','⛑':'capacete','👤':'pessoa','🙋':'pessoa','👥':'pessoas','🤝':'aperto',
    '🎯':'alvo','🧱':'tijolo','🗑':'lixo','💬':'conversa','🗨':'conversa','📋':'lista','📝':'lista','🗒':'lista','🎨':'pincel','🖌':'pincel','🖍':'pincel',
    '🏠':'casa','🏡':'casa','🏘':'casa','🛋':'casa','🛏':'casa','📊':'barras','📈':'subir','💹':'subir','📉':'barras','🏗':'predio','🏢':'predio','🏬':'predio','🏭':'predio',
    '✏':'lapis','🖊':'lapis','🧪':'frasco','⚡':'raio','🔔':'sino','📣':'sino','📢':'sino','🔒':'cadeado','🔐':'cadeado','✨':'estrela','🌟':'estrela','⭐':'estrela','💫':'estrela','✦':'estrela',
    '👁':'olho','👀':'olho','➕':'mais','🧰':'chave','🛠':'chave','🔧':'chave','🪛':'chave','🔩':'chave','🔨':'martelo','⛏':'martelo','🪓':'martelo','🪚':'serrote',
    '📄':'documento','📑':'documento','🧾':'documento','📃':'documento','📅':'calendario','📆':'calendario','🗓':'calendario','🪵':'regua','📐':'regua','📏':'regua',
    '💧':'gota','🚰':'gota','🚿':'gota','🛁':'gota','⚙':'definicoes','💾':'guardar','🧴':'spray','🧽':'spray','🧹':'spray','🫧':'spray','🪣':'spray',
    '☁':'nuvem','📱':'telemovel','📲':'telemovel','🔌':'ficha','🔋':'ficha','💡':'lampada','🔥':'chama','🪟':'janela','🚪':'janela',
    '🚜':'camiao','🚚':'camiao','🚐':'camiao','🚗':'camiao','🏍':'camiao','🧊':'floco','❄':'floco','🌡':'floco','📷':'camara','📸':'camara',
    '⛔':'proibido','❌':'proibido','🚫':'proibido','✕':'fechar','✖':'fechar','🎉':'presente','🎂':'presente','🎁':'presente','🪜':'escada',
    '🔎':'lupa','🔍':'lupa','📦':'caixa','🪨':'caixa','🔗':'ligacao','📎':'ligacao','🔊':'som','🔉':'som','🔇':'semsom','📌':'alfinete','📍':'alfinete',
    '🏁':'bandeira','✉':'email','📧':'email','📨':'email','📩':'email','📤':'enviar','📥':'seta_baixo','👑':'coroa','🖼':'imagem','🚧':'cone',
    '🔁':'repetir','🔄':'repetir','🏦':'banco','💻':'ecra','📺':'ecra','🖥':'ecra','🛟':'escudo','🛡':'escudo','🔲':'quadrado','🟫':'quadrado','⬜':'quadrado',
    '⛽':'combustivel','🗄':'arquivo','🗂':'arquivo','📁':'arquivo','📂':'arquivo','👛':'carteira','👜':'carteira','⏱':'relogio','⏰':'relogio','🕐':'relogio','⌛':'relogio','⏳':'relogio',
    '⬇':'seta_baixo','⬆':'seta_cima','🌿':'planta','🌱':'planta','🍀':'planta','🌐':'globo','🧮':'calculadora','🏳':'bandeira'
  };
  var limpa = function(e){ return String(e||'').replace(/[️‍]|[\u{1F3FB}-\u{1F3FF}]/gu,''); };
  var svg = function(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true" class="mkp-i">' + P[k] + '</svg>'; };
  /* usado por ic3dEmo() na app: devolve o desenho a traço para o emoji, ou null */
  window.mkpIco = function(emo){ var k = E[limpa(emo)]; return k ? svg(k) : null; };

  /* ícones das especialidades (obras): desenho a traço */
  var OBRA = {pintura:'pincel',canalizacao:'gota',eletricidade:'raio',pedreiro:'tijolo',pladur:'camadas',carpintaria:'serrote',serralharia:'chave',
    pavimentos:'grelha',telhado:'casa',capoto:'camadas',demolicao:'martelo',construcao:'predio',remodelacao:'casa',reabilitacao:'predio',vidros:'janela',
    avac:'floco',limpeza:'spray',outro:'caixa'};
  var trocaObra = function(){
    if (typeof window.icoObra !== 'function' || window.icoObra.mkp) return;
    var orig = window.icoObra;
    window.icoObra = function(k, t){ var n = OBRA[k]; if (!n) return orig(k, t); return '<span class="obi mkp-obi" style="--t:' + (t || 44) + 'px">' + svg(n) + '</span>'; };
    window.icoObra.mkp = 1;
  };
  trocaObra(); document.addEventListener('DOMContentLoaded', trocaObra);

  /* ---------- emojis no texto: tira-os do meio das palavras; um emoji sozinho num botão vira ícone ---------- */
  var RE = /(\p{Extended_Pictographic}|[✀-➿])(️|‍\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/gu;
  var SO_EMO = /^\s*(\p{Extended_Pictographic}|[✀-➿])(️|‍\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*\s*$/u;
  var FORA = '.calc-card,#mka-pilha,#mka-painel,#mka-volta,#som-topo,[data-act=tema-abrir],script,style,textarea,[contenteditable],.mkp-keep,.emo,svg';
  var temEmo = function(t){ RE.lastIndex = 0; return RE.test(t); };
  function tratarTexto(n){
    var t = n.nodeValue; if (!t || !temEmo(t)) return;
    var el = n.parentElement; if (!el || el.closest(FORA)) return;
    if (SO_EMO.test(t)){
      // um emoji sozinho: se o elemento só tem este texto, troca por ícone; senão tira-o
      var k = E[limpa(t.trim())];
      if (k && el.childNodes.length === 1 && !/^(OPTION|TITLE)$/.test(el.tagName)){ el.innerHTML = svg(k); el.classList.add('mkp-so-ico'); return; }
      if (el.textContent.trim() === t.trim() && !k) return;   // único conteúdo e sem desenho: deixa ficar
      n.nodeValue = ''; return;
    }
    RE.lastIndex = 0;
    RE.lastIndex = 0;
    var comeca = t.search(/\S/) === t.search(RE);
    var novo = t.replace(RE, '').replace(/[ \u00A0]{2,}/g, ' ');
    if (comeca) novo = novo.replace(/^\s+/, '');
    if (novo !== t) n.nodeValue = novo;
  }
  function percorrer(raiz){
    if (!raiz) return;
    if (raiz.nodeType === 3){ tratarTexto(raiz); return; }
    if (raiz.nodeType !== 1 || raiz.closest && raiz.closest(FORA)) return;
    if (raiz.tagName === 'OPTION' || raiz.tagName === 'SELECT'){ (raiz.tagName === 'OPTION' ? [raiz] : raiz.options ? [].slice.call(raiz.options) : []).forEach(function(o){ if (temEmo(o.text)){ RE.lastIndex = 0; o.text = o.text.replace(RE, '').replace(/\s{2,}/g, ' ').trim(); } }); return; }
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), lista = [], x;
    while ((x = w.nextNode())) lista.push(x);
    lista.forEach(tratarTexto);
    if (raiz.querySelectorAll) [].forEach.call(raiz.querySelectorAll('option'), function(o){ if (temEmo(o.text)){ RE.lastIndex = 0; o.text = o.text.replace(RE, '').replace(/\s{2,}/g, ' ').trim(); } });
  }
  var pendentes = new Set(), agendado = false;
  function processar(){ agendado = false; var l = Array.from(pendentes); pendentes.clear(); l.forEach(percorrer); }
  function arrancar(){
    percorrer(document.body);
    new MutationObserver(function(ms){
      ms.forEach(function(m){
        if (m.type === 'characterData') pendentes.add(m.target);
        else m.addedNodes.forEach(function(n){ pendentes.add(n); });
      });
      if (!agendado){ agendado = true; (window.requestAnimationFrame || setTimeout)(processar); }
    }).observe(document.body, {childList: true, subtree: true, characterData: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
