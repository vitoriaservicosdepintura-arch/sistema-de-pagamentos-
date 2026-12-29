/* =====================================================================================================
   MKON PAY · IA PROJETOS
   Fotografias do imóvel (câmara ou galeria) + descrição do trabalho → análise real pela IA no servidor →
   plano de execução, materiais, onde comprar (lojas perto) e relatório PDF. Integrado na app: usa a mesma sessão (Supabase Auth),
   a mesma navegação (secção data-tab="iaproj") e as obras/clientes já existentes no estado da app (S.obras).

   Dados (Supabase, privados por utilizador com RLS):
     ia_projetos · ia_imagens (+ bucket privado "ia-projetos") · ia_diagnosticos · ia_planos_execucao
     ia_materiais · ia_relatorios · ia_uso · ia_config (só o dono altera)
   Servidor: função "ia-projetos" (acoes: estado, analisar, lojas). As chaves de IA e mapas nunca vêm para aqui.
   ===================================================================================================== */
(function(){
  'use strict';
  var FN = (typeof SB_URL !== 'undefined' ? SB_URL : '') + '/functions/v1/ia-projetos';
  var BUCKET = 'ia-projetos';
  var FOTO_T = [['parede','Parede'],['teto','Teto'],['divisao','Divisão'],['cozinha','Cozinha'],['casa_banho','Casa de banho'],['quarto','Quarto'],['sala','Sala'],['pavimento','Pavimento'],['fachada','Fachada'],['exterior','Exterior / telhado'],['instalacao','Instalação (água, luz, quadro)'],['casa','Casa inteira'],['pormenor','Pormenor']];
  var ETAPA_N = {protecao:'Proteção', limpeza:'Limpeza e preparação', reparacao:'Reparação', tratamento:'Tratamento', primario:'Primário', pintura:'Pintura', execucao:'Trabalho principal', acabamento:'Acabamento', ferramentas:'Ferramentas e acessórios'};
  // setores da construção civil: cada análise fica classificada num deles (a mesma lista que o servidor usa)
  var SETORES = [
    ['pintura','Pintura','🎨','c-laranja'], ['canalizacao','Canalização','🚰','c-azul'], ['alvenaria','Pedreiro e alvenaria','🧱','c-laranja'], ['eletricidade','Eletricidade','⚡','c-roxo'],
    ['carpintaria','Carpintaria','🪚','c-laranja'], ['pladur','Pladur e tetos falsos','📐','c-ciano'], ['azulejos','Ladrilhos e azulejos','🔲','c-ciano'], ['pavimentos','Pavimentos','🟫','c-laranja'],
    ['impermeabilizacao','Impermeabilização','💧','c-azul'], ['telhados','Telhados e coberturas','🏠','c-roxo'], ['capoto','Isolamento térmico (capoto)','🌡','c-ciano'], ['serralharia','Serralharia','🔩','c-roxo'],
    ['caixilharia','Janelas e caixilharia','🪟','c-azul'], ['avac','Climatização (AVAC)','❄','c-ciano'], ['limpeza_obra','Limpeza pós-obra','🧹','c-verde'], ['limpeza_casa','Limpeza residencial','🧽','c-verde'],
    ['jardinagem','Jardins e exteriores','🌿','c-verde'], ['demolicao','Demolição e remoção','🚧','c-laranja'], ['remodelacao','Remodelação geral','🏗','c-azul']];
  var setorInfo = function(k){ for (var i = 0; i < SETORES.length; i++) if (SETORES[i][0] === k) return SETORES[i]; return null; };
  var eLimpeza = function(k){ return /^limpeza_/.test(k || ''); };
  // ícone 3D da app (o mesmo estilo dos outros ecrãs); sem ele, mostra o emoji
  var ic3 = function(emo, cor, t){ return typeof ic3dEmo === 'function' ? ic3dEmo(emo, cor || 'c-azul', t || 44) : '<span class="iap-emo" style="font-size:' + Math.round((t || 44) * 0.6) + 'px">' + emo + '</span>'; };
  var GRAV = {baixa:'Baixa', media:'Média', alta:'Alta'};

  // estado do módulo (memória da página)
  var M = {vista:'novo', pid:null, cfg:null, proj:[], cache:{}, novo:null, lojas:null, iniciado:false, prod:{}, cat:{}};

  /* ---------------- utilitários ---------------- */
  var e = function(s){ return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var n2 = function(v, d){ var x = Number(v); return isFinite(x) ? x.toLocaleString('pt-PT', {maximumFractionDigits: d == null ? 2 : d}) : '—'; };
  var pct = function(v){ return Math.round((Number(v) || 0) * 100) + '%'; };
  var dataPt = function(s){ try{ return new Date(s).toLocaleDateString('pt-PT', {day:'2-digit', month:'2-digit', year:'numeric'}); }catch(x){ return ''; } };
  var horaPt = function(s){ try{ return new Date(s).toLocaleString('pt-PT', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'}); }catch(x){ return ''; } };
  var avisar = function(t){ if (typeof toast === 'function') toast(e(t)); else alert(t); };
  var el = function(){ return document.getElementById('iap'); };
  var num = function(v){ var x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : 0; };
  // ícones lineares (iguais ao resto da app premium)
  var IC = {
    ia:'<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="M19 15l.7 1.8L21.5 17.5l-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z"/>',
    camara:'<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    galeria:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M5 17l5-5 3.5 3.5L16 13l3.5 4"/>',
    pasta:'<path d="M3.5 7.5V18a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5V9.5A1.5 1.5 0 0 0 19 8h-7l-2-2.5H5A1.5 1.5 0 0 0 3.5 7z"/>',
    lupa:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    lista:'<path d="M8 7h12M8 12h12M8 17h12"/><circle cx="4.5" cy="7" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17" r="1"/>',
    balde:'<rect x="4" y="3.5" width="13" height="5" rx="1.5"/><path d="M17 6h2.5v5H11v3"/><rect x="9.5" y="14" width="3" height="6.5" rx="1"/>',
    mapa:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 18h2M12 18h4"/>',
    doc:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    relogio:'<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
    defin:'<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
    painel:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    mais:'<path d="M12 5v14M5 12h14"/>', fechar:'<path d="M6 6l12 12M18 6L6 18"/>', aviso:'<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
    certo:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', seta:'<path d="M9 6l6 6-6 6"/>', voltar:'<path d="M15 6l-6 6 6 6"/>', lixo:'<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
    copia:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    arquivo:'<rect x="3.5" y="4" width="17" height="5" rx="1"/><path d="M5 9v10.5h14V9M10 13h4"/>', lapis:'<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
    plano:'<path d="M5 4h14v16H5z"/><path d="M8.5 8.5l1.5 1.5 3-3M8.5 14.5l1.5 1.5 3-3"/>', euro:'<path d="M17 6.5a6.5 6.5 0 1 0 0 11M4.5 10.5h9M4.5 13.5h9"/>',
    rota:'<path d="M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/><path d="M6 15V9a3 3 0 0 1 3-3h7M18 9v6a3 3 0 0 1-3 3H8"/>',
    globo:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 2.5 14.5 0 17M12 3.5c-2.5 2.5-2.5 14.5 0 17"/>',
    partilhar:'<circle cx="6" cy="12" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M8 11l8-4M8 13l8 4"/>',
    imprimir:'<path d="M7 9V4h10v5M7 17H5v-6.5A1.5 1.5 0 0 1 6.5 9h11a1.5 1.5 0 0 1 1.5 1.5V17h-2"/><rect x="7" y="14" width="10" height="6"/>',
    baixar:'<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14"/>', comparar:'<path d="M8 4v16M16 4v16M4 8h4M16 16h4"/>', alvo:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>'
  };
  var ic = function(n, cls){ return '<svg class="iap-ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>'; };

  /* ---------------- ligação ao servidor e à base de dados ---------------- */
  function cliente(){ return (typeof sb !== 'undefined' && sb) ? sb : null; }
  async function sessao(){
    var c = cliente(); if (!c) return null;
    try{ var r = await c.auth.getSession(); return r && r.data ? r.data.session : null; }catch(x){ return null; }
  }
  async function chamar(acao, dados){
    var s = await sessao(); if (!s) throw Object.assign(new Error('Entre na sua conta (na nuvem) para usar a IA Projetos.'), {codigo:'sessao'});
    var r = await fetch(FN, {method:'POST', headers:{'Content-Type':'application/json', apikey: (typeof SB_KEY !== 'undefined' ? SB_KEY : ''), Authorization:'Bearer ' + s.access_token}, body: JSON.stringify(Object.assign({acao: acao}, dados || {}))});
    var d = await r.json().catch(function(){ return {}; });
    if (!r.ok) throw Object.assign(new Error(d.mensagem || ('Erro ' + r.status)), {codigo: d.error || r.status, detalhe: d.detalhe});
    return d;
  }
  async function q(promessa){ var r = await promessa; if (r.error) throw r.error; return r.data; }
  async function carregarProjetos(){
    var c = cliente(); if (!c) return [];
    M.proj = await q(c.from('ia_projetos').select('*').order('updated_at', {ascending:false}).limit(300)) || [];
    return M.proj;
  }
  async function carregarProjeto(pid, forcar){
    if (!forcar && M.cache[pid]) return M.cache[pid];
    var c = cliente();
    var r = await Promise.all([
      q(c.from('ia_projetos').select('*').eq('id', pid).single()),
      q(c.from('ia_imagens').select('*').eq('projeto_id', pid).order('created_at')),
      q(c.from('ia_diagnosticos').select('*').eq('projeto_id', pid).order('created_at', {ascending:false})),
      q(c.from('ia_materiais').select('*').eq('projeto_id', pid).order('ordem')),
      q(c.from('ia_relatorios').select('*').eq('projeto_id', pid).order('created_at', {ascending:false}))
    ]);
    var P = {p: r[0], imgs: r[1] || [], diags: r[2] || [], mats: r[3] || [], rels: r[4] || [], urls: {}};
    var caminhos = P.imgs.map(function(i){ return i.storage_path; });
    if (caminhos.length){
      try{ var u = await c.storage.from(BUCKET).createSignedUrls(caminhos, 3600); (u.data || []).forEach(function(x){ if (x.signedUrl) P.urls[x.path] = x.signedUrl; }); }catch(x){}
    }
    M.cache[pid] = P; return P;
  }
  // só os materiais da análise mais recente
  function matsAtuais(P){ var d = P.diags[0]; return P.mats.filter(function(m){ return !d || !m.diagnostico_id || m.diagnostico_id === d.id; }); }

  /* ---------------- fotografias: compressão no aparelho e envio ---------------- */
  async function comprimir(file){
    var max = 1600, bmp;
    try{ bmp = await createImageBitmap(file, {imageOrientation:'from-image'}); }
    catch(x){ bmp = await new Promise(function(ok, ko){ var im = new Image(); im.onload = function(){ ok(im); }; im.onerror = ko; im.src = URL.createObjectURL(file); }); }
    var w = bmp.width, h = bmp.height, k = Math.min(1, max / Math.max(w, h));
    var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    var blob = await new Promise(function(ok){ cv.toBlob(ok, 'image/jpeg', 0.86); });
    return {blob: blob, w: cv.width, h: cv.height, url: URL.createObjectURL(blob)};
  }

  /* ---------------- moldura do módulo: só 6 secções ---------------- */
  var NAV = [
    ['novo','Nova análise','camara'], ['analise','Análise da IA','lupa'], ['plano','Plano de execução','plano'],
    ['materiais','Materiais','balde'], ['lojas','Onde comprar','mapa'], ['relat','Vídeo e relatório','doc']
  ];
  function contadores(){
    var P = M.pid ? M.cache[M.pid] : null, c = {};
    if (P && P.diags[0]){ var R = P.diags[0].resultado || {}; c.analise = (R.problemas_visiveis || []).length; c.plano = ((R.plano || {}).preparacao || []).length + ((R.plano || {}).tratamento || []).length + ((R.analise_trabalho || {}).trabalhos_previos || []).length + 3; c.materiais = matsAtuais(P).length; }
    if (M.lojas && M.lojas.dados && M.lojas.pid === M.pid) c.lojas = M.lojas.dados.lojas.length;
    if (P && P.rels) c.relat = P.rels.length || null;
    return c;
  }
  function moldura(corpo){
    var c = contadores();
    var nav = NAV.map(function(n){ var b = c[n[0]]; return '<button type="button" class="iap-nv' + (M.vista === n[0] ? ' on' : '') + '" data-iap="ir" data-v="' + n[0] + '">' + ic(n[2]) + '<span>' + n[1] + '</span>' + (b ? '<em class="iap-badge">' + b + '</em>' : '') + '</button>'; }).join('');
    var voltar = M.pid && M.vista !== 'novo' ? '<button type="button" class="iap-voltar" data-iap="voltar-lista">' + ic('voltar') + '<span class="iap-v-l">Voltar às análises</span><span class="iap-v-c">Voltar</span></button>' : '';
    return '<div class="iap"><div class="iap-cab' + (voltar ? ' com-voltar' : '') + '"><div class="iap-tit">' + ic('ia', 'grande') + '<div><h2>IA Projetos</h2><p>Localização, fotografias, análise da IA, plano, materiais e onde comprar</p></div></div>' +
      '<div class="iap-cab-d">' + voltar + (M.cfg && M.cfg.limite_dia != null ? '<span class="iap-quota" title="Análises por dia no seu plano">' + M.cfg.usados_hoje + ' / ' + M.cfg.limite_dia + ' análises hoje</span>' : '') + '</div>' +
      '</div><div class="iap-shell"><nav class="iap-nav" aria-label="IA Projetos">' + nav + '</nav><div class="iap-corpo">' + corpo + '</div>' + resumoLateral() + '</div></div>';
  }
  // painel lateral (computador) com o resumo da obra; no telemóvel aparece dobrado no topo de cada secção
  function resumoLateral(){
    var P = M.pid && M.vista !== 'novo' ? M.cache[M.pid] : null;
    if (!P || !P.diags[0]) return '';
    var R = P.diags[0].resultado || {}, su = R.superficie || {}, T = R.analise_trabalho || {}, ad = ADEQ[T.adequacao] || ADEQ.sem_descricao, loc = (P.p.dados || {}).local;
    var altas = (R.problemas_visiveis || []).filter(function(x){ return x.gravidade === 'alta'; }).length, area = R.area_estimada_m2 || {};
    var linhas = '<dl class="iap-rl">' +
      '<dt>' + ic('mapa') + 'Local</dt><dd>' + (loc && loc.nome ? e(loc.nome) : '<span class="iap-mut">sem localização</span>') + '</dd>' +
      '<dt>' + ic('alvo') + 'Área estimada</dt><dd>' + (area.valor ? '≈ ' + n2(area.valor, 1) + ' m² <small>(' + pct(area.confianca) + ')</small>' : '—') + '</dd>' +
      '<dt>' + ic('lupa') + 'Estado</dt><dd>' + e(String(su.estado_geral || '—').replace('_', ' ')) + '</dd>' +
      '<dt>' + ic('aviso') + 'Problemas</dt><dd>' + (R.problemas_visiveis || []).length + (altas ? ' <span class="iap-grav g-alta">' + altas + ' alta</span>' : '') + '</dd>' +
      '<dt>' + ic('plano') + 'Trabalho</dt><dd><span class="iap-adeq a-' + ad[1] + '">' + ad[0] + '</span></dd>' +
      '<dt>' + ic('balde') + 'Materiais</dt><dd>' + matsAtuais(P).length + ' itens</dd></dl>';
    return '<aside class="iap-lat" aria-label="Resumo da obra"><details' + (window.innerWidth >= 1000 ? ' open' : '') + '><summary>' + ic('painel') + 'Resumo da obra</summary>' + linhas +
      '<div class="iap-acoes"><button type="button" class="iap-bt iap-mini" data-iap="ir" data-v="materiais">' + ic('balde') + 'Ver materiais</button><button type="button" class="iap-bt iap-sec iap-mini" data-iap="ir" data-v="lojas">' + ic('mapa') + 'Onde comprar</button></div></details></aside>';
  }
  // seletor de categorias (chips) — só a categoria escolhida aparece
  function seletor(chave, itens, atual){
    return '<div class="iap-cats" role="tablist">' + itens.map(function(i){ return '<button type="button" role="tab" aria-selected="' + (i[0] === atual) + '" class="iap-cat' + (i[0] === atual ? ' on' : '') + (i[3] ? ' destaque-' + i[3] : '') + '" data-iap="cat" data-k="' + chave + '" data-c="' + i[0] + '">' + e(i[1]) + (i[2] != null && i[2] !== '' ? '<em>' + i[2] + '</em>' : '') + '</button>'; }).join('') + '</div>';
  }
  // redesenha o módulo; tira primeiro o foco de um campo (o "blur" dispararia outro "change" a meio da troca)
  var aPintar = false;
  function pinta(corpo){ var r = el(); if (!r || aPintar) return; aPintar = true; document.documentElement.classList.remove('iap-q-aberto');
    try{ var f = document.activeElement; if (f && r.contains(f) && f.blur) f.blur(); r.innerHTML = moldura(corpo); } finally { aPintar = false; } }
  function aCarregar(t){ pinta('<div class="iap-vazio"><span class="iap-roda"></span><p>' + e(t || 'A carregar…') + '</p></div>'); }
  function erroBox(t, retry){ return '<div class="iap-erro">' + ic('aviso') + '<div><b>' + e(t) + '</b>' + (retry ? '<button type="button" class="iap-bt iap-sec" data-iap="' + retry + '">Tentar de novo</button>' : '') + '</div></div>'; }
  function avisoCfg(){
    var c = M.cfg || {};
    if (c.erro) return erroBox('O serviço da IA Projetos não respondeu: ' + c.erro);
    if (c.ativo === false && !c.dono) return erroBox('A IA Projetos está desativada pelo administrador.');
    if (c.fornecedores && !c.fornecedores.length) return erroBox('A IA não está configurada no servidor (falta a chave). As análises ficam indisponíveis até isso ser resolvido.');
    return '';
  }

  async function abrir(vista){
    if (vista) M.vista = vista;
    if (!el()) return;
    if (!cliente()){ pinta(erroBox('A IA Projetos precisa da sua conta na nuvem MkonPay. Entre com o seu utilizador e senha.')); return; }
    var s = await sessao();
    if (!s){ pinta(erroBox('Entre na sua conta MkonPay (na nuvem) para usar a IA Projetos: as fotografias e as análises ficam guardadas de forma privada na sua conta.')); return; }
    if (!M.cfg){ try{ M.cfg = await chamar('estado'); }catch(x){ M.cfg = {erro: x.message}; } }
    try{
      if (!M.iniciado){ M.iniciado = true; await carregarProjetos(); }
      if (M.vista === 'novo') return vNovo();
      return await vProjeto();
    }catch(x){ console.error('IA Projetos', x); pinta(erroBox('Não foi possível carregar: ' + (x.message || x), 'recarregar')); }
  }

  /* ---------------- 1. Nova análise: fotografias + descrição do trabalho ---------------- */
  function obrasApp(){ try{ return (S.obras || []).map(function(o){ return {id: o.id, nome: o.nome || 'Obra', cliente: o.cliente || '', estado: o.estado}; }); }catch(x){ return []; } }
  function vNovo(){
    if (!M.novo) M.novo = {passo: 1, loc: null, fotos: [], desc: '', nome: '', obra: ''};
    var N = M.novo, max = (M.cfg && M.cfg.max_imagens) || 6, semIA = M.cfg && M.cfg.fornecedores && !M.cfg.fornecedores.length;
    var passos = [['Setor e localização', 'mapa'], ['Fotografias e trabalho', 'camara'], ['Análise da IA', 'ia']];
    var barraPassos = '<ol class="iap-passos grande">' + passos.map(function(p, i){ var n = i + 1; return '<li class="' + (N.passo === n ? 'on' : N.passo > n ? 'ok' : '') + '"><span>' + (N.passo > n ? ic('certo') : n) + '</span>' + p[0] + '</li>'; }).join('') + '</ol>';
    var corpo;
    if (N.passo === 1){
      var L = N.locEstado || {};
      var si = setorInfo(N.setor);
      // a lista de setores abre e fecha; fecha sozinha depois de escolher, para ocupar menos espaço
      var aberto = N.setorAberto != null ? N.setorAberto : !si;
      corpo = '<section class="iap-card iap-setores-c' + (aberto ? ' aberto' : '') + '"><button type="button" class="iap-set-tog" data-iap="setor-tog" aria-expanded="' + aberto + '" aria-controls="iap-setores">' +
          '<span class="iap-set-tog-t">' + (si ? ic3(si[2], si[3], 36) : ic('plano')) + '<span><b>1. Que trabalho vai ser feito?</b><small>' + (si ? 'Setor: ' + si[1] : 'Toque para escolher o setor') + '</small></span></span>' +
          '<span class="iap-set-tog-a">' + (aberto ? 'Fechar' : (si ? 'Mudar' : 'Abrir')) + ic('seta') + '</span></button>' +
        (aberto ? '<p class="iap-mut">Escolha o setor: a IA analisa as fotografias como especialista desse trabalho.</p><div class="iap-setores" id="iap-setores" role="radiogroup" aria-label="Setor do trabalho">' + SETORES.map(function(x){ return '<button type="button" class="iap-setor' + (N.setor === x[0] ? ' on' : '') + '" role="radio" aria-checked="' + (N.setor === x[0]) + '" data-iap="setor" data-s="' + x[0] + '">' + ic3(x[2], x[3], 40) + '<span>' + x[1] + '</span></button>'; }).join('') + '</div>' : '') +
        (si ? '' : '<p class="iap-mut s">' + ic('aviso') + ' Escolha um setor para continuar.</p>') + '</section>' +
        '<section class="iap-card"><h4>' + ic('mapa') + ' Onde fica a obra?</h4><p class="iap-mut">A localização serve para procurar as lojas mais perto que vendem os materiais da análise.</p>' +
        '<div class="iap-fotobts"><button type="button" class="iap-fotobt iap-fb-cam" data-iap="loc-gps">' + ic('alvo') + '<b>Usar a minha localização</b><small>GPS do telemóvel</small></button>' +
        '<div class="iap-fotobt iap-fb-gal iap-fb-cidade">' + ic('lupa') + '<b>Escrever a cidade</b><input data-iap-loc="txt" value="' + e(N.locTxt || '') + '" placeholder="Cidade ou código postal" aria-label="Cidade ou código postal"><button type="button" class="iap-bt iap-mini" data-iap="loc-cidade">Confirmar</button></div></div>' +
        (L.aCarregar ? '<div class="iap-vazio pq"><span class="iap-roda"></span><p>A obter a localização…</p></div>' : '') +
        (L.semGPS ? ajudaGPS(L.semGPS).replace('https://mkonpay.vercel.app/app/#ia-lojas', 'https://mkonpay.vercel.app/app/#ia-nova') : '') +
        (L.erro ? erroBox(L.erro) : '') +
        (N.loc ? '<div class="iap-ok-box">' + ic('certo') + '<div><b>Localização da obra</b><span>' + e(N.loc.nome || 'A sua posição atual') + '</span></div></div>' : '') +
        '<div class="iap-pe"><button type="button" class="iap-link" data-iap="passo-n" data-p="2"' + (si ? '' : ' disabled') + '>Continuar sem localização</button><button type="button" class="iap-bt" data-iap="passo-n" data-p="2"' + (N.loc && si ? '' : ' disabled') + '>Continuar' + ic('seta') + '</button></div></section>';
    } else {
      var si2 = setorInfo(N.setor), limp = eLimpeza(N.setor);
      corpo = (si2 ? '<div class="iap-setor-esc">' + ic3(si2[2], si2[3], 36) + '<div><small>Setor</small><b>' + si2[1] + '</b></div><button type="button" class="iap-link" data-iap="setor-mudar">mudar</button></div>' : '') +
        '<section class="iap-card"><h4>' + ic('camara') + ' 2. Fotografias do imóvel</h4>' +
        '<p class="iap-mut">' + (limp ? 'Tire ou escolha até ' + max + ' fotografias de cada divisão (cozinha, casa de banho, quartos, sala…), com os móveis e objetos à vista: a IA identifica tudo o que lá está, a sujidade e o que arrumar.' : 'Tire ou escolha até ' + max + ' fotografias: uma parede, uma divisão, a fachada ou a casa inteira. Inclua uma porta ou janela na foto: ajuda a IA a medir a área.') + '</p>' +
        '<div class="iap-fotobts"><label class="iap-fotobt iap-fb-cam">' + ic('camara') + '<b>Tirar fotografia</b><small>Abre a câmara</small><input type="file" accept="image/*" capture="environment" data-iap-foto hidden></label>' +
        '<label class="iap-fotobt iap-fb-gal">' + ic('galeria') + '<b>Escolher da galeria</b><small>Uma ou várias fotos</small><input type="file" accept="image/*" multiple data-iap-foto hidden></label></div>' +
        (N.fotos.length ? '<div class="iap-fotos">' + N.fotos.map(function(f, i){ return '<figure class="iap-foto"><img src="' + f.url + '" alt="Fotografia ' + (i + 1) + '"><button type="button" class="iap-x" data-iap="foto-x" data-i="' + i + '" aria-label="Retirar fotografia">' + ic('fechar') + '</button>' +
          '<select data-iap-ft="' + i + '" aria-label="O que mostra a fotografia ' + (i + 1) + '">' + FOTO_T.map(function(t){ return '<option value="' + t[0] + '"' + (f.tipo === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></figure>'; }).join('') + '</div>' : '') +
        '</section>' +
        '<section class="iap-card"><h4>' + ic('lapis') + ' O que vai ser feito no imóvel</h4>' +
        '<label class="iap-larga">Descrição breve do trabalho<textarea data-iap-n="desc" rows="4" maxlength="1500" placeholder="' + (limp ? 'Ex.: Limpeza completa do T2 depois das obras: tirar o pó, limpar vidros e caixilhos, cozinha e casa de banho a fundo e arrumar a sala.' : 'Ex.: Pintar a fachada de branco e as janelas de cinzento, reparar as fissuras e tratar a humidade junto ao chão.') + '">' + e(N.desc) + '</textarea></label>' +
        '<p class="iap-mut s">A IA analisa as fotografias e esta descrição, mede a área aproximada e sugere a quantidade e o tamanho das embalagens.</p>' +
        '<div class="iap-campos col2"><label>Nome (opcional)<input data-iap-n="nome" value="' + e(N.nome) + '" placeholder="Ex.: Moradia Rua das Flores" maxlength="120"></label>' +
        '<label>Associar a uma obra (opcional)<select data-iap-n="obra"><option value="">Sem obra</option>' + obrasApp().filter(function(o){ return o.estado !== 'concluida' || o.id === N.obra; }).map(function(o){ return '<option value="' + e(o.id) + '"' + (N.obra === o.id ? ' selected' : '') + '>' + e(o.nome) + (o.cliente ? ' · ' + e(o.cliente) : '') + '</option>'; }).join('') + '</select></label></div>' +
        (N.loc ? '<p class="iap-mut s">' + ic('mapa') + ' Obra em ' + e(N.loc.nome || 'posição atual') + ' · <button type="button" class="iap-link" data-iap="passo-n" data-p="1">mudar</button></p>' : '') +
        '<div class="iap-pe"><button type="button" class="iap-bt iap-sec" data-iap="passo-n" data-p="1">Voltar</button><span class="iap-mut">' + N.fotos.length + ' de ' + max + ' fotos</span><button type="button" class="iap-bt" data-iap="analisar-novo"' + (N.fotos.length && !semIA ? '' : ' disabled') + '>' + ic('ia') + 'Analisar com IA</button></div></section>';
    }
    pinta('<div class="iap-wizard">' + barraPassos + corpo + avisoCfg() + '</div>' + listaGuardadas());
  }
  // análises já feitas, guardadas por baixo da Nova análise (toca para abrir)
  function listaGuardadas(){
    if (!M.proj.length) return '';
    return '<section class="iap-card iap-guardadas"><div class="iap-res-cab"><h4>' + ic('pasta') + ' Análises guardadas</h4><span class="iap-mut">' + M.proj.length + '</span></div><ul>' +
      M.proj.map(function(p){ var loc = (p.dados || {}).local; return '<li><button type="button" class="iap-g-bt' + (p.id === M.recente ? ' nova' : '') + '" data-iap="abrir-p" data-id="' + p.id + '">' + (setorInfo(p.tipo) ? '<span class="iap-g-ic3">' + ic3(setorInfo(p.tipo)[2], setorInfo(p.tipo)[3], 48) + '</span>' : '<span class="iap-g-ic">' + ic('ia') + '</span>') + '<span class="iap-g-t"><b>' + e(p.nome || ('Análise de ' + dataPt(p.created_at))) + '</b><small>' + (setorInfo(p.tipo) ? setorInfo(p.tipo)[1] + ' · ' : '') + dataPt(p.created_at) + (loc && loc.nome ? ' · ' + e(String(loc.nome).split(',')[0]) : '') + '</small></span>' + (p.id === M.recente ? '<span class="iap-g-nova">Nova</span>' : '') + ic('seta') + '</button>' +
        '<div class="iap-g-acoes"><button type="button" class="iap-bt iap-sec iap-mini" data-iap="g-editar" data-id="' + p.id + '">' + ic('lapis') + 'Editar</button><button type="button" class="iap-bt iap-sec iap-mini iap-perigo" data-iap="g-eliminar" data-id="' + p.id + '">' + ic('lixo') + 'Eliminar</button></div></li>'; }).join('') + '</ul></section>';
  }
  // localização da obra (passo 1): GPS do aparelho ou cidade escrita; o nome vem do OpenStreetMap
  async function locGps(){
    var N = M.novo; N.locEstado = {aCarregar: true}; vNovo();
    if (!navigator.geolocation){ N.locEstado = {semGPS: 'sem'}; return vNovo(); }
    try{
      var pos = await obterPosicao(), lat = pos.coords.latitude, lon = pos.coords.longitude, nome = '';
      try{ var r = await pedirJSON('https://nominatim.openstreetmap.org/reverse?' + new URLSearchParams({lat: lat, lon: lon, format: 'json', zoom: '14', 'accept-language': 'pt'}), 8000); var a = (r && r.address) || {}; nome = [a.village || a.town || a.city_district || a.suburb, a.city || a.municipality].filter(Boolean).filter(function(v, i, s){ return s.indexOf(v) === i; }).join(', '); }catch(x){}
      N.loc = {lat: lat, lon: lon, nome: nome || 'Posição atual', modo: 'gps'}; N.locEstado = {};
    }catch(x){ N.locEstado = {semGPS: x && x.code === 1 ? 'negada' : x && x.code === 2 ? 'desligada' : 'tempo'}; }
    vNovo();
  }
  async function locCidade(){
    var N = M.novo, t = String(N.locTxt || '').trim();
    if (!t){ N.locEstado = {erro: 'Escreva a cidade ou o código postal.'}; return vNovo(); }
    N.locEstado = {aCarregar: true}; vNovo();
    try{
      var g = await pedirJSON('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({q: t, format: 'json', limit: '1', countrycodes: 'pt,es', 'accept-language': 'pt'}), 10000);
      if (!g || !g[0]) throw new Error('Não encontrei "' + t + '". Experimente o nome da cidade ou o código postal completo (ex.: 4700-000).');
      N.loc = {lat: Number(g[0].lat), lon: Number(g[0].lon), nome: String(g[0].display_name || t).split(',').slice(0, 2).join(','), modo: 'cidade'}; N.locEstado = {};
    }catch(x){
      // sem acesso direto ao mapa: guarda o texto e o servidor procura depois
      if (/Não encontrei/.test(x.message)) N.locEstado = {erro: x.message};
      else { N.loc = {local: t, nome: t, modo: 'cidade'}; N.locEstado = {}; }
    }
    vNovo();
  }

  // cria a análise, envia as fotografias e pede a análise (cada etapa mostra o seu estado real)
  var ETAPAS_UI = [['fotos','Enviar as fotografias'],['ia','A IA analisa as fotografias e a descrição do trabalho'],['valid','Validar e organizar a resposta'],['fim','Guardar a análise']];
  function pintaAnalise(st, msg){
    pinta('<section class="iap-card"><h4>' + ic('ia') + ' Análise em curso</h4><ol class="iap-etapas">' + ETAPAS_UI.map(function(x){ var s = st[x[0]] || ''; return '<li class="' + s + '"><span class="iap-bola">' + (s === 'ok' ? ic('certo') : s === 'erro' ? ic('fechar') : s === 'vai' ? '<span class="iap-roda p"></span>' : '') + '</span><span>' + x[1] + (st[x[0] + '_t'] ? '<small>' + st[x[0] + '_t'] + '</small>' : '') + '</span></li>'; }).join('') + '</ol>' + (msg || '') + '</section>');
  }
  async function analisarNovo(){
    var N = M.novo, c = cliente(), s = await sessao();
    if (!s) return avisar('Entre na sua conta para analisar.');
    var st = {fotos:'vai'}; pintaAnalise(st);
    try{
      if (!N.pid){
        var nome = (N.nome || N.desc.split(/[.\n]/)[0] || 'Análise de ' + new Date().toLocaleDateString('pt-PT')).trim().slice(0, 120);
        var p = await q(c.from('ia_projetos').insert({nome: nome, estado: 'em_analise', tipo: N.setor || null, obra_id: N.obra || null, descricao: N.desc || null, dados: N.loc ? {local: N.loc} : {}}).select().single());
        N.pid = p.id;
      }
      for (var i = 0; i < N.fotos.length; i++){
        var f = N.fotos[i]; if (f.id) continue;
        st.fotos_t = 'A enviar ' + (i + 1) + ' de ' + N.fotos.length + '…'; pintaAnalise(st);
        var caminho = s.user.id + '/' + N.pid + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
        var up = await c.storage.from(BUCKET).upload(caminho, f.blob, {contentType: 'image/jpeg', upsert: false});
        if (up.error) throw up.error;
        var im = await q(c.from('ia_imagens').insert({projeto_id: N.pid, storage_path: caminho, tipo: f.tipo || 'parede', largura: f.w, altura: f.h, tamanho: f.blob.size}).select().single());
        f.id = im.id;
      }
      st.fotos = 'ok'; st.fotos_t = N.fotos.length + ' fotografia(s) guardadas'; st.ia = 'vai';
      M.novo = null; // análise guardada: a próxima "Nova análise" começa vazia
      N.fotos.forEach(function(f){ if (f.url) URL.revokeObjectURL(f.url); });
      await correrAnalise(N.pid, N.fotos.map(function(f){ return f.id; }), N.desc, st);
      avisar('Análise guardada. Para outra pesquisa toque em "Nova análise".');
    }catch(x){
      console.error(x);
      ['fotos','ia','valid','fim'].forEach(function(k){ if (st[k] === 'vai') st[k] = 'erro'; });
      if (N.pid && st.fotos === 'ok'){ M.pid = N.pid; delete M.cache[N.pid]; pintaAnalise(st, erroBox((x.message || 'Erro') + ' As fotografias e a descrição ficaram guardadas nesta análise.', 'reanalisar-pid')); return; }
      M.novo = N; pintaAnalise(st, erroBox(x.message || 'Erro', 'retry-novo'));
    }
  }
  async function correrAnalise(pid, ids, desc, st){
    var t0 = Date.now(), tick = setInterval(function(){ st.ia_t = 'A aguardar a IA… ' + Math.round((Date.now() - t0) / 1000) + ' s (pode levar até 1 minuto)'; pintaAnalise(st); }, 1000);
    pintaAnalise(st);
    var d;
    try{ d = await chamar('analisar', {projeto_id: pid, imagens: ids, descricao_trabalho: desc || ''}); }
    finally{ clearInterval(tick); }
    st.ia = 'ok'; st.ia_t = 'Concluído em ' + Math.round(d.ms / 1000) + ' s';
    st.valid = 'ok'; st.valid_t = d.resultado.problemas_visiveis.length + ' problema(s) visível(eis), ' + d.resultado.materiais.length + ' material(ais)';
    st.fim = 'vai'; pintaAnalise(st);
    if (M.cfg){ M.cfg.usados_hoje = d.usados_hoje; M.cfg.limite_dia = d.limite_dia; }
    delete M.cache[pid]; await carregarProjeto(pid, true); await carregarProjetos();
    st.fim = 'ok'; pintaAnalise(st);
    // fica guardada na lista por baixo da Nova análise, pronta para uma nova
    M.pid = pid; M.recente = pid; M.vista = 'novo'; M.novo = null; M.cat = {};
    try{ var Pn = M.cache[pid]; if (Pn){ carregarProdutos(Pn); lojasAuto(Pn, true); } }catch(x){ console.warn(x); }
    setTimeout(function(){ abrir(); avisar('Análise guardada. Está na lista em baixo: toque para abrir.'); var g = document.querySelector('.iap-guardadas'); if (g) g.scrollIntoView({behavior: 'smooth', block: 'start'}); }, 600);
  }

  /* ---------------- página da análise (as 5 secções seguintes) ---------------- */
  async function vProjeto(){
    if (!M.pid && !M.proj.length) await carregarProjetos();
    if (!M.pid && M.vista === 'lojas'){ pinta('<div class="iap-sub">' + painelLojas(null) + '</div>'); return; }
    if (!M.pid){ pinta('<div class="iap-vazio">' + ic('camara', 'grande') + '<p>' + (M.proj.length ? 'Escolha uma análise guardada ou faça uma nova.' : 'Ainda não tem análises. Comece pela localização da obra.') + '</p><button type="button" class="iap-bt" data-iap="ir" data-v="novo">' + ic('camara') + 'Nova análise</button></div>' + listaGuardadas()); return; }
    aCarregar('A abrir a análise…');
    var P = await carregarProjeto(M.pid);
    var p = P.p, ob = obrasApp().find(function(o){ return o.id === p.obra_id; });
    // editar e eliminar ficam na lista "Análises guardadas"; aqui só o nome da análise
    var cab = '<div class="iap-ptit"><b>' + e(p.nome) + '</b><small>' + dataPt(p.created_at) + (ob ? ' · Obra: ' + e(ob.nome) : '') + '</small></div>';
    var corpo = M.vista === 'plano' ? sPlano(P) : M.vista === 'materiais' ? sMat(P) : M.vista === 'lojas' ? painelLojas(P) : M.vista === 'relat' ? sRel(P) : sDiag(P);
    pinta(cab + '<div class="iap-sub">' + corpo + '</div>');
  }
  function semDiag(P){
    return '<div class="iap-vazio">' + ic('ia', 'grande') + '<p>Esta análise ainda não foi feita pela IA.</p>' + (P.imgs.length ? '<button type="button" class="iap-bt" data-iap="reanalisar">' + ic('ia') + 'Analisar as ' + P.imgs.length + ' fotografias</button>' : '<button type="button" class="iap-bt" data-iap="ir" data-v="novo">' + ic('camara') + 'Nova análise</button>') + '</div>';
  }
  function barra(v){ var x = Math.round((Number(v) || 0) * 100); return '<span class="iap-conf" title="Grau de confiança"><i style="width:' + x + '%"></i></span><small>' + x + '%</small>'; }
  function galeria(P){ return P.imgs.length ? '<div class="iap-gal">' + P.imgs.map(function(im, i){ var u = P.urls[im.storage_path]; return '<figure>' + (u ? '<a href="' + u + '" target="_blank" rel="noopener"><img src="' + u + '" alt="Fotografia ' + (i + 1) + '" loading="lazy"></a>' : '<div class="iap-semimg">sem pré-visualização</div>') + '<figcaption>' + (i + 1) + ' · ' + e((FOTO_T.find(function(t){ return t[0] === im.tipo; }) || [0, im.tipo || 'Fotografia'])[1]) + '</figcaption></figure>'; }).join('') + '</div>' : ''; }
  var ADEQ = {adequado:['Adequado','ok'], adequado_com_condicoes:['Adequado com condições','cond'], nao_recomendado:['Não recomendado assim','nao'], sem_descricao:['Trabalho proposto pela IA','cond']};

  // conteúdo de cada parte da análise (abre no quadro lateral)
  function corpoDiag(P, c){
    var d = P.diags[0]; if (!d) return galeria(P) + semDiag(P);
    var R = d.resultado || {}, su = R.superficie || {}, T = R.analise_trabalho || {}, ad = ADEQ[T.adequacao] || ADEQ.sem_descricao;
    var probs = R.problemas_visiveis || [], hipo = R.hipoteses || [], avisos = (R.avisos_seguranca || []).length + ((R.inspecao_presencial || {}).recomendada ? 1 : 0);
    var conf = (R.informacao_a_confirmar || []).length + (R.perguntas || []).length + (R.fotografias_adicionais || []).length;
    var altas = probs.filter(function(x){ return x.gravidade === 'alta'; }).length;
    var cats = [['resumo', 'Resumo'], ['trabalho', 'Trabalho a fazer', '', ad[1] === 'nao' ? 'mal' : ad[1] === 'ok' ? 'bom' : 'cond'], ['problemas', 'Problemas', probs.length, altas ? 'mal' : ''], ['causas', 'Causas', hipo.length], ['avisos', 'Avisos', avisos || '', avisos ? 'cond' : ''], ['confirmar', 'A confirmar', conf || ''], ['fotos', 'Fotografias', P.imgs.length]];
    var lst = function(t, a){ return a && a.length ? '<h5>' + t + '</h5><ul class="iap-pontos">' + a.map(function(x){ return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' : ''; };
    var corpo = '';
    if (c === 'resumo') corpo = '<section class="iap-card destaque"><div class="iap-res-cab"><h4>Resumo da análise</h4><span class="iap-mut">' + horaPt(d.created_at) + '</span></div>' +
      '<div class="iap-sup"><span><small>Superfície</small><b>' + e(su.tipo) + '</b></span><span><small>Material provável</small><b>' + e(su.material_provavel) + '</b></span><span><small>Local</small><b>' + e(su.interior_exterior) + '</b></span><span><small>Estado aparente</small><b>' + e(String(su.estado_geral || '').replace('_', ' ')) + '</b></span><span><small>Área estimada</small><b>' + ((R.area_estimada_m2 || {}).valor ? '≈ ' + n2(R.area_estimada_m2.valor, 1) + ' m²' : '—') + '</b></span><span><small>Confiança</small><b>' + pct(R.confianca_geral) + '</b></span></div>' +
      '<p class="iap-resumo">' + e(R.resumo) + '</p>' + ((R.area_estimada_m2 || {}).nota ? '<p class="iap-mut s">Área: ' + e(R.area_estimada_m2.nota) + '</p>' : '') +
      '<div class="iap-atalhos"><button type="button" class="iap-atalho" data-iap="cat" data-k="analise" data-c="problemas">' + ic('aviso') + '<b>' + probs.length + '</b><span>problemas visíveis</span></button><button type="button" class="iap-atalho" data-iap="cat" data-k="analise" data-c="trabalho">' + ic('plano') + '<b class="iap-adeq a-' + ad[1] + '">' + ad[0] + '</b><span>o seu trabalho</span></button><button type="button" class="iap-atalho" data-iap="ir" data-v="materiais">' + ic('balde') + '<b>' + matsAtuais(P).length + '</b><span>materiais sugeridos</span></button><button type="button" class="iap-atalho" data-iap="video-ir">' + ic('camara') + '<b>Vídeo</b><span>tutorial da IA</span></button></div></section>';
    else if (c === 'trabalho') corpo = '<section class="iap-card iap-trab"><div class="iap-res-cab"><h4>Trabalho a fazer no imóvel</h4><span class="iap-adeq a-' + ad[1] + '">' + ad[0] + '</span></div>' +
      (P.p.descricao ? '<p class="iap-desc"><small>O que descreveu</small>' + e(P.p.descricao) + '</p>' : '') + (T.entendimento ? '<p><b>A IA entendeu:</b> ' + e(T.entendimento) + '</p>' : '') + (T.avaliacao ? '<p>' + e(T.avaliacao) + '</p>' : '') +
      lst('Fazer antes', T.trabalhos_previos) + lst('Pontos de atenção', T.pontos_atencao) + lst('Sugestões', T.sugestoes) + '</section>';
    else if (c === 'problemas') corpo = '<section class="iap-card"><h4>Problemas visíveis</h4>' + (probs.length ? '<ul class="iap-probs">' + probs.map(function(x){ return '<li><span class="iap-grav g-' + x.gravidade + '">' + (GRAV[x.gravidade] || x.gravidade) + '</span><div><b>' + e(x.problema) + '</b>' + (x.imagem ? ' <small>(foto ' + x.imagem + ')</small>' : '') + '<p>' + e(x.descricao) + (x.localizacao ? ' <small>· ' + e(x.localizacao) + '</small>' : '') + '</p></div></li>'; }).join('') + '</ul>' : '<p class="iap-mut">Nenhum problema visível identificado.</p>') + '</section>';
    else if (c === 'causas') corpo = '<section class="iap-card"><h4>Causas possíveis e confiança</h4>' + (hipo.length ? '<ul class="iap-hips">' + hipo.map(function(h){ return '<li><div class="iap-hip-t"><b>' + e(h.hipotese) + '</b>' + barra(h.confianca) + '</div><p>' + e(h.fundamento) + '</p>' + (h.como_confirmar ? '<p class="iap-mut"><b>Como confirmar:</b> ' + e(h.como_confirmar) + '</p>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="iap-mut">Sem hipóteses.</p>') + '</section>';
    else if (c === 'avisos'){ var insp = R.inspecao_presencial || {}; corpo = (insp.recomendada ? '<div class="iap-alerta">' + ic('aviso') + '<div><b>Inspeção presencial recomendada</b><p>' + e(insp.motivo) + '</p></div></div>' : '') + ((R.avisos_seguranca || []).length ? '<div class="iap-alerta suave">' + ic('aviso') + '<div><b>Avisos técnicos e de segurança</b><ul>' + R.avisos_seguranca.map(function(x){ return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div></div>' : '') || '<p class="iap-mut">Sem avisos.</p>'; }
    else if (c === 'confirmar') corpo = '<section class="iap-card"><h4>A confirmar</h4>' + (lst('Informação em falta', R.informacao_a_confirmar) + lst('Perguntas da IA', R.perguntas) + lst('Fotografias que ajudariam', R.fotografias_adicionais) || '<p class="iap-mut">Nada a confirmar.</p>') +
      '<label class="iap-larga">Respostas ou mais pormenores<textarea data-iap-n="reobs" rows="3" maxlength="1500" placeholder="Responda às perguntas ou acrescente informação…"></textarea></label><div class="iap-acoes"><label class="iap-bt iap-sec">' + ic('camara') + 'Juntar fotografias<input type="file" accept="image/*" multiple data-iap-mais hidden></label><button type="button" class="iap-bt" data-iap="reanalisar">' + ic('ia') + 'Analisar de novo</button></div></section>';
    else if (c === 'inventario'){ var inv = R.inventario || [];
      corpo = inv.length ? '<section class="iap-card"><p class="iap-mut s">' + inv.length + ' objetos e elementos identificados nas fotografias, com o que fazer a cada um.</p><ul class="iap-inv">' + inv.map(function(x){ return '<li><div class="iap-inv-t"><b>' + e(x.item) + '</b>' + (x.zona ? '<em>' + e(x.zona) + '</em>' : '') + '</div>' + (x.estado ? '<span>' + e(x.estado) + '</span>' : '') + (x.acao ? '<small>' + ic('seta') + e(x.acao) + '</small>' : '') + '</li>'; }).join('') + '</ul></section>' : '<p class="iap-mut">A IA não listou objetos nesta análise. As análises novas trazem o inventário de tudo o que se vê nas fotografias.</p>'; }
    else if (c === 'fotos'){ var fa = R.fotos_analise || [];
      corpo = P.imgs.map(function(im, k){ var u = P.urls[im.storage_path], a2 = fa.find(function(x){ return x.imagem === k + 1; }) || fa[k];
        return '<section class="iap-card iap-foto-d">' + (u ? '<a href="' + u + '" target="_blank" rel="noopener"><img src="' + u + '" alt="Fotografia ' + (k + 1) + '" loading="lazy"></a>' : '') + '<h4>Fotografia ' + (k + 1) + ' · ' + e((FOTO_T.find(function(t){ return t[0] === im.tipo; }) || [0, im.tipo || 'Fotografia'])[1]) + '</h4>' +
          (a2 ? '<p>' + e(a2.descricao) + '</p>' + (a2.elementos && a2.elementos.length ? '<h5>O que a IA identificou</h5><ul class="iap-pontos">' + a2.elementos.map(function(x){ return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' : '') : '<p class="iap-mut">Sem descrição detalhada nesta análise.</p>') +
          (probs.filter(function(x){ return x.imagem === k + 1; }).length ? '<h5>Problemas nesta fotografia</h5><ul class="iap-pontos">' + probs.filter(function(x){ return x.imagem === k + 1; }).map(function(x){ return '<li><b>' + e(x.problema) + '</b>' + (x.localizacao ? ' — ' + e(x.localizacao) : '') + '</li>'; }).join('') + '</ul>' : '') + '</section>'; }).join('') || galeria(P); }
    else corpo = galeria(P);
    return corpo;
  }
  var TITULO_Q = {resumo:'Resumo da análise', trabalho:'Trabalho a fazer', problemas:'Problemas visíveis', causas:'Causas possíveis', avisos:'Avisos de segurança', confirmar:'A confirmar', fotos:'Fotografias em pormenor', inventario:'Inventário: o que a IA viu'};
  // Análise da IA resumida: cartão de resumo + mosaico de ícones 3D; cada ícone abre um quadro lateral com o detalhe
  function sDiag(P){
    var d = P.diags[0]; if (!d) return galeria(P) + semDiag(P);
    var R = d.resultado || {}, su = R.superficie || {}, T = R.analise_trabalho || {}, ad = ADEQ[T.adequacao] || ADEQ.sem_descricao, est = R.estimativa || {};
    var probs = R.problemas_visiveis || [], hipo = R.hipoteses || [], inv = R.inventario || [], avisos = (R.avisos_seguranca || []).length + ((R.inspecao_presencial || {}).recomendada ? 1 : 0);
    var conf = (R.informacao_a_confirmar || []).length + (R.perguntas || []).length + (R.fotografias_adicionais || []).length;
    var altas = probs.filter(function(x){ return x.gravidade === 'alta'; }).length, si = setorInfo(P.p.tipo), area = (R.area_estimada_m2 || {}).valor;
    var fotos = P.imgs.slice(0, 6).map(function(im, k){ var u = P.urls[im.storage_path]; return u ? '<button type="button" class="iap-res-foto" data-iap="quadro" data-c="fotos" aria-label="Ver fotografia ' + (k + 1) + ' em pormenor"><img src="' + u + '" alt="" loading="lazy"><span>' + (k + 1) + '</span></button>' : ''; }).join('');
    var tiles = [
      ['fotos', '📷', 'c-azul', 'Fotografias', P.imgs.length + ' em pormenor'],
      ['trabalho', '📝', ad[1] === 'nao' ? 'c-laranja' : 'c-verde', 'Trabalho a fazer', ad[0]],
      ['problemas', '🔎', altas ? 'c-laranja' : 'c-roxo', 'Problemas', probs.length ? probs.length + ' visíveis' + (altas ? ' · ' + altas + ' graves' : '') : 'nenhum visível'],
      inv.length ? ['inventario', '📦', 'c-ciano', 'Inventário', inv.length + ' objetos e zonas'] : null,
      ['causas', '💡', 'c-roxo', 'Causas possíveis', hipo.length ? hipo.length + ' hipóteses' : 'sem hipóteses'],
      ['avisos', '🛡', avisos ? 'c-laranja' : 'c-verde', 'Segurança', avisos ? avisos + ' aviso(s)' : 'sem avisos'],
      ['confirmar', '📋', 'c-azul', 'A confirmar', conf ? conf + ' ponto(s)' : 'nada a confirmar']
    ].filter(Boolean);
    return '<section class="iap-card destaque iap-res3">' +
      '<div class="iap-res-cab">' + (si ? '<span class="iap-res-setor">' + ic3(si[2], si[3], 34) + '<b>' + si[1] + '</b></span>' : '<h4>Resumo da análise</h4>') + '<span class="iap-mut">' + horaPt(d.created_at) + '</span></div>' +
      '<p class="iap-resumo">' + e(R.resumo) + '</p>' +
      '<div class="iap-res-num">' +
        (su.estado_geral && su.estado_geral !== 'indeterminado' ? '<span><small>Estado</small><b>' + e(String(su.estado_geral).replace('_', ' ')) + '</b></span>' : '') +
        (area ? '<span><small>Área estimada</small><b>≈ ' + n2(area, 0) + ' m²</b></span>' : '') +
        (est.tempo ? '<span><small>Tempo estimado</small><b>' + e(est.tempo) + '</b></span>' : '') +
        (est.pessoas ? '<span><small>Equipa</small><b>' + est.pessoas + ' pessoa' + (est.pessoas === 1 ? '' : 's') + '</b></span>' : '') +
        '<span><small>Confiança</small><b>' + Math.round((R.confianca_geral || 0) * 100) + '%</b></span></div>' +
      (fotos ? '<div class="iap-res-fotos">' + fotos + '</div>' : '') + '</section>' +
      '<div class="iap-mosaico">' + tiles.map(function(t){ return '<button type="button" class="iap-tile" data-iap="quadro" data-c="' + t[0] + '">' + ic3(t[1], t[2], 46) + '<b>' + t[3] + '</b><small>' + e(t[4]) + '</small></button>'; }).join('') + '</div>' +
      '<p class="iap-nota">A IA Projetos é uma ferramenta de apoio técnico: não substitui uma inspeção presencial.</p>';
  }
  // quadro lateral à direita (fecha com ✕, ao tocar fora, Esc ou o botão voltar do telemóvel)
  function abrirQuadro(titulo, html){
    fecharQuadro(true);
    var r = el(); if (!r) return;
    var f = document.createElement('div'); f.className = 'iap-q-fundo'; f.setAttribute('data-iap', 'q-fechar');
    var q2 = document.createElement('aside'); q2.className = 'iap-quadro'; q2.setAttribute('role', 'dialog'); q2.setAttribute('aria-modal', 'true'); q2.setAttribute('aria-labelledby', 'iap-q-tit');
    q2.innerHTML = '<header class="iap-q-cab"><h3 id="iap-q-tit">' + e(titulo) + '</h3><button type="button" class="iap-q-x" data-iap="q-fechar" aria-label="Fechar">' + ic('fechar') + '</button></header><div class="iap-q-corpo">' + html + '</div>';
    r.appendChild(f); r.appendChild(q2); document.documentElement.classList.add('iap-q-aberto');
    requestAnimationFrame(function(){ f.classList.add('on'); q2.classList.add('on'); var x = q2.querySelector('.iap-q-x'); if (x) x.focus({preventScroll: true}); });
    try{ history.pushState({iapq: 1}, ''); }catch(x){}
  }
  function fecharQuadro(semHist){
    var r = el(); if (!r) return; var q2 = r.querySelector('.iap-quadro'), f = r.querySelector('.iap-q-fundo'); if (!q2) return;
    q2.remove(); if (f) f.remove(); document.documentElement.classList.remove('iap-q-aberto');
    if (!semHist && history.state && history.state.iapq) history.back();
  }
  window.addEventListener('popstate', function(){ fecharQuadro(true); });
  document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape') fecharQuadro(); });

  function sPlano(P){
    var d = P.diags[0]; if (!d) return semDiag(P);
    var R = d.resultado || {}, pl = R.plano || {}, pr = pl.primario || {}, pi = pl.pintura || {}, T = R.analise_trabalho || {};
    var passos = function(a){ return a && a.length ? '<ol class="iap-ol">' + a.map(function(x){ return '<li><b>' + e(x.passo) + '</b>' + (x.detalhe ? '<p>' + e(x.detalhe) + '</p>' : '') + '</li>'; }).join('') + '</ol>' : '<p class="iap-mut">Sem passos indicados nesta fase.</p>'; };
    var fases = [];
    if ((T.trabalhos_previos || []).length) fases.push(['antes', 'Antes de começar', T.trabalhos_previos.length, '<ol class="iap-ol">' + T.trabalhos_previos.map(function(x){ return '<li><b>' + e(x) + '</b></li>'; }).join('') + '</ol>']);
    // setores que não são pintura: fases próprias do setor, escritas pela IA
    var et = R.etapas || [];
    if (et.length && P.p.tipo && P.p.tipo !== 'pintura'){
      et.forEach(function(x, k){ fases.push(['e' + k, x.fase, (x.passos || []).length, passos(x.passos)]); });
      fases.push(['res', 'Resultado', '', '<p>' + e(pl.resultado_esperado || '—') + '</p>' + ((R.estimativa || {}).tempo ? '<p class="iap-mut"><b>Tempo estimado:</b> ' + e(R.estimativa.tempo) + (R.estimativa.pessoas ? ', ' + R.estimativa.pessoas + ' pessoa(s)' : '') + '</p>' : '')]);
    } else {
    fases.push(['prep', 'Preparação', (pl.preparacao || []).length, passos(pl.preparacao)]);
    fases.push(['trat', 'Tratamento', (pl.tratamento || []).length, passos(pl.tratamento)]);
    fases.push(['prim', 'Primário', pr.necessario ? 1 : '', '<p><b>' + (pr.necessario ? 'Necessário' : 'Não indicado como necessário') + '</b>' + (pr.tipo ? ': ' + e(pr.tipo) : '') + '</p>' + (pr.motivo ? '<p>' + e(pr.motivo) + '</p>' : '') + (pr.condicoes ? '<p class="iap-mut"><b>Condições:</b> ' + e(pr.condicoes) + '</p>' : '')]);
    fases.push(['pint', 'Pintura', pi.demaos ? pi.demaos + '×' : '', '<div class="iap-sup"><span><small>Tipo de tinta</small><b>' + e(pi.tipo_tinta) + '</b></span><span><small>Acabamento</small><b>' + e(pi.acabamento) + '</b></span><span><small>Demãos</small><b>' + (pi.demaos || '—') + '</b></span></div><p><b>Secagem:</b> ' + e(pi.secagem) + '</p>' + (pi.condicoes ? '<p><b>Condições de aplicação:</b> ' + e(pi.condicoes) + '</p>' : '') + ((pi.ferramentas || []).length ? '<p><b>Ferramentas:</b> ' + pi.ferramentas.map(e).join(', ') + '</p>' : '')]);
    fases.push(['res', 'Resultado', '', '<p>' + e(pl.resultado_esperado || '—') + '</p>']);
    }
    var c = M.cat.plano && fases.some(function(f){ return f[0] === M.cat.plano; }) ? M.cat.plano : fases[0][0], i = fases.findIndex(function(f){ return f[0] === c; }), f = fases[i];
    return seletor('plano', fases.map(function(x, k){ return [x[0], (k + 1) + '. ' + x[1], x[2]]; }), c) +
      '<section class="iap-card destaque"><div class="iap-res-cab"><h4>' + (i + 1) + '. ' + f[1] + '</h4><span class="iap-mut">fase ' + (i + 1) + ' de ' + fases.length + '</span></div>' + f[3] +
      '<div class="iap-pe">' + (i > 0 ? '<button type="button" class="iap-bt iap-sec" data-iap="cat" data-k="plano" data-c="' + fases[i - 1][0] + '">Anterior</button>' : '<span></span>') + (i < fases.length - 1 ? '<button type="button" class="iap-bt" data-iap="cat" data-k="plano" data-c="' + fases[i + 1][0] + '">Seguinte: ' + fases[i + 1][1] + ic('seta') + '</button>' : '<button type="button" class="iap-bt iap-concluir" data-iap="concluir" data-v="materiais">' + ic('certo') + 'Concluir plano</button>') + '</div></section>' +
      '<p class="iap-nota">Respeite sempre as fichas técnicas e de segurança dos fabricantes e as condições reais do suporte.</p>';
  }
  var ORDEM_ETAPAS = ['protecao','limpeza','reparacao','tratamento','primario','pintura','ferramentas'];
  var LOJA_DE = {pintura:'tintas', primario:'tintas', tratamento:'tintas', ferramentas:'ferramentas', protecao:'construcao', limpeza:'construcao', reparacao:'construcao', execucao:'construcao', acabamento:'construcao'};
  function sugestaoIA(P, m){
    var R = (P.diags[0] || {}).resultado || {}, lista = R.materiais || [];
    var x = lista[m.ordem] && lista[m.ordem].nome === m.nome ? lista[m.ordem] : lista.find(function(y){ return y.nome === m.nome; });
    return x || {};
  }
  function sMat(P){
    var mats = matsAtuais(P); if (!P.diags[0] && !mats.length) return semDiag(P);
    var grupos = {};
    mats.forEach(function(m){ (grupos[m.etapa || 'ferramentas'] = grupos[m.etapa || 'ferramentas'] || []).push(m); });
    var cats = ORDEM_ETAPAS.filter(function(k){ return grupos[k]; });
    var c = M.cat.mat && grupos[M.cat.mat] ? M.cat.mat : cats[0];
    setTimeout(function(){ carregarProdutos(P); }, 0);
    var area = ((P.diags[0] || {}).resultado || {}).area_estimada_m2 || {};
    return '<div class="iap-info-l">' + ic('ia') + '<span>A IA mediu ' + (area.valor ? '<b>≈ ' + n2(area.valor, 1) + ' m²</b>' : 'a área') + ' e sugere a quantidade e a embalagem de cada material. Só precisa de ajustar a quantidade.</span></div>' + avisoProdutos(P) +
      seletor('mat', cats.map(function(k){ return [k, ETAPA_N[k], grupos[k].length]; }), c) +
      '<section class="iap-card destaque"><div class="iap-res-cab"><h4>' + ETAPA_N[c] + '</h4><button type="button" class="iap-bt iap-sec iap-mini" data-iap="comprar" data-t="' + (eLimpeza(P.p.tipo) ? 'limpeza' : LOJA_DE[c] || 'todas') + '">' + ic('mapa') + 'Lojas perto</button></div><div class="iap-mats">' + grupos[c].map(function(m){ return cartaoMat(m, P); }).join('') + '</div>' +
      (function(){ var i = cats.indexOf(c); return '<div class="iap-pe">' + (i > 0 ? '<button type="button" class="iap-bt iap-sec" data-iap="cat" data-k="mat" data-c="' + cats[i - 1] + '">Anterior</button>' : '<span></span>') +
        (i < cats.length - 1 ? '<button type="button" class="iap-bt" data-iap="cat" data-k="mat" data-c="' + cats[i + 1] + '">Seguinte: ' + ETAPA_N[cats[i + 1]] + ic('seta') + '</button>' : '<button type="button" class="iap-bt iap-concluir" data-iap="concluir" data-v="lojas">' + ic('certo') + 'Concluir lista</button>') + '</div>'; })() + '</section>';
  }
  function cartaoMat(m, P){
    var s = sugestaoIA(P || M.cache[M.pid] || {diags: []}, m), passo = /^(l|kg)$/i.test(m.unidade || '') ? 0.5 : 1;
    return '<article class="iap-mat"><div class="iap-mat-t"><b>' + e(m.nome) + '</b>' + (m.categoria ? '<span class="iap-tag">' + e(m.categoria) + '</span>' : '') + '</div>' +
      (m.finalidade ? '<p>' + e(m.finalidade) + '</p>' : '') +
      (s.embalagem_sugerida || s.quantidade_sugerida ? '<div class="iap-sug">' + ic('ia') + '<div><b>Sugestão da IA: ' + e(s.embalagem_sugerida || (n2(s.quantidade_sugerida) + ' ' + (m.unidade || ''))) + '</b>' + (s.base_calculo ? '<small>' + e(s.base_calculo) + '</small>' : '') + '</div></div>' : '') +
      '<div class="iap-qtd"><span>Quantidade</span><div class="iap-step"><button type="button" data-iap="qtd" data-id="' + m.id + '" data-d="-' + passo + '" aria-label="Menos">−</button><input type="number" inputmode="decimal" min="0" step="' + passo + '" data-iap-mq="' + m.id + '" value="' + (m.quantidade == null ? '' : m.quantidade) + '" placeholder="0" aria-label="Quantidade de ' + e(m.nome) + '"><button type="button" data-iap="qtd" data-id="' + m.id + '" data-d="' + passo + '" aria-label="Mais">+</button></div><em>' + e(m.unidade || 'un') + '</em></div>' +
      (m.rendimento ? '<p class="iap-mut s">Rendimento típico: ' + e(m.rendimento) + '</p>' : '') +
      blocoProdutos(m) + '</article>';
  }

  /* ---------------- produtos reais à venda em Portugal ---------------- */
  var LOJAS_PT = [['Leroy Merlin','leroymerlin.pt'],['AKI','aki.pt'],['Bricomarché','bricomarche.pt'],['Maxmat','maxmat.pt'],['Worten','worten.pt']];
  function ligacoesPesquisa(q){
    var g = 'https://www.google.com/search?tbm=shop&gl=pt&hl=pt-PT&q=' + encodeURIComponent(q);
    return '<div class="iap-prod-links"><a class="iap-bt iap-mini" href="' + g + '" target="_blank" rel="noopener">' + ic('lupa') + 'Ver preços em Portugal</a>' +
      LOJAS_PT.map(function(l){ return '<a class="iap-chip-l" href="https://www.google.com/search?hl=pt-PT&gl=pt&q=' + encodeURIComponent(q + ' site:' + l[1]) + '" target="_blank" rel="noopener">' + l[0] + '</a>'; }).join('') + '</div>';
  }
  function blocoProdutos(m){
    var P = M.cache[M.pid] || {}, PR = M.prod[M.pid] || {}, lista = PR.res ? PR.res[m.id] : undefined;
    var cab = '<div class="iap-prod-cab"><b>Produtos no mercado português</b><button type="button" class="iap-bt iap-sec iap-mini" data-iap="comprar" data-t="' + (M.cache[M.pid] && eLimpeza(M.cache[M.pid].p.tipo) ? 'limpeza' : LOJA_DE[m.etapa] || 'todas') + '">' + ic('mapa') + 'Onde comprar perto</button></div>';
    var corpo;
    if (PR.aCarregar && lista === undefined) corpo = '<div class="iap-prods">' + [1, 2, 3].map(function(){ return '<div class="iap-prod esq"><i></i><span></span><span></span></div>'; }).join('') + '</div>';
    else if (lista && lista.length) corpo = '<div class="iap-prods">' + lista.map(function(x){ return '<a class="iap-prod" href="' + e(x.link) + '" target="_blank" rel="noopener"><img src="' + e(x.imagem) + '" alt="' + e(x.titulo) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><span class="t">' + e(x.titulo) + '</span>' + (x.preco ? '<span class="p">' + e(x.preco) + '</span>' : '') + (x.loja ? '<span class="l">' + e(x.loja) + '</span>' : '') + '</a>'; }).join('') + '</div>' +
      '<p class="iap-mut s">Imagens, preços e lojas tal como aparecem na fonte (' + e(PR.fonte || 'pesquisa') + ') no momento da pesquisa; confirme na loja.</p>';
    else corpo = (PR.res && lista && !lista.length ? '<p class="iap-mut s">A pesquisa não devolveu produtos para este material.</p>' : '');
    return '<div class="iap-prodbox">' + cab + corpo + ligacoesPesquisa(m.nome) + '</div>';
  }
  function avisoProdutos(P){
    var PR = M.prod[P.p.id];
    if (PR && PR.semFornecedor) return '<div class="iap-alerta suave">' + ic('lupa') + '<div><b>Imagens de produtos por ativar</b><p>Para mostrar aqui as fotografias, marcas e preços dos produtos à venda em Portugal, o servidor precisa de uma chave de pesquisa de produtos (Google Shopping). Enquanto isso, cada material tem ligações diretas para ver os produtos e preços nas lojas portuguesas.</p></div></div>';
    if (PR && PR.erro) return erroBox('A pesquisa de produtos não respondeu: ' + PR.erro);
    return '';
  }
  async function carregarProdutos(P){
    var pid = P.p.id; M.prod[pid] = M.prod[pid] || {};
    var PR = M.prod[pid]; if (PR.res || PR.aCarregar || PR.semFornecedor) return;
    var guardado = (P.p.dados || {}).produtos;
    if (guardado && guardado.diag === (P.diags[0] || {}).id){ PR.res = guardado.res; PR.fonte = guardado.fonte; return reMat(); }
    var mats = matsAtuais(P).slice(0, 10);
    if (!mats.length) return;
    PR.aCarregar = true; reMat();
    try{
      var d = await chamar('produtos', {consultas: mats.map(function(m){ return {id: m.id, q: m.nome}; })});
      if (!d.fornecedor){ PR.semFornecedor = true; }
      else {
        PR.res = d.resultados || {}; PR.fonte = d.fornecedor;
        try{ var dados = Object.assign({}, P.p.dados || {}, {produtos: {diag: (P.diags[0] || {}).id, fonte: d.fornecedor, res: PR.res, em: new Date().toISOString()}});
          P.p = await q(cliente().from('ia_projetos').update({dados: dados}).eq('id', pid).select().single()); }catch(x){ console.warn('guardar produtos', x); }
      }
    }catch(x){ PR.erro = x.message; }
    PR.aCarregar = false; reMat();
  }
  function reMat(){ if (M.vista !== 'materiais') return; var y = window.scrollY; vProjeto().then(function(){ window.scrollTo(0, y); }); }

  /* ---------------- onde comprar: lojas reais perto ---------------- */
  var TIPO_LOJA = [['todas','Todas'],['construcao','Materiais de construção'],['tintas','Tintas'],['ferramentas','Ferramentas'],['supermercados','Supermercados'],['bazar','Lojas chinesas e bazares'],['limpeza','Produtos de limpeza']];
  // que tipo de loja é, pelo que diz o OpenStreetMap, e o que costuma ter para a obra
  var GENERO_LOJA = {doityourself:['Bricolage','🧰','c-laranja'], hardware:['Ferragens e ferramentas','🔧','c-laranja'], trade:['Materiais de construção','🧱','c-laranja'], building_materials:['Materiais de construção','🧱','c-laranja'], paint:['Tintas','🎨','c-roxo'], tool_hire:['Aluguer de ferramentas','🛠','c-laranja'],
    supermarket:['Supermercado','🏬','c-verde','secção de bricolage e produtos de limpeza'], hypermarket:['Hipermercado','🏬','c-verde','bricolage, ferramentas e limpeza'], department_store:['Grande armazém','🏬','c-verde','bricolage e utilidades'],
    variety_store:['Loja chinesa / bazar','🏬','c-azul','ferramentas, limpeza e utilidades a bom preço'], general:['Loja chinesa / bazar','🏬','c-azul','ferramentas, limpeza e utilidades'], houseware:['Utilidades e casa','🧴','c-azul','limpeza e arrumação'], chemist:['Drogaria','🧴','c-ciano','produtos de limpeza']};
  var lojaPadrao = function(P){ return P && eLimpeza(P.p.tipo) ? 'limpeza' : 'todas'; };
  function painelLojas(P){
    if (P) lojasAuto(P, false);
    var L = M.lojas || {tipo: lojaPadrao(P), raio:10, local:''};
    var locA = P && (P.p.dados || {}).local;
    var mats = P ? matsAtuais(P) : [];
    var res = '';
    if (L.aCarregar) res = '<div class="iap-vazio"><span class="iap-roda"></span><p>A procurar lojas…</p></div>';
    else if (L.semGPS) res = ajudaGPS(L.semGPS);
    else if (L.erro) res = erroBox(L.erro);
    else if (L.dados){
      var D = L.dados;
      res = '<p class="iap-mut">' + D.lojas.length + ' loja(s) até ' + L.raio + ' km' + (D.origem && D.origem.nome ? ' de ' + e(D.origem.nome.split(',').slice(0, 2).join(',')) : ' da sua localização atual (GPS)') + '. Fonte: ' + e(D.fonte) + '. Distâncias em linha reta.</p>' +
        '<p class="iap-aviso-l">' + ic('aviso') + 'Stock, preços e horários não são confirmados aqui: contacte a loja antes de se deslocar.</p>' +
        (D.lojas.length ? '<ul class="iap-lojas">' + D.lojas.map(function(l){ var rota = 'https://www.google.com/maps/dir/?api=1&destination=' + l.lat + ',' + l.lon, mapa = 'https://www.google.com/maps/search/?api=1&query=' + l.lat + ',' + l.lon, tel = l.telefone ? e(l.telefone.replace(/\s/g, '')) : '';
          var gl = GENERO_LOJA[l.tipo];
          return '<li>' + (gl ? '<span class="iap-lj-ic">' + ic3(gl[1], gl[2], 38) + '</span>' : '') + '<div><b>' + e(l.nome) + '</b>' + (gl ? '<span class="iap-lj-g">' + gl[0] + (gl[3] ? ' · ' + gl[3] : '') + '</span>' : '') + '<small>' + e(l.morada || 'Morada não indicada na fonte') + '</small>' + (l.telefone ? '<small>Tel.: ' + e(l.telefone) + '</small>' : '') + '</div><span class="iap-dist">' + n2(l.distancia_km, 1) + ' km</span><div class="iap-lj-a"><a class="iap-bt iap-mini" href="' + rota + '" target="_blank" rel="noopener">' + ic('rota') + 'Como chegar</a><a class="iap-bt iap-sec iap-mini" href="' + mapa + '" target="_blank" rel="noopener">' + ic('mapa') + 'Ver no mapa</a>' + (tel ? '<a class="iap-bt iap-sec iap-mini" href="tel:' + tel + '">Ligar</a>' : '') + (l.site ? '<a class="iap-bt iap-sec iap-mini" href="' + e(/^https?:/.test(l.site) ? l.site : 'https://' + l.site) + '" target="_blank" rel="noopener">' + ic('globo') + 'Site</a>' : '') + '</div></li>'; }).join('') + '</ul>' : '<p class="iap-mut">Não foram encontradas lojas nesta distância. Aumente a distância ou pesquise outra localidade.</p>');
    }
    return (mats.length ? '<section class="iap-card"><h4>' + ic('balde') + ' Lista de compras desta análise</h4><ul class="iap-compras">' + mats.map(function(m){ return '<li><span>' + e(m.nome) + '</span><small>' + (m.quantidade == null ? (ETAPA_N[m.etapa] || '') : n2(m.quantidade) + ' ' + e(m.unidade || '')) + '</small></li>'; }).join('') + '</ul></section>' : '') +
      '<section class="iap-card"><h4>' + ic('mapa') + ' Lojas perto ' + (locA && L.origemAnalise ? 'da obra' : 'de si') + '</h4>' + (locA ? '<div class="iap-ok-box pq">' + ic('mapa') + '<div><b>Localização da obra</b><span>' + e(locA.nome || 'posição guardada') + '</span></div><button type="button" class="iap-bt iap-sec iap-mini" data-iap="lojas-obra">Procurar aqui</button></div>' : '') + seletor('lojatipo', TIPO_LOJA.map(function(t){ return [t[0], t[1]]; }), L.tipo || 'todas') + '<div class="iap-campos col2"><label>Localidade ou código postal<input data-iap-l="local" value="' + e(L.local || '') + '" placeholder="Ex.: Braga ou 4700-000"></label>' +
      '<label>Distância<select data-iap-l="raio">' + [3, 5, 10, 20, 30].map(function(r){ return '<option value="' + r + '"' + (Number(L.raio) === r ? ' selected' : '') + '>até ' + r + ' km</option>'; }).join('') + '</select></label></div>' +
      '<div class="iap-acoes"><button type="button" class="iap-bt" data-iap="lojas-gps">' + ic('mapa') + 'Usar a minha localização</button><button type="button" class="iap-bt iap-sec" data-iap="lojas-local">' + ic('lupa') + 'Pesquisar localidade</button></div>' +
      '<p class="iap-mut s">A localização só é pedida quando toca em "Usar a minha localização", é usada só para procurar as lojas no OpenStreetMap e não fica guardada.</p></section>' + res;
  }
  // procura sozinha a partir da localização guardada na análise (uma vez por análise)
  function lojasAuto(P, forcar){
    var pid = P.p.id, loc = (P.p.dados || {}).local;
    if (M.lojas && M.lojas.pid === pid && !forcar) return;
    M.lojas = {pid: pid, tipo: (M.lojas && M.lojas.pid === pid && M.lojas.tipo) || lojaPadrao(P), raio: 10, local: loc && loc.local ? loc.local : ''};
    if (loc) setTimeout(function(){ procurarComLocal(loc); }, 0);
  }
  async function procurarComLocal(loc){
    var L = M.lojas; if (!L) return;
    var pedido = {tipo: L.tipo, raio_km: L.raio};
    if (loc.lat != null){ pedido.lat = loc.lat; pedido.lon = loc.lon; } else pedido.local = loc.local || loc.nome;
    L.aCarregar = true; L.erro = null; L.semGPS = null; L.origemAnalise = true; if (M.vista === 'lojas') vProjeto();
    try{ L.dados = await lojasNoAparelho(pedido); if (loc.nome) L.dados.origem.nome = loc.nome; }
    catch(x){ try{ L.dados = await chamar('lojas', pedido); }catch(y){ L.erro = (x && x.utilizador) ? x.message : y.message; L.dados = null; } }
    L.aCarregar = false; if (M.vista === 'lojas') vProjeto();
  }
  async function procurarLojas(gps){
    M.lojas = M.lojas || {pid: M.pid, tipo:'todas', raio:10, local:''};
    var L = M.lojas, pedido = {tipo: L.tipo, raio_km: L.raio}; L.origemAnalise = false;
    if (gps){
      L.semGPS = null;
      if (!navigator.geolocation){ L.semGPS = 'sem'; L.erro = null; return vProjeto(); }
      L.aCarregar = true; L.erro = null; vProjeto();
      try{ var pos = await obterPosicao(); pedido.lat = pos.coords.latitude; pedido.lon = pos.coords.longitude; L.local = ''; }
      catch(x){ L.aCarregar = false; L.semGPS = x && x.code === 1 ? 'negada' : x && x.code === 2 ? 'desligada' : 'tempo'; return vProjeto(); }
    } else {
      if (!String(L.local || '').trim()){ L.erro = 'Escreva uma localidade ou código postal.'; return vProjeto(); }
      pedido.local = L.local; L.aCarregar = true; L.erro = null; L.semGPS = null; vProjeto();
    }
    // procura primeiro a partir do próprio telemóvel (os serviços de mapas recusam muitas vezes os servidores na nuvem); o servidor fica de reserva
    try{ L.dados = await lojasNoAparelho(pedido); }
    catch(x){ console.warn('lojas no aparelho', x); try{ L.dados = await chamar('lojas', pedido); }catch(y){ L.erro = (x && x.utilizador) ? x.message : y.message; L.dados = null; } }
    L.aCarregar = false; vProjeto();
  }

  // pede a posição ao aparelho: primeiro uma posição rápida (rede), se falhar tenta o GPS
  function obterPosicao(){
    return new Promise(function(ok, ko){
      navigator.geolocation.getCurrentPosition(ok, function(e1){
        if (e1 && e1.code === 1) return ko(e1); // autorização recusada: não vale a pena insistir
        navigator.geolocation.getCurrentPosition(ok, ko, {enableHighAccuracy: true, timeout: 20000, maximumAge: 0});
      }, {enableHighAccuracy: false, timeout: 8000, maximumAge: 600000});
    });
  }
  // a app Android (APK) é uma "webview": sem a autorização de localização no próprio APK, o Android nunca a dá à página
  function naAppAndroid(){ return /; wv\)|\bwv\b/.test(navigator.userAgent) || !!(window.androidBridge || window.nativeBridge); }
  function ajudaGPS(tipo){
    var link = 'https://mkonpay.vercel.app/app/#ia-lojas';
    if (naAppAndroid()) return '<div class="iap-alerta">' + ic('mapa') + '<div><b>A localização não está ativa na app instalada</b><p>A app MkonPay instalada no telemóvel ainda não tem autorização de localização do Android, por isso o telemóvel não a entrega à pesquisa. Enquanto isso não for corrigido na app, tem duas opções:</p><ul><li>Abrir esta página no navegador (Chrome), onde o telemóvel pede a localização e a pesquisa usa a sua posição real.</li><li>Escrever a cidade ou o código postal acima e tocar em "Pesquisar localidade".</li></ul><div class="iap-acoes"><a class="iap-bt" href="' + link + '" target="_blank" rel="noopener">' + ic('globo') + 'Abrir no navegador</a></div></div></div>';
    if (tipo === 'negada') return '<div class="iap-alerta">' + ic('mapa') + '<div><b>A localização foi bloqueada para este site</b><p>Para ativar: toque no cadeado (ou no ícone de definições) ao lado do endereço mkonpay.vercel.app → Permissões → Localização → Permitir. Depois toque outra vez em "Usar a minha localização". Também pode escrever a cidade acima.</p></div></div>';
    if (tipo === 'desligada') return '<div class="iap-alerta">' + ic('mapa') + '<div><b>A localização do telemóvel está desligada</b><p>Ligue a Localização nas definições rápidas do telemóvel (deslize do topo do ecrã para baixo) e toque outra vez em "Usar a minha localização".</p></div></div>';
    if (tipo === 'sem') return '<div class="iap-alerta">' + ic('mapa') + '<div><b>Este aparelho não dá a localização ao navegador</b><p>Escreva a cidade ou o código postal acima e toque em "Pesquisar localidade".</p></div></div>';
    return '<div class="iap-alerta">' + ic('mapa') + '<div><b>O telemóvel não respondeu com a localização</b><p>Verifique se a Localização está ligada e tente de novo num sítio com mais sinal, ou escreva a cidade acima.</p></div></div>';
  }

  /* lojas reais do OpenStreetMap, pedidas diretamente pelo aparelho */
  var OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
  var FILTRO_OSM = {todas:'doityourself|hardware|paint|trade|building_materials|supermarket|hypermarket|department_store|variety_store|general|houseware', tintas:'paint|hardware', construcao:'doityourself|trade|building_materials|hardware', ferramentas:'hardware|tool_hire|doityourself|variety_store', supermercados:'supermarket|hypermarket|department_store', bazar:'variety_store|general|houseware', limpeza:'supermarket|hypermarket|variety_store|chemist|houseware|general'};
  var FRASES_NOM = {todas:['hardware store','paint shop','DIY store','building materials','supermarket','variety store'], tintas:['paint shop','hardware store'], construcao:['building materials','DIY store','hardware store'], ferramentas:['hardware store','DIY store','variety store'], supermercados:['supermarket','hypermarket'], bazar:['variety store','houseware store'], limpeza:['supermarket','variety store','chemist']};
  function distKm(a, b, c, d){ var r = Math.PI / 180, x = Math.pow(Math.sin((c - a) * r / 2), 2) + Math.cos(a * r) * Math.cos(c * r) * Math.pow(Math.sin((d - b) * r / 2), 2); return 2 * 6371 * Math.asin(Math.sqrt(x)); }
  async function pedirJSON(url, ms){
    var ct = new AbortController(), t = setTimeout(function(){ ct.abort(); }, ms || 12000);
    try{ var r = await fetch(url, {signal: ct.signal, headers: {Accept: 'application/json'}}); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    finally{ clearTimeout(t); }
  }
  async function lojasNoAparelho(pedido){
    var lat = pedido.lat, lon = pedido.lon, ref = '';
    if (lat == null){
      var g = await pedirJSON('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({q: pedido.local, format: 'json', limit: '1', countrycodes: 'pt,es', 'accept-language': 'pt'}), 10000);
      if (!g || !g[0]) throw Object.assign(new Error('Não encontrei "' + pedido.local + '". Experimente o nome da cidade ou o código postal completo (ex.: 4700-000).'), {utilizador: true});
      lat = Number(g[0].lat); lon = Number(g[0].lon); ref = String(g[0].display_name || pedido.local);
    }
    var raio = Math.max(1, Math.min(30, Number(pedido.raio_km) || 10)), tipo = pedido.tipo || 'todas', lojas = [], fonte = 'OpenStreetMap';
    // 1) Overpass: todas as lojas com a categoria certa dentro do raio
    var q = '[out:json][timeout:20];nwr[shop~"^(' + (FILTRO_OSM[tipo] || FILTRO_OSM.todas) + ')$"](around:' + Math.round(raio * 1000) + ',' + lat + ',' + lon + ');out center tags 80;';
    for (var i = 0; i < OVERPASS.length && !lojas.length; i++){
      try{
        var d = await pedirJSON(OVERPASS[i] + '?data=' + encodeURIComponent(q), 15000);
        lojas = (d.elements || []).map(function(e){ var t = e.tags || {}, la = e.lat != null ? e.lat : (e.center || {}).lat, lo = e.lon != null ? e.lon : (e.center || {}).lon;
          if (!t.name || la == null) return null;
          var rua = t['addr:street'] ? t['addr:street'] + (t['addr:housenumber'] ? ' ' + t['addr:housenumber'] : '') : '';
          return {nome: t.name, tipo: t.shop || '', morada: [rua, t['addr:postcode'], t['addr:city']].filter(Boolean).join(', '), lat: la, lon: lo, distancia_km: Math.round(distKm(lat, lon, la, lo) * 10) / 10, site: t.website || t['contact:website'] || '', telefone: t.phone || t['contact:phone'] || ''}; }).filter(Boolean);
        if (d.elements) break; // respondeu (mesmo que sem lojas): não vale a pena outro servidor
      }catch(x){ console.warn('overpass', OVERPASS[i], x); }
    }
    // 2) Nominatim: pesquisa por categoria dentro da área (se o Overpass não respondeu ou não encontrou)
    if (!lojas.length){
      var dLat = raio / 111, dLon = raio / (111 * Math.max(0.2, Math.cos(lat * Math.PI / 180))), caixa = [lon - dLon, lat + dLat, lon + dLon, lat - dLat].map(function(x){ return x.toFixed(5); }).join(','), vistos = {};
      var frases = FRASES_NOM[tipo] || FRASES_NOM.todas;
      for (var k = 0; k < frases.length; k++){
        if (k) await new Promise(function(ok){ setTimeout(ok, 1100); });
        try{
          var res = await pedirJSON('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({q: frases[k], viewbox: caixa, bounded: '1', format: 'jsonv2', limit: '40', addressdetails: '1', extratags: '1', 'accept-language': 'pt'}), 10000);
          (res || []).forEach(function(p){ if (p.category !== 'shop' || !p.name || vistos[p.osm_type + p.osm_id]) return; vistos[p.osm_type + p.osm_id] = 1;
            var a = p.address || {}, x = p.extratags || {}, la = Number(p.lat), lo = Number(p.lon), rua = a.road ? a.road + (a.house_number ? ' ' + a.house_number : '') : '';
            lojas.push({nome: p.name, tipo: p.type || '', morada: [rua, a.postcode, a.city || a.town || a.village].filter(Boolean).join(', '), lat: la, lon: lo, distancia_km: Math.round(distKm(lat, lon, la, lo) * 10) / 10, site: x.website || x['contact:website'] || '', telefone: x.phone || x['contact:phone'] || ''}); });
        }catch(x){ console.warn('nominatim', x); }
      }
    }
    lojas = lojas.filter(function(l){ return l.distancia_km <= raio; }).sort(function(a, b){ return a.distancia_km - b.distancia_km; }).slice(0, 40);
    return {origem: {lat: lat, lon: lon, nome: ref}, fonte: fonte, lojas: lojas};
  }

  /* ---------------- relatório ---------------- */
  function eVideo(c){ return /\.(mp4|webm)$/i.test(c || ''); }
  function podeGravar(){ var c = document.createElement('canvas'); return !!(c.captureStream && window.MediaRecorder && (window.AudioContext || window.webkitAudioContext)); }
  function sRel(P){
    var cat = M.cat.relat || 'video';
    var vids = P.rels.filter(function(r){ return eVideo(r.storage_path); }), pdfs = P.rels.filter(function(r){ return !eVideo(r.storage_path); });
    var sel = seletor('relat', [['video', 'Vídeo tutorial', vids.length], ['pdf', 'Relatório PDF', pdfs.length]], cat);
    if (cat === 'pdf') return sel + '<section class="iap-card"><h4>Relatório completo (PDF)</h4><p class="iap-mut">Inclui as fotografias, o trabalho descrito e a análise da IA, os problemas visíveis, as causas possíveis, o plano de execução, os materiais e as limitações.</p>' +
      (P.diags[0] ? '<div class="iap-acoes"><button type="button" class="iap-bt" data-iap="pdf">' + ic('doc') + 'Gerar relatório PDF</button></div>' : semDiag(P)) + '</section>' +
      '<section class="iap-card"><h4>Relatórios guardados</h4>' + (pdfs.length ? '<ul class="iap-rels">' + pdfs.map(function(r){ return '<li><span>' + ic('doc') + 'Relatório de ' + horaPt(r.created_at) + '</span><span class="iap-lj-a"><button type="button" class="iap-bt iap-sec iap-mini" data-iap="pdf-abrir" data-p="' + e(r.storage_path) + '">' + ic('baixar') + 'Abrir</button><button type="button" class="iap-bt iap-sec iap-mini" data-iap="pdf-partilhar" data-p="' + e(r.storage_path) + '">' + ic('partilhar') + 'Partilhar</button></span></li>'; }).join('') + '</ul>' : '<p class="iap-mut">Ainda sem relatórios.</p>') + '</section>';
    var V = M.vid && M.vid.pid === P.p.id ? M.vid : null, corpo;
    if (!P.diags[0]) corpo = semDiag(P);
    else if (!podeGravar()) corpo = '<p class="iap-mut">Este navegador não consegue gravar vídeo. Abra o MkonPay no Google Chrome para criar o tutorial.</p>';
    else if (V && V.url) corpo = '<video class="iap-video" controls playsinline preload="metadata" src="' + V.url + '#t=1.5"></video>' +
      '<p class="iap-mut">' + (V.guardado ? 'Guardado nesta análise.' : 'Este vídeo ainda não ficou guardado na app' + (V.erroG ? ' (' + e(V.erroG) + ')' : '') + ': descarregue-o para não o perder.') + (V.semVoz ? ' ' + V.semVoz + ' cena(s) ficaram só com legendas porque a voz não respondeu.' : '') + '</p>' +
      '<div class="iap-acoes"><button type="button" class="iap-bt" data-iap="video-baixar">' + ic('baixar') + 'Descarregar</button><button type="button" class="iap-bt iap-sec" data-iap="video">' + ic('ia') + 'Criar de novo</button></div>';
    else corpo = '<ul class="iap-vid-lista"><li>' + ic('camara') + 'As suas fotografias reais</li><li>' + ic('aviso') + 'Os problemas que a IA encontrou</li><li>' + ic('plano') + 'O plano de execução, fase a fase</li><li>' + ic('balde') + 'Materiais e ferramentas com quantidades</li></ul>' +
      '<p class="iap-mut">A IA escreve o guião a partir desta análise e explica tudo em voz alta. O vídeo é montado aqui no aparelho e demora o mesmo tempo que dura (1 a 2 minutos): mantenha este ecrã aberto.' + (M.cfg && M.cfg.videos_dia != null ? ' Hoje: ' + (M.cfg.videos_hoje || 0) + ' de ' + M.cfg.videos_dia + ' vídeos.' : '') + '</p>' +
      (V && V.erro ? erroBox(V.erro) : '') + '<div class="iap-acoes"><button type="button" class="iap-bt iap-grande" data-iap="video">' + ic('ia') + 'Criar vídeo tutorial com IA</button></div>';
    return sel + '<section class="iap-card iap-vid" id="iap-vid"><h4>' + ic('ia') + ' Vídeo tutorial da IA</h4>' + corpo + '</section>' +
      '<section class="iap-card"><h4>Vídeos guardados</h4>' + (vids.length ? '<ul class="iap-rels">' + vids.map(function(r){ return '<li><span>' + ic('camara') + 'Tutorial de ' + horaPt(r.created_at) + '</span><span class="iap-lj-a"><button type="button" class="iap-bt iap-sec iap-mini" data-iap="video-ver" data-p="' + e(r.storage_path) + '">' + ic('seta') + 'Ver</button><button type="button" class="iap-bt iap-sec iap-mini" data-iap="video-partilhar" data-p="' + e(r.storage_path) + '">' + ic('partilhar') + 'Partilhar</button></span></li>'; }).join('') + '</ul><div id="iap-vid-ver"></div>' : '<p class="iap-mut">Ainda sem vídeos guardados.</p>') + '</section>';
  }
  function carregarJS(src){ return new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function(){ ko(new Error('Não foi possível carregar o criador de vídeo. Verifique a ligação.')); }; document.head.appendChild(s); }); }
  async function gerarVideo(P){
    if (M.aGravar) return;
    // o som tem de nascer do toque do utilizador
    try{ M.actx = M.actx || new (window.AudioContext || window.webkitAudioContext)(); M.actx.resume(); }catch(x){}
    var caixa = document.getElementById('iap-vid'); if (!caixa) return;
    M.aGravar = true; M.vid = {pid: P.p.id};
    var passos = [['guiao', 'A IA escreve o guião a partir da análise'], ['fotos', 'Fotografias reais'], ['voz', 'Voz de cada cena'], ['gravar', 'Montagem do vídeo'], ['guardar', 'Guardar na análise']];
    caixa.innerHTML = '<h4>' + ic('ia') + ' A criar o vídeo tutorial…</h4><div class="iap-vid-palco"><canvas id="iap-vcanvas" width="720" height="1280"></canvas></div>' +
      '<ol class="iap-etapas iap-vid-passos">' + passos.map(function(x){ return '<li data-vp="' + x[0] + '"><span class="iap-bola"></span><span>' + x[1] + '<small></small></span></li>'; }).join('') + '</ol><p class="iap-mut">Mantenha este ecrã aberto até terminar.</p>';
    var marca = function(k, est, t){ var li = caixa.querySelector('[data-vp="' + k + '"]'); if (!li) return; if (li.className !== est){ li.className = est; li.querySelector('.iap-bola').innerHTML = est === 'ok' ? ic('certo') : est === 'vai' ? '<span class="iap-roda p"></span>' : ''; } if (t != null) li.querySelector('small').textContent = t; };
    try{
      marca('guiao', 'vai', '');
      var r = await Promise.all([chamar('roteiro', {projeto_id: P.p.id}), window.IAPVideo ? null : carregarJS('/assets/ia-video.js?v=2')]);
      var d = r[0], rot = d.video.roteiro;
      P.p.dados = Object.assign({}, P.p.dados || {}, {video: d.video});
      if (M.cfg) M.cfg.videos_hoje = (M.cfg.videos_hoje || 0) + 1;
      marca('guiao', 'ok', rot.cenas.length + ' cenas' + (d.video.origem === 'ia' ? '' : ' (a partir da análise: a IA não respondeu)'));
      var fotos = [];
      for (var i = 0; i < d.video.imagens.length; i++){
        var cam = d.video.imagens[i], u = P.urls[cam];
        if (!u){ var su = await cliente().storage.from(BUCKET).createSignedUrl(cam, 3600); u = su.data && su.data.signedUrl; }
        if (u) fotos.push(u);
      }
      var mats = matsAtuais(P).map(function(m){ var sg = sugestaoIA(P, m), q0 = m.quantidade != null ? m.quantidade : sg.quantidade_sugerida; return {nome: m.nome, etapa: m.etapa, qtd: q0 ? String(q0).replace('.', ',') + ' ' + (m.unidade || '') : '', embal: sg.embalagem_sugerida || ''}; });
      var loc = (P.p.dados || {}).local;
      var res = await window.IAPVideo.criar({
        canvas: document.getElementById('iap-vcanvas'), audio: M.actx,
        titulo: P.p.nome, local: loc && loc.nome ? String(loc.nome).split(',').slice(0, 2).join(',') : '', data: dataPt(P.p.created_at),
        cenas: rot.cenas, fotos: fotos, materiais: mats,
        voz: function(k){ return chamar('narrar', {projeto_id: P.p.id, cena: k}).catch(function(){ return null; }); },
        progresso: function(f, a, n){
          if (f === 'fotos'){ marca('fotos', a >= n ? 'ok' : 'vai', a + ' de ' + n); }
          if (f === 'voz'){ marca('voz', a >= n ? 'ok' : 'vai', a >= n ? n + ' cenas' : 'cena ' + (a + 1) + ' de ' + n); }
          if (f === 'gravar'){ marca('gravar', 'vai', Math.round(a) + ' s de ' + Math.round(n) + ' s'); }
        }
      });
      marca('gravar', 'ok', Math.round(res.duracao) + ' s'); marca('guardar', 'vai', '');
      M.vid = {pid: P.p.id, url: URL.createObjectURL(res.blob), blob: res.blob, ext: res.ext, semVoz: res.semVoz, guardado: false};
      try{
        var s = await sessao(), caminho = s.user.id + '/' + P.p.id + '/videos/tutorial-' + Date.now() + '.' + res.ext;
        var up = await cliente().storage.from(BUCKET).upload(caminho, res.blob, {contentType: res.mime}); if (up.error) throw up.error;
        await q(cliente().from('ia_relatorios').insert({projeto_id: P.p.id, storage_path: caminho}));
        M.vid.guardado = true;
      }catch(x){ console.warn('vídeo não guardado', x); M.vid.erroG = /mime|type|size|large/i.test(String(x.message || x)) ? 'o armazenamento ainda não aceita vídeos' : String(x.message || x).slice(0, 80); }
      avisar(M.vid.guardado ? 'Vídeo tutorial criado e guardado.' : 'Vídeo tutorial criado.');
    }catch(x){ console.error(x); M.vid = {pid: P.p.id, erro: x.message || 'Não foi possível criar o vídeo.'}; }
    M.aGravar = false;
    var url = M.vid.url; delete M.cache[P.p.id]; M.vista = 'relat'; M.cat.relat = 'video'; await vProjeto();
    if (url){ var vEl = document.querySelector('#iap .iap-video'); if (vEl) vEl.scrollIntoView({block: 'center'}); }
  }
  function nomeVideo(P, ext){ return ('Tutorial ' + (P ? P.p.nome : 'IA Projetos')).replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 60) + '.' + (ext || 'mp4'); }
  function baixarVideo(P){
    var V = M.vid; if (!V || !V.blob) return;
    var a = document.createElement('a'); a.href = V.url; a.download = nomeVideo(P, V.ext); document.body.appendChild(a); a.click(); a.remove();
    if (naAppAndroid() && navigator.share){ var f = new File([V.blob], nomeVideo(P, V.ext), {type: V.blob.type}); if (navigator.canShare && navigator.canShare({files: [f]})) navigator.share({files: [f], title: 'Vídeo tutorial'}).catch(function(){}); }
  }
  async function verVideo(caminho){
    var u = await cliente().storage.from(BUCKET).createSignedUrl(caminho, 3600);
    if (u.error) return avisar('Não foi possível abrir o vídeo.');
    var box = document.getElementById('iap-vid-ver'); if (!box) return window.open(u.data.signedUrl, '_blank', 'noopener');
    box.innerHTML = '<video class="iap-video" controls playsinline autoplay src="' + u.data.signedUrl + '"></video>';
    box.scrollIntoView({block: 'center'});
  }
  async function partilharVideo(caminho){
    var u = await cliente().storage.from(BUCKET).createSignedUrl(caminho, 3600);
    if (u.error) return avisar('Não foi possível abrir o vídeo.');
    if (navigator.share){
      try{ var b = await (await fetch(u.data.signedUrl)).blob(); var f = new File([b], 'Tutorial IA Projetos.' + (/webm/.test(b.type) ? 'webm' : 'mp4'), {type: b.type});
        if (navigator.canShare && navigator.canShare({files: [f]})){ await navigator.share({files: [f], title: 'Vídeo tutorial'}); return; } }catch(x){ if (x && x.name === 'AbortError') return; }
      try{ await navigator.share({title: 'Vídeo tutorial', url: u.data.signedUrl}); return; }catch(x){ return; }
    }
    window.open(u.data.signedUrl, '_blank', 'noopener');
  }

  async function urlParaDataURL(u){ var r = await fetch(u); if (!r.ok) throw new Error('imagem'); var b = await r.blob(); if (!/^image\//.test(b.type)) throw new Error('imagem'); return await new Promise(function(ok){ var fr = new FileReader(); fr.onload = function(){ ok(fr.result); }; fr.readAsDataURL(b); }); }
  async function gerarPDF(P){
    var bt = document.querySelector('[data-iap="pdf"]'); if (bt){ bt.disabled = true; bt.innerHTML = '<span class="iap-roda p"></span>A preparar o PDF…'; }
    try{
      if (!(window.jspdf && window.jspdf.jsPDF)){ if (typeof carregarScript === 'function') await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); }
      var jsPDF = window.jspdf.jsPDF, pdf = new jsPDF({unit:'mm', format:'a4'}), W = 210, H = 297, Mg = 16, y = 0;
      var d = P.diags[0], R = d.resultado || {}, pl = R.plano || {}, NAVY = [20, 33, 61], OURO = [201, 166, 74], CINZA = [96, 104, 120];
      var emp = ''; try{ emp = (typeof EMP === 'function' && EMP().nome) || ''; }catch(x){}
      var cab = function(){ pdf.setFillColor.apply(pdf, NAVY); pdf.rect(0, 0, W, 18, 'F'); pdf.setTextColor(255, 255, 255); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(12); pdf.text('MKON PAY · IA PROJETOS', Mg, 11.5); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); pdf.text(emp || 'Relatório técnico', W - Mg, 11.5, {align:'right'}); pdf.setDrawColor.apply(pdf, OURO); pdf.setLineWidth(0.8); pdf.line(0, 18, W, 18); y = 28; };
      var nova = function(){ pdf.addPage(); cab(); };
      var cabe = function(h){ if (y + h > H - 18) nova(); };
      var tit = function(t){ cabe(14); pdf.setTextColor.apply(pdf, NAVY); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(12.5); pdf.text(t, Mg, y); pdf.setDrawColor.apply(pdf, OURO); pdf.setLineWidth(0.4); pdf.line(Mg, y + 1.6, Mg + 22, y + 1.6); y += 7.5; };
      var par = function(t, o){ o = o || {}; if (!t) return; pdf.setFont('helvetica', o.b ? 'bold' : 'normal'); pdf.setFontSize(o.s || 10); pdf.setTextColor.apply(pdf, o.c || [30, 34, 44]); var ls = pdf.splitTextToSize(String(t), W - 2 * Mg - (o.ind || 0)); ls.forEach(function(l){ cabe(5.2); pdf.text(l, Mg + (o.ind || 0), y); y += (o.s || 10) * 0.45 + 0.6; }); y += o.dep == null ? 1.6 : o.dep; };
      var pto = function(t, o){ if (!t) return; cabe(5.2); pdf.setFillColor.apply(pdf, OURO); pdf.circle(Mg + 1.4, y - 1.2, 0.7, 'F'); par(t, Object.assign({ind: 4.5, dep: 0.6}, o || {})); };
      cab();
      // 1. identificação
      pdf.setTextColor.apply(pdf, NAVY); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(18); pdf.text(pdf.splitTextToSize(P.p.nome, W - 2 * Mg), Mg, y); y += 9;
      var ob = obrasApp().find(function(o){ return o.id === P.p.obra_id; });
      par([P.p.cliente ? 'Cliente: ' + P.p.cliente : '', ob ? 'Obra: ' + ob.nome : '', 'Análise de ' + horaPt(d.created_at), 'Emitido em ' + new Date().toLocaleDateString('pt-PT')].filter(Boolean).join('  ·  '), {c: CINZA, s: 9.5, dep: 4});
      // 2. fotografias analisadas
      var usadas = P.imgs.filter(function(i){ return (d.imagens || []).indexOf(i.id) >= 0; }); if (!usadas.length) usadas = P.imgs;
      if (usadas.length){
        tit('Fotografias analisadas'); var lado = (W - 2 * Mg - 8) / 3, x = Mg;
        for (var i = 0; i < usadas.length; i++){
          var u = P.urls[usadas[i].storage_path]; if (!u) continue;
          try{ var du = await urlParaDataURL(u); var hh = lado * ((usadas[i].altura || 3) / (usadas[i].largura || 4)); hh = Math.min(hh, lado * 1.25); if (x === Mg) cabe(hh + 8); pdf.addImage(du, 'JPEG', x, y, lado, hh); pdf.setFontSize(8); pdf.setTextColor.apply(pdf, CINZA); pdf.text('Fotografia ' + (i + 1), x, y + hh + 4); x += lado + 4; if (x > W - Mg - lado + 1 || i === usadas.length - 1){ y += hh + 13; x = Mg; } }catch(x2){}
        }
      }
      // 3. resumo
      tit('Resumo do diagnóstico'); var su = R.superficie || {};
      par('Superfície: ' + su.tipo + ' · material provável: ' + su.material_provavel + ' · ' + su.interior_exterior + ' · estado aparente: ' + String(su.estado_geral || '').replace('_', ' ') + ' · confiança geral: ' + pct(R.confianca_geral), {c: CINZA, s: 9});
      par(R.resumo);
      // 4. problemas visíveis
      var T = R.analise_trabalho || {}, AD = {adequado:'adequado', adequado_com_condicoes:'adequado com condições', nao_recomendado:'não recomendado assim', sem_descricao:'proposto pela IA'};
      tit('Trabalho a fazer no imóvel');
      if (P.p.descricao) par('Descrito pelo profissional: ' + P.p.descricao, {b: true});
      if (T.entendimento) par('A IA entendeu: ' + T.entendimento);
      par('Avaliação: ' + (AD[T.adequacao] || 'proposto pela IA') + (T.avaliacao ? '. ' + T.avaliacao : ''));
      if ((T.trabalhos_previos || []).length){ par('Fazer antes', {b: true, c: NAVY}); T.trabalhos_previos.forEach(function(x){ pto(x); }); }
      if ((T.pontos_atencao || []).length){ par('Pontos de atenção', {b: true, c: NAVY}); T.pontos_atencao.forEach(function(x){ pto(x); }); }
      if ((T.sugestoes || []).length){ par('Sugestões', {b: true, c: NAVY}); T.sugestoes.forEach(function(x){ pto(x); }); }
      tit('Problemas visíveis'); (R.problemas_visiveis || []).forEach(function(p){ pto(p.problema + ' (gravidade ' + (GRAV[p.gravidade] || p.gravidade).toLowerCase() + '): ' + p.descricao); }); if (!(R.problemas_visiveis || []).length) par('Nenhum problema visível identificado.');
      // 5. hipóteses
      tit('Causas possíveis e grau de confiança'); (R.hipoteses || []).forEach(function(h){ pto(h.hipotese + ' — confiança ' + pct(h.confianca), {b: true}); par(h.fundamento + (h.como_confirmar ? ' Como confirmar: ' + h.como_confirmar : ''), {ind: 4.5, s: 9.5}); });
      // 6. recomendações
      tit('Recomendações técnicas'); var ins = R.inspecao_presencial || {}; if (ins.recomendada) pto('Inspeção presencial recomendada: ' + ins.motivo, {b: true}); (R.avisos_seguranca || []).forEach(function(a){ pto(a); });
      // 7. plano
      tit('Plano de execução');
      var bloco = function(t, a){ if (!a || !a.length) return; par(t, {b: true, c: NAVY}); a.forEach(function(x, k){ pto((k + 1) + '. ' + x.passo + (x.detalhe ? ': ' + x.detalhe : '')); }); y += 1; };
      bloco('Preparação da superfície', pl.preparacao); bloco('Tratamento', pl.tratamento);
      var pr = pl.primario || {}, pi = pl.pintura || {};
      par('Primário', {b: true, c: NAVY}); pto((pr.necessario ? 'Necessário: ' : 'Não indicado como necessário. ') + (pr.tipo || '') + (pr.motivo ? '. ' + pr.motivo : '') + (pr.condicoes ? '. Condições: ' + pr.condicoes : ''));
      par('Pintura', {b: true, c: NAVY}); pto((pi.tipo_tinta || '') + ', acabamento ' + (pi.acabamento || '—') + ', ' + (pi.demaos || '—') + ' demãos estimadas. Secagem: ' + (pi.secagem || '') + (pi.condicoes ? ' Condições: ' + pi.condicoes : '') + ((pi.ferramentas || []).length ? ' Ferramentas: ' + pi.ferramentas.join(', ') + '.' : ''));
      if (pl.resultado_esperado){ par('Resultado esperado', {b: true, c: NAVY}); par(pl.resultado_esperado); }
      // 8–10. materiais, quantidades e custos
      var mats = matsAtuais(P);
      tit('Materiais e produtos');
      var areaR = (R.area_estimada_m2 || {}); if (areaR.valor) par('Área estimada pela IA: ≈ ' + n2(areaR.valor, 1) + ' m² (' + pct(areaR.confianca) + ' de confiança). ' + (areaR.nota || ''), {c: CINZA, s: 9});
      mats.forEach(function(m){ var sg = sugestaoIA(P, m); pto((ETAPA_N[m.etapa] || '') + ': ' + m.nome + (m.quantidade == null ? '' : ' — ' + n2(m.quantidade) + ' ' + (m.unidade || '')) + (sg.embalagem_sugerida ? ' (sugestão: ' + sg.embalagem_sugerida + ')' : '') + (m.finalidade ? '. ' + m.finalidade : '')); });
      // 11. observações e limitações
      tit('Observações e limitações');
      par('Este relatório resulta de uma análise assistida por inteligência artificial a fotografias e não substitui uma inspeção presencial. Uma fotografia não permite identificar com certeza problemas ocultos, a origem de humidades ou infiltrações, nem a natureza estrutural de fissuras. Não pinte sobre humidade, bolor, sais ou infiltrações sem investigar e resolver a causa. Siga as fichas técnicas e de segurança dos fabricantes, use os equipamentos de proteção adequados e não misture produtos químicos de limpeza. As quantidades são estimativas a confirmar no local.', {s: 9, c: CINZA});
      // rodapé com paginação
      var np = pdf.getNumberOfPages();
      for (var k = 1; k <= np; k++){ pdf.setPage(k); pdf.setDrawColor(220, 224, 232); pdf.setLineWidth(0.3); pdf.line(Mg, H - 12, W - Mg, H - 12); pdf.setFontSize(8); pdf.setTextColor.apply(pdf, CINZA); pdf.text('MkonPay · IA Projetos · ' + new Date().toLocaleDateString('pt-PT'), Mg, H - 7); pdf.text('Página ' + k + ' de ' + np, W - Mg, H - 7, {align:'right'}); }
      var blob = pdf.output('blob'), s = await sessao();
      var caminho = s.user.id + '/' + P.p.id + '/relatorios/relatorio-' + Date.now() + '.pdf';
      var up = await cliente().storage.from(BUCKET).upload(caminho, blob, {contentType:'application/pdf'}); if (up.error) throw up.error;
      await q(cliente().from('ia_relatorios').insert({projeto_id: P.p.id, storage_path: caminho}));
      var nomeF = ('Relatorio ' + P.p.nome).replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 60) + '.pdf';
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nomeF; document.body.appendChild(a); a.click(); a.remove();
      avisar('Relatório PDF gerado e guardado no projeto.');
      delete M.cache[P.p.id]; M.vista = 'relat'; M.cat.relat = 'pdf'; await vProjeto();
    }catch(x){ console.error(x); avisar('Não foi possível gerar o PDF: ' + (x.message || x)); if (bt){ bt.disabled = false; bt.innerHTML = ic('doc') + 'Gerar relatório PDF'; } }
  }
  async function abrirPDF(caminho, partilhar){
    var u = await cliente().storage.from(BUCKET).createSignedUrl(caminho, 600);
    if (u.error) return avisar('Não foi possível abrir o relatório.');
    if (partilhar && navigator.share){
      try{ var b = await (await fetch(u.data.signedUrl)).blob(); var f = new File([b], 'Relatorio IA Projetos.pdf', {type:'application/pdf'});
        if (navigator.canShare && navigator.canShare({files:[f]})) { await navigator.share({files:[f], title:'Relatório IA Projetos'}); return; } }catch(x){ if (x && x.name === 'AbortError') return; }
      try{ await navigator.share({title:'Relatório IA Projetos', url: u.data.signedUrl}); return; }catch(x){ return; }
    }
    window.open(u.data.signedUrl, '_blank', 'noopener');
  }


  /* ---------------- ações ---------------- */
  async function acao(b){
    var a = b.dataset.iap, c = cliente();
    if (a === 'ir'){ M.vista = b.dataset.v; return abrir(); }
    if (a === 'recarregar'){ M.cfg = null; return abrir(); }
    if (a === 'foto-x'){ var f = M.novo.fotos.splice(Number(b.dataset.i), 1)[0]; if (f && f.url) URL.revokeObjectURL(f.url); return vNovo(); }
    if (a === 'analisar-novo' || a === 'retry-novo') return analisarNovo();
    if (a === 'comprar'){ M.lojas = Object.assign({raio:10, local:''}, M.lojas || {}, {tipo: b.dataset.t || 'todas', dados: null, erro: null}); M.vista = 'lojas'; return vProjeto(); }
    if (a === 'cat'){ M.cat[b.dataset.k] = b.dataset.c; if (b.dataset.k === 'lojatipo'){ M.lojas = M.lojas || {pid: M.pid, raio: 10, local: ''}; M.lojas.tipo = b.dataset.c; var Pl = M.cache[M.pid], lc = Pl && (Pl.p.dados || {}).local; if (M.lojas.dados || lc){ if (lc && (M.lojas.origemAnalise || !M.lojas.dados)) return procurarComLocal(lc); } } var y0 = window.scrollY; await vProjeto(); var cats = document.querySelector('#iap .iap-cats'); if (cats && y0 > cats.offsetTop) window.scrollTo(0, Math.max(0, cats.getBoundingClientRect().top + window.scrollY - 70)); return; }
    if (a === 'voltar-lista'){ M.pid = null; M.cat = {}; M.vista = 'novo'; await abrir(); var gl = document.querySelector('#iap .iap-guardadas'); if (gl) gl.scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
    if (a === 'concluir'){ avisar(b.dataset.v === 'lojas' ? 'Lista de materiais concluída. Veja onde comprar perto da obra.' : 'Plano concluído. Confirme agora os materiais.'); M.vista = b.dataset.v; window.scrollTo(0, 0); return vProjeto(); }
    if (a === 'video-ir'){ M.vista = 'relat'; M.cat.relat = 'video'; window.scrollTo(0, 0); return vProjeto(); }
    if (a === 'abrir-p'){ M.pid = b.dataset.id; M.cat = {}; M.vista = 'analise'; window.scrollTo(0, 0); return vProjeto(); }
    if (a === 'quadro'){ var Pq = M.cache[M.pid]; if (!Pq) return; return abrirQuadro(TITULO_Q[b.dataset.c] || 'Análise', corpoDiag(Pq, b.dataset.c)); }
    if (a === 'q-fechar') return fecharQuadro();
    if (a === 'setor'){ M.novo.setor = b.dataset.s; M.novo.setorAberto = false; return vNovo(); }
    if (a === 'setor-mudar'){ M.novo.passo = 1; M.novo.setorAberto = true; return vNovo(); }
    if (a === 'setor-tog'){ var si0 = !!M.novo.setor; M.novo.setorAberto = !(M.novo.setorAberto != null ? M.novo.setorAberto : !si0); return vNovo(); }
    if (a === 'passo-n'){ if (Number(b.dataset.p) > 1 && !M.novo.setor) return avisar('Escolha primeiro o setor do trabalho.'); M.novo.passo = Number(b.dataset.p); return vNovo(); }
    if (a === 'loc-gps') return locGps();
    if (a === 'loc-cidade') return locCidade();
    if (a === 'lojas-obra'){ var Po = M.cache[M.pid]; if (Po && (Po.p.dados || {}).local) return procurarComLocal(Po.p.dados.local); return; }
    if (a === 'qtd'){ var Pq = M.cache[M.pid]; if (!Pq) return; var mq = Pq.mats.find(function(x){ return x.id === b.dataset.id; }); if (!mq) return; var nv = Math.max(0, Math.round(((Number(mq.quantidade) || 0) + Number(b.dataset.d)) * 100) / 100); mq.quantidade = nv; var inp = document.querySelector('#iap input[data-iap-mq="' + mq.id + '"]'); if (inp) inp.value = nv; try{ await q(cliente().from('ia_materiais').update({quantidade: nv}).eq('id', mq.id)); }catch(x){ avisar(x.message); } return; }
    if (a === 'reanalisar-pid'){ M.vista = 'analise'; return vProjeto(); }
    if (a === 'lojas-gps') return procurarLojas(true);
    if (a === 'lojas-local') return procurarLojas(false);
    if (a === 'pdf-abrir') return abrirPDF(b.dataset.p, false);
    if (a === 'pdf-partilhar') return abrirPDF(b.dataset.p, true);
    if (a === 'video-ver') return verVideo(b.dataset.p);
    if (a === 'video-partilhar') return partilharVideo(b.dataset.p);
    if (a === 'g-editar' || a === 'g-eliminar'){ var Pg = await carregarProjeto(b.dataset.id); if (!Pg) return; return a === 'g-editar' ? editarProjeto(Pg) : eliminar(Pg); }
    var P = M.pid ? M.cache[M.pid] : null; if (!P) return;
    if (a === 'reanalisar'){
      var extra = (document.querySelector('[data-iap-n="reobs"]') || {}).value || '';
      var st = {fotos:'ok', fotos_t: P.imgs.length + ' fotografia(s) da análise', ia:'vai'};
      try{ await correrAnalise(P.p.id, P.imgs.slice(-((M.cfg && M.cfg.max_imagens) || 6)).map(function(i){ return i.id; }), [P.p.descricao, extra].filter(Boolean).join('\n'), st); }
      catch(x){ st.ia = 'erro'; pintaAnalise(st, erroBox(x.message + ' As fotografias e a descrição continuam guardadas.', 'reanalisar')); }
      return;
    }
    if (a === 'editar') return editarProjeto(P);
    if (a === 'eliminar') return eliminar(P);
    if (a === 'pdf') return gerarPDF(P);
    if (a === 'video') return gerarVideo(P);
    if (a === 'video-baixar') return baixarVideo(P);
    if (a === 'mat-x'){ if (!confirm('Retirar este produto da lista?')) return; await q(c.from('ia_materiais').delete().eq('id', b.dataset.id)); P.mats = P.mats.filter(function(m){ return m.id !== b.dataset.id; }); return vProjeto(); }
    if (a === 'mat-novo'){
      var g = function(k){ return (document.querySelector('[data-iap-nm="' + k + '"]') || {}).value || ''; };
      if (!g('nome').trim()) return avisar('Escreva o nome do produto.');
      var nm = await q(c.from('ia_materiais').insert({projeto_id: P.p.id, diagnostico_id: P.diags[0] ? P.diags[0].id : null, nome: g('nome').trim().slice(0, 200), etapa: g('etapa'), unidade: g('unidade') || 'un', categoria: 'Acrescentado', origem_preco: 'indisponivel', ordem: 999}).select().single());
      P.mats.push(nm); return vProjeto();
    }
  }

  async function editarProjeto(P){
    var p = P.p;
    var box = document.createElement('div'); box.className = 'iap-modal';
    box.innerHTML = '<div class="iap-modal-c" role="dialog" aria-modal="true" aria-label="Editar análise"><h4>Editar análise</h4><div class="iap-campos"><label>Nome<input data-ed="nome" value="' + e(p.nome) + '" maxlength="120"></label>' +
      '<label>Setor<select data-ed="tipo"><option value="">Sem setor</option>' + SETORES.map(function(x){ return '<option value="' + x[0] + '"' + (p.tipo === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<label>Obra<select data-ed="obra_id"><option value="">Sem obra</option>' + obrasApp().map(function(o){ return '<option value="' + e(o.id) + '"' + (p.obra_id === o.id ? ' selected' : '') + '>' + e(o.nome) + '</option>'; }).join('') + '</select></label><label>O que vai ser feito no imóvel<textarea data-ed="descricao" rows="4" maxlength="1500">' + e(p.descricao || '') + '</textarea></label></div>' +
      '<p class="iap-mut s">Se mudar a descrição, toque depois em "Analisar de novo" para a IA a ter em conta.</p>' +
      '<div class="iap-acoes"><button type="button" class="iap-bt iap-sec" data-ed-x>Cancelar</button><button type="button" class="iap-bt" data-ed-ok>Guardar</button></div></div>';
    document.body.appendChild(box);
    box.addEventListener('click', async function(ev){
      if (ev.target === box || ev.target.closest('[data-ed-x]')) return box.remove();
      if (ev.target.closest('[data-ed-ok]')){
        var v = {}; box.querySelectorAll('[data-ed]').forEach(function(i){ v[i.dataset.ed] = i.value.trim() || null; });
        if (!v.nome) return avisar('A análise precisa de um nome.');
        try{ P.p = await q(cliente().from('ia_projetos').update(v).eq('id', p.id).select().single()); box.remove(); await carregarProjetos(); if (M.vista === 'novo' || !M.pid) abrir(); else vProjeto(); }catch(x){ avisar('Não foi possível guardar: ' + x.message); }
      }
    });
  }

  async function eliminar(P){
    if (!confirm('Eliminar a análise "' + P.p.nome + '" com as fotografias e os relatórios? Esta ação não pode ser desfeita.')) return;
    var c = cliente();
    try{
      var caminhos = P.imgs.map(function(i){ return i.storage_path; }).concat(P.rels.map(function(r){ return r.storage_path; }));
      if (caminhos.length) await c.storage.from(BUCKET).remove(caminhos);
      await q(c.from('ia_projetos').delete().eq('id', P.p.id));
      delete M.cache[P.p.id]; M.pid = null; avisar('Análise eliminada.'); await carregarProjetos(); M.vista = 'novo'; abrir();
    }catch(x){ avisar('Não foi possível eliminar: ' + x.message); }
  }

  /* ---------------- eventos (delegação) ---------------- */
  document.addEventListener('click', function(ev){
    var b = ev.target.closest('[data-iap]'); if (!b || !b.closest('#iap')) return;
    ev.preventDefault(); if (b.disabled) return;
    acao(b).catch(function(x){ console.error(x); avisar(x.message || 'Erro'); });
  });
  document.addEventListener('change', async function(ev){
    var t = ev.target; if (!t.closest || !t.closest('#iap')) return;
    if (t.matches('[data-iap-foto]')){
      var max = (M.cfg && M.cfg.max_imagens) || 6, fs = Array.from(t.files || []);
      for (var f of fs){ if (M.novo.fotos.length >= max){ avisar('Máximo de ' + max + ' fotografias por análise.'); break; } if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic)$/i.test(f.name)) continue; try{ var c = await comprimir(f); M.novo.fotos.push(Object.assign(c, {tipo: 'parede'})); }catch(x){ avisar('Não foi possível ler a fotografia ' + f.name + '.'); } }
      t.value = ''; return vNovo();
    }
    if (t.matches('[data-iap-mais]')){
      var P = M.cache[M.pid], s = await sessao(); if (!P || !s) return;
      var cc = cliente();
      for (var f2 of Array.from(t.files || []).slice(0, 6)){ try{ var c2 = await comprimir(f2); var cam = s.user.id + '/' + P.p.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg'; var up = await cc.storage.from(BUCKET).upload(cam, c2.blob, {contentType:'image/jpeg'}); if (up.error) throw up.error; await q(cc.from('ia_imagens').insert({projeto_id: P.p.id, storage_path: cam, tipo: 'pormenor', largura: c2.w, altura: c2.h, tamanho: c2.blob.size})); }catch(x){ avisar('Não foi possível enviar ' + f2.name + ': ' + x.message); } }
      delete M.cache[P.p.id]; return vProjeto();
    }
    if (t.matches('[data-iap-ft]')){ M.novo.fotos[Number(t.dataset.iapFt)].tipo = t.value; return; }
    if (t.matches('[data-iap-n]') && M.novo && t.dataset.iapN !== 'reobs'){ M.novo[t.dataset.iapN] = t.value; return; }
    if (t.matches('[data-iap-sel]')){ M.pid = t.value; M.cat = {}; return vProjeto(); }
    if (t.matches('[data-iap-l]')){ M.lojas = M.lojas || {tipo:'todas', raio:10, local:''}; M.lojas[t.dataset.iapL] = t.value; return; }
    var Pc = M.pid ? M.cache[M.pid] : null; if (!Pc) return;
    if (t.matches('[data-iap-mq]')){ var m = Pc.mats.find(function(x){ return x.id === t.dataset.iapMq; }); var v = t.value === '' ? null : Math.max(0, num(t.value)); try{ await q(cliente().from('ia_materiais').update({quantidade: v}).eq('id', m.id)); m.quantidade = v; }catch(x){ avisar(x.message); } return; }
  });
  document.addEventListener('input', function(ev){
    var t = ev.target; if (!t.closest || !t.closest('#iap')) return;
    if (t.matches('[data-iap-loc]') && M.novo){ M.novo.locTxt = t.value; return; }
    if (t.matches('[data-iap-l="local"]')){ M.lojas = M.lojas || {tipo:'todas', raio:10, local:''}; M.lojas.local = t.value; return; }
    if (!M.novo) return;
    if (t.matches('[data-iap-n]') && t.dataset.iapN !== 'reobs') M.novo[t.dataset.iapN] = t.value;
  });

  window.IAP = {abrir: abrir, _estado: M};
})();
