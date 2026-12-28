/* =====================================================================================================
   MKON PAY · IA PROJETOS
   Fotografias de superfícies → diagnóstico técnico (IA visual no servidor) → plano de execução, materiais,
   quantidades, orçamento, lojas próximas e relatório PDF. Integrado na app: usa a mesma sessão (Supabase Auth),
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
  var EST = {novo:'Novo', em_analise:'Em análise', aguardando:'Aguardando confirmação', em_preparacao:'Em preparação', em_execucao:'Em execução', concluido:'Concluído', arquivado:'Arquivado'};
  var TIPOS = ['Pintura interior','Pintura exterior','Remodelação','Preparação de paredes','Restauro','Reparação de superfícies','Manutenção'];
  var FOTO_T = [['parede','Parede'],['teto','Teto'],['divisao','Divisão'],['fachada','Fachada'],['casa','Casa inteira'],['pormenor','Pormenor']];
  var ETAPA_N = {protecao:'Proteção', limpeza:'Limpeza e preparação', reparacao:'Reparação', tratamento:'Tratamento', primario:'Primário', pintura:'Pintura', ferramentas:'Ferramentas e acessórios'};
  var ORIGEM = {confirmado:'Preço confirmado', utilizador:'Introduzido por si', estimativa:'Estimativa', indisponivel:'Preço não disponível'};
  var GRAV = {baixa:'Baixa', media:'Média', alta:'Alta'};

  // estado do módulo (memória da página)
  var M = {vista:'visao', pid:null, sub:'diag', cfg:null, proj:[], cache:{}, novo:null, lojas:null, filtro:{q:'', est:'ativos'}};

  /* ---------------- utilitários ---------------- */
  var e = function(s){ return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var moeda = function(v){ return (Number(v) || 0).toLocaleString('pt-PT', {style:'currency', currency:'EUR'}); };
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
    certo:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', seta:'<path d="M9 6l6 6-6 6"/>', lixo:'<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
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
  // só os materiais do diagnóstico mais recente (os anteriores ficam no histórico)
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

  /* ---------------- moldura do módulo ---------------- */
  var NAV = [
    ['visao','Visão geral','painel'], ['novo','Novo diagnóstico','camara'], ['projetos','Meus projetos','pasta'],
    ['analise','Análise de superfícies','lupa'], ['plano','Plano de execução','plano'], ['materiais','Materiais e produtos','balde'],
    ['lojas','Lojas próximas','mapa'], ['calc','Calculadora de materiais','calc'], ['relat','Relatórios','doc'],
    ['hist','Histórico','relogio'], ['cfg','Configurações','defin']
  ];
  function moldura(corpo){
    var nav = NAV.map(function(n){ return '<button type="button" class="iap-nv' + (M.vista === n[0] ? ' on' : '') + '" data-iap="ir" data-v="' + n[0] + '">' + ic(n[2]) + '<span>' + n[1] + '</span></button>'; }).join('');
    return '<div class="iap"><div class="iap-cab"><div class="iap-tit">' + ic('ia', 'grande') + '<div><h2>IA Projetos</h2><p>Diagnóstico técnico por fotografia, plano de execução e materiais</p></div></div>' +
      (M.cfg && M.cfg.limite_dia != null ? '<span class="iap-quota" title="Análises por dia no seu plano">' + M.cfg.usados_hoje + ' / ' + M.cfg.limite_dia + ' análises hoje</span>' : '') +
      '</div><nav class="iap-nav" aria-label="IA Projetos">' + nav + '</nav><div class="iap-corpo">' + corpo + '</div></div>';
  }
  // redesenha o módulo; tira primeiro o foco de um campo (o "blur" dispararia outro "change" a meio da troca)
  var aPintar = false;
  function pinta(corpo){ var r = el(); if (!r || aPintar) return; aPintar = true;
    try{ var f = document.activeElement; if (f && r.contains(f) && f.blur) f.blur(); r.innerHTML = moldura(corpo); } finally { aPintar = false; } }
  function aCarregar(t){ pinta('<div class="iap-vazio"><span class="iap-roda"></span><p>' + e(t || 'A carregar…') + '</p></div>'); }
  function erroBox(t, retry){ return '<div class="iap-erro">' + ic('aviso') + '<div><b>' + e(t) + '</b>' + (retry ? '<button type="button" class="iap-bt iap-sec" data-iap="' + retry + '">Tentar de novo</button>' : '') + '</div></div>'; }

  async function abrir(vista){
    if (vista) M.vista = vista;
    if (!el()) return;
    if (!cliente()){ pinta(erroBox('A IA Projetos precisa da sua conta na nuvem MkonPay. Entre com o seu utilizador e senha.')); return; }
    var s = await sessao();
    if (!s){ pinta(erroBox('Entre na sua conta MkonPay (na nuvem) para usar a IA Projetos: as fotografias e os projetos ficam guardados de forma privada na sua conta.')); return; }
    if (!M.cfg){ try{ M.cfg = await chamar('estado'); }catch(x){ M.cfg = {erro: x.message}; } }
    try{
      if (M.vista === 'visao') return await vVisao();
      if (M.vista === 'novo') return vNovo();
      if (M.vista === 'projetos') return await vProjetos();
      if (M.vista === 'analise' || M.vista === 'plano' || M.vista === 'materiais'){ return await vProjetoAtual(M.vista === 'analise' ? 'diag' : M.vista === 'plano' ? 'plano' : 'mat'); }
      if (M.vista === 'proj') return await vProjeto();
      if (M.vista === 'lojas') return vLojas();
      if (M.vista === 'calc') return await vProjetoAtual('calc');
      if (M.vista === 'relat') return await vRelatorios();
      if (M.vista === 'hist') return await vHistorico();
      if (M.vista === 'cfg') return await vConfig();
    }catch(x){ console.error('IA Projetos', x); pinta(erroBox('Não foi possível carregar: ' + (x.message || x), 'recarregar')); }
  }

  /* ---------------- 1. Visão geral ---------------- */
  async function vVisao(){
    aCarregar();
    var c = cliente();
    var r = await Promise.all([carregarProjetos(), q(c.from('ia_diagnosticos').select('id,projeto_id,created_at,confianca,fornecedor').order('created_at', {ascending:false}).limit(200)), q(c.from('ia_materiais').select('id', {count:'exact', head:false}).limit(1)), q(c.from('ia_relatorios').select('id,projeto_id,created_at').order('created_at', {ascending:false}).limit(10))]);
    var projs = r[0], diags = r[1] || [], rels = r[3] || [];
    var nMat = 0; try{ var cm = await c.from('ia_materiais').select('id', {count:'exact', head:true}); nMat = cm.count || 0; }catch(x){}
    var andamento = projs.filter(function(p){ return ['em_analise','aguardando','em_preparacao','em_execucao'].indexOf(p.estado) >= 0; }).length;
    var analisados = new Set(diags.map(function(d){ return d.projeto_id; })).size;
    var nome = function(pid){ var p = projs.find(function(x){ return x.id === pid; }); return p ? p.nome : 'Projeto'; };
    var ativ = diags.slice(0, 6).map(function(d){ return {t: d.created_at, h: 'Diagnóstico · ' + e(nome(d.projeto_id)) + ' <small>(' + pct(d.confianca) + ' de confiança)</small>', pid: d.projeto_id}; })
      .concat(rels.slice(0, 4).map(function(x){ return {t: x.created_at, h: 'Relatório PDF · ' + e(nome(x.projeto_id)), pid: x.projeto_id}; }))
      .sort(function(a, b){ return a.t < b.t ? 1 : -1; }).slice(0, 8);
    var kpi = function(v, l){ return '<div class="iap-kpi"><b>' + v + '</b><span>' + l + '</span></div>'; };
    pinta(
      '<section class="iap-hero"><div><h3>Transforme fotografias em projetos de intervenção</h3><p>Fotografe uma parede, divisão ou imóvel. A IA analisa as condições visíveis, identifica possíveis problemas e prepara um plano técnico de intervenção, com materiais, quantidades estimadas e recomendações de execução.</p>' +
      '<div class="iap-acoes"><button type="button" class="iap-bt" data-iap="ir" data-v="novo">' + ic('camara') + 'Novo diagnóstico</button><button type="button" class="iap-bt iap-sec" data-iap="ir" data-v="projetos">' + ic('pasta') + 'Abrir meus projetos</button></div></div></section>' +
      avisoCfg() +
      '<div class="iap-kpis">' + kpi(analisados, 'Projetos analisados') + kpi(diags.length, 'Diagnósticos realizados') + kpi(andamento, 'Projetos em andamento') + kpi(nMat, 'Materiais recomendados') + '</div>' +
      '<div class="iap-2col"><section class="iap-card"><h4>Últimos projetos</h4>' + (projs.length ? projs.slice(0, 5).map(linhaProjeto).join('') : '<p class="iap-mut">Ainda não tem projetos. Comece por um novo diagnóstico.</p>') + '</section>' +
      '<section class="iap-card"><h4>Atividade recente</h4>' + (ativ.length ? '<ul class="iap-ativ">' + ativ.map(function(a){ return '<li><button type="button" data-iap="abrir" data-id="' + a.pid + '"><span>' + a.h + '</span><small>' + horaPt(a.t) + '</small></button></li>'; }).join('') + '</ul>' : '<p class="iap-mut">Sem atividade ainda.</p>') + '</section></div>'
    );
  }
  function avisoCfg(){
    var c = M.cfg || {};
    if (c.erro) return erroBox('O serviço da IA Projetos não respondeu: ' + c.erro + '. Pode consultar os projetos; as análises novas ficam disponíveis quando o serviço voltar.');
    if (c.ativo === false && !c.dono) return erroBox('A IA Projetos está desativada pelo administrador.');
    if (c.fornecedores && !c.fornecedores.length) return erroBox('Nenhum fornecedor de IA está configurado no servidor (falta a chave). As análises ficam indisponíveis até o administrador a configurar.');
    return '';
  }
  function linhaProjeto(p){
    return '<button type="button" class="iap-lin" data-iap="abrir" data-id="' + p.id + '"><span class="iap-lin-t"><b>' + e(p.nome) + '</b><small>' + e(p.tipo || 'Sem tipo') + (p.cliente ? ' · ' + e(p.cliente) : '') + ' · ' + dataPt(p.updated_at) + '</small></span><span class="iap-est est-' + p.estado + '">' + (EST[p.estado] || p.estado) + '</span>' + ic('seta') + '</button>';
  }

  /* ---------------- 2. Novo diagnóstico (assistente em 3 passos) ---------------- */
  function obrasApp(){ try{ return (S.obras || []).map(function(o){ return {id: o.id, nome: o.nome || 'Obra', cliente: o.cliente || '', estado: o.estado}; }); }catch(x){ return []; } }
  function vNovo(){
    if (!M.novo) M.novo = {passo:1, fotos:[], tipo:'', resp:{}, obs:'', nome:'', obra:'', cliente:''};
    var N = M.novo, max = (M.cfg && M.cfg.max_imagens) || 6;
    var passos = ['Fotografias','Tipo de projeto','Informações'].map(function(t, i){ return '<li class="' + (N.passo === i + 1 ? 'on' : N.passo > i + 1 ? 'ok' : '') + '"><span>' + (N.passo > i + 1 ? ic('certo') : i + 1) + '</span>' + t + '</li>'; }).join('');
    var corpo = '';
    if (N.passo === 1){
      corpo = '<p class="iap-mut">Tire ou escolha até ' + max + ' fotografias do mesmo projeto: uma parede, um teto, uma divisão, uma fachada ou a casa inteira. Fotografias com boa luz e de frente ajudam a análise.</p>' +
        '<div class="iap-acoes"><label class="iap-bt">' + ic('camara') + 'Tirar fotografia<input type="file" accept="image/*" capture="environment" data-iap-foto hidden></label>' +
        '<label class="iap-bt iap-sec">' + ic('galeria') + 'Escolher da galeria<input type="file" accept="image/*" multiple data-iap-foto hidden></label></div>' +
        '<div class="iap-fotos">' + N.fotos.map(function(f, i){ return '<figure class="iap-foto"><img src="' + f.url + '" alt="Fotografia ' + (i + 1) + '"><button type="button" class="iap-x" data-iap="foto-x" data-i="' + i + '" aria-label="Retirar fotografia">' + ic('fechar') + '</button>' +
          '<select data-iap-ft="' + i + '" aria-label="O que mostra">' + FOTO_T.map(function(t){ return '<option value="' + t[0] + '"' + (f.tipo === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select>' +
          '<input data-iap-fd="' + i + '" placeholder="Nota (opcional)" value="' + e(f.desc || '') + '" maxlength="200"></figure>'; }).join('') + '</div>' +
        '<div class="iap-pe"><span class="iap-mut">' + N.fotos.length + ' de ' + max + ' fotografias</span><button type="button" class="iap-bt" data-iap="passo" data-p="2"' + (N.fotos.length ? '' : ' disabled') + '>Continuar' + ic('seta') + '</button></div>';
    } else if (N.passo === 2){
      corpo = '<p class="iap-mut">Que tipo de intervenção está a preparar?</p><div class="iap-chips">' + TIPOS.map(function(t){ return '<button type="button" class="iap-chip' + (N.tipo === t ? ' on' : '') + '" data-iap="tipo" data-t="' + e(t) + '">' + e(t) + '</button>'; }).join('') + '</div>' +
        '<div class="iap-campos"><label>Nome do projeto<input data-iap-n="nome" value="' + e(N.nome) + '" placeholder="Ex.: Sala do apartamento T2" maxlength="120"></label>' +
        '<label>Associar a uma obra (opcional)<select data-iap-n="obra"><option value="">Sem obra</option>' + obrasApp().filter(function(o){ return o.estado !== 'concluida' || o.id === N.obra; }).map(function(o){ return '<option value="' + e(o.id) + '"' + (N.obra === o.id ? ' selected' : '') + '>' + e(o.nome) + (o.cliente ? ' · ' + e(o.cliente) : '') + '</option>'; }).join('') + '</select></label>' +
        '<label>Cliente (opcional)<input data-iap-n="cliente" list="iap-clientes" value="' + e(N.cliente) + '" maxlength="160" placeholder="Nome do cliente"><datalist id="iap-clientes">' + Array.from(new Set(obrasApp().map(function(o){ return o.cliente; }).filter(Boolean))).map(function(c){ return '<option value="' + e(c) + '">'; }).join('') + '</datalist></label></div>' +
        '<div class="iap-pe"><button type="button" class="iap-bt iap-sec" data-iap="passo" data-p="1">Voltar</button><button type="button" class="iap-bt" data-iap="passo" data-p="3"' + (N.tipo ? '' : ' disabled') + '>Continuar' + ic('seta') + '</button></div>';
    } else {
      var sel = function(k, rot, ops){ return '<label>' + rot + '<select data-iap-r="' + k + '"><option value="">Não sei / deixar a IA ver</option>' + ops.map(function(o){ return '<option' + (N.resp[k] === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></label>'; };
      var sn = ['Sim','Não'];
      corpo = '<p class="iap-mut">Tudo opcional: responda só ao que souber. A IA pede o resto se for importante.</p><div class="iap-campos col2">' +
        sel('Superfície', 'Material da superfície', ['Reboco','Gesso','Pladur','Betão','Madeira','Metal','Azulejo','Outro']) +
        sel('Interior ou exterior', 'Interior ou exterior', ['Interior','Exterior']) +
        sel('Pintura existente em bom estado', 'A pintura existente está em bom estado?', sn) +
        sel('Manchas', 'Existem manchas?', sn) + sel('Fissuras', 'Existem fissuras?', sn) + sel('Humidade', 'Existe humidade?', sn) + sel('Tinta descascada', 'Há tinta descascada?', sn) +
        '<label>Área aproximada (m²)<input type="number" inputmode="decimal" min="0" step="0.1" data-iap-r="Área aproximada (m²)" value="' + e(N.resp['Área aproximada (m²)'] || '') + '" placeholder="Ex.: 12"></label></div>' +
        '<label class="iap-larga">Observações<textarea data-iap-n="obs" rows="3" maxlength="1500" placeholder="O que o cliente pediu, o que já notou no local…">' + e(N.obs) + '</textarea></label>' +
        '<div class="iap-pe"><button type="button" class="iap-bt iap-sec" data-iap="passo" data-p="2">Voltar</button><button type="button" class="iap-bt" data-iap="analisar-novo"' + (M.cfg && M.cfg.fornecedores && !M.cfg.fornecedores.length ? ' disabled' : '') + '>' + ic('ia') + 'Analisar com IA</button></div>';
    }
    pinta('<section class="iap-card"><ol class="iap-passos">' + passos + '</ol>' + corpo + '</section>' + avisoCfg());
  }

  // cria o projeto, envia as fotografias e pede a análise (cada etapa visível com o seu estado real)
  var ETAPAS_UI = [['fotos','Recebendo fotografias'],['ia','Identificar a superfície, analisar problemas visíveis, preparar recomendações e selecionar materiais (IA)'],['valid','Validar a resposta da IA'],['qtd','Calcular quantidades'],['fim','Finalizar e guardar no projeto']];
  function pintaAnalise(st, msg){
    pinta('<section class="iap-card"><h4>' + ic('ia') + ' Análise em curso</h4><ol class="iap-etapas">' + ETAPAS_UI.map(function(x){ var s = st[x[0]] || ''; return '<li class="' + s + '"><span class="iap-bola">' + (s === 'ok' ? ic('certo') : s === 'erro' ? ic('fechar') : s === 'vai' ? '<span class="iap-roda p"></span>' : '') + '</span><span>' + x[1] + (st[x[0] + '_t'] ? '<small>' + st[x[0] + '_t'] + '</small>' : '') + '</span></li>'; }).join('') + '</ol>' + (msg || '') + '</section>');
  }
  async function analisarNovo(){
    var N = M.novo, c = cliente(), s = await sessao();
    if (!s) return avisar('Entre na sua conta para analisar.');
    var st = {fotos:'vai'}; pintaAnalise(st);
    try{
      if (!N.pid){
        var p = await q(c.from('ia_projetos').insert({nome: (N.nome || (N.tipo + ' · ' + new Date().toLocaleDateString('pt-PT'))).slice(0, 120), tipo: N.tipo, estado: 'em_analise', cliente: N.cliente || null, obra_id: N.obra || null, descricao: N.obs || null, dados: {respostas: N.resp}}).select().single());
        N.pid = p.id;
      }
      var uidS = s.user.id;
      for (var i = 0; i < N.fotos.length; i++){
        var f = N.fotos[i]; if (f.id) continue;
        st.fotos_t = 'A enviar ' + (i + 1) + ' de ' + N.fotos.length + '…'; pintaAnalise(st);
        var caminho = uidS + '/' + N.pid + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
        var up = await c.storage.from(BUCKET).upload(caminho, f.blob, {contentType: 'image/jpeg', upsert: false});
        if (up.error) throw up.error;
        var im = await q(c.from('ia_imagens').insert({projeto_id: N.pid, storage_path: caminho, tipo: f.tipo || 'parede', descricao: f.desc || null, largura: f.w, altura: f.h, tamanho: f.blob.size}).select().single());
        f.id = im.id;
      }
      st.fotos = 'ok'; st.fotos_t = N.fotos.length + ' fotografia(s) guardadas no projeto'; st.ia = 'vai';
      await correrAnalise(N.pid, N.fotos.map(function(f){ return f.id; }), N.tipo, N.resp, N.obs, st);
      M.novo = null;
    }catch(x){
      console.error(x);
      ['fotos','ia','valid','qtd','fim'].forEach(function(k){ if (st[k] === 'vai') st[k] = 'erro'; });
      pintaAnalise(st, erroBox((x.message || 'Erro') + (N.pid ? ' As fotografias e os dados ficaram guardados.' : ''), 'retry-novo'));
    }
  }
  async function correrAnalise(pid, ids, tipo, resp, obs, st){
    var t0 = Date.now(), tick = setInterval(function(){ st.ia_t = 'A aguardar a IA… ' + Math.round((Date.now() - t0) / 1000) + ' s'; pintaAnalise(st); }, 1000);
    pintaAnalise(st);
    var d;
    try{ d = await chamar('analisar', {projeto_id: pid, imagens: ids, tipo: tipo, respostas: resp, observacoes: obs}); }
    finally{ clearInterval(tick); }
    st.ia = 'ok'; st.ia_t = 'Concluído em ' + Math.round(d.ms / 1000) + ' s (' + d.fornecedor + ' · ' + d.modelo + ')';
    st.valid = 'ok'; st.valid_t = (d.resultado.problemas_visiveis.length) + ' problema(s) visível(eis), ' + d.resultado.hipoteses.length + ' hipótese(s), ' + d.resultado.materiais.length + ' material(ais)';
    st.qtd = 'vai'; pintaAnalise(st);
    if (M.cfg){ M.cfg.usados_hoje = d.usados_hoje; M.cfg.limite_dia = d.limite_dia; }
    delete M.cache[pid];
    var P = await carregarProjeto(pid, true);
    var area = num((resp || {})['Área aproximada (m²)']) || (d.resultado.area_estimada_m2 && d.resultado.area_estimada_m2.confianca >= 0.6 ? d.resultado.area_estimada_m2.valor : 0);
    if (area > 0){
      var calc = calcBase(P); if (!calc.paredes.length) calc.paredes = [{nome: 'Área indicada', comp: 0, alt: 0, area: area, aberturas: 0}];
      await guardarDados(P, {calc: calc}); await aplicarQuantidades(P, true);
      st.qtd = 'ok'; st.qtd_t = 'Calculadas para ' + n2(area) + ' m² (confirme na calculadora)';
    } else { st.qtd = 'ok'; st.qtd_t = 'Sem área confirmada: indique as medidas na calculadora'; }
    st.fim = 'ok'; st.fim_t = 'Diagnóstico guardado'; pintaAnalise(st);
    M.pid = pid; M.vista = 'proj'; M.sub = 'diag';
    setTimeout(function(){ abrir(); }, 700);
  }

  /* ---------------- 3. Meus projetos ---------------- */
  async function vProjetos(){
    aCarregar(); await carregarProjetos();
    var F = M.filtro, qq = F.q.trim().toLowerCase();
    var lista = M.proj.filter(function(p){
      if (F.est === 'ativos' && (p.estado === 'arquivado' || p.estado === 'concluido')) return false;
      if (F.est !== 'ativos' && F.est !== 'todos' && p.estado !== F.est) return false;
      return !qq || [p.nome, p.tipo, p.cliente, p.descricao].join(' ').toLowerCase().indexOf(qq) >= 0;
    });
    pinta('<section class="iap-card"><div class="iap-filtros"><label class="iap-busca">' + ic('lupa') + '<input data-iap-f="q" value="' + e(F.q) + '" placeholder="Pesquisar por nome, cliente, tipo…"></label>' +
      '<select data-iap-f="est"><option value="ativos"' + (F.est === 'ativos' ? ' selected' : '') + '>Em curso</option><option value="todos"' + (F.est === 'todos' ? ' selected' : '') + '>Todos</option>' + Object.keys(EST).map(function(k){ return '<option value="' + k + '"' + (F.est === k ? ' selected' : '') + '>' + EST[k] + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="iap-bt" data-iap="ir" data-v="novo">' + ic('mais') + 'Novo</button></div>' +
      (lista.length ? lista.map(linhaProjeto).join('') : '<p class="iap-mut">Nenhum projeto encontrado.</p>') + '</section>');
  }

  /* ---------------- página do projeto (análise, plano, materiais, calculadora, orçamento, lojas, relatório) ---------------- */
  async function vProjetoAtual(sub){
    if (!M.pid){ await carregarProjetos(); var p = M.proj.find(function(x){ return x.estado !== 'arquivado'; }); if (p) M.pid = p.id; }
    if (!M.pid){ pinta('<div class="iap-vazio">' + ic('pasta', 'grande') + '<p>Ainda não tem projetos. Comece por um novo diagnóstico.</p><button type="button" class="iap-bt" data-iap="ir" data-v="novo">' + ic('camara') + 'Novo diagnóstico</button></div>'); return; }
    M.sub = sub; return vProjeto();
  }
  var SUBS = [['diag','Análise','lupa'],['plano','Plano de execução','plano'],['mat','Materiais','balde'],['calc','Calculadora','calc'],['orc','Orçamento','euro'],['lojas','Lojas','mapa'],['rel','Relatório','doc'],['hist','Histórico','relogio']];
  async function vProjeto(){
    aCarregar('A abrir o projeto…');
    var P = await carregarProjeto(M.pid);
    var p = P.p, ob = obrasApp().find(function(o){ return o.id === p.obra_id; });
    var seletor = '<select class="iap-proj-sel" data-iap-sel aria-label="Projeto">' + (M.proj.length ? M.proj : [p]).map(function(x){ return '<option value="' + x.id + '"' + (x.id === p.id ? ' selected' : '') + '>' + e(x.nome) + '</option>'; }).join('') + '</select>';
    var cab = '<section class="iap-card iap-pcab"><div class="iap-pcab-t">' + seletor + '<div class="iap-tags"><span class="iap-est est-' + p.estado + '">' + (EST[p.estado] || p.estado) + '</span>' + (p.tipo ? '<span class="iap-tag">' + e(p.tipo) + '</span>' : '') + (p.cliente ? '<span class="iap-tag">Cliente: ' + e(p.cliente) + '</span>' : '') + (ob ? '<span class="iap-tag">Obra: ' + e(ob.nome) + '</span>' : '') + '<span class="iap-tag">Criado ' + dataPt(p.created_at) + '</span></div></div>' +
      '<div class="iap-pcab-a"><button type="button" class="iap-bt iap-sec iap-mini" data-iap="editar">' + ic('lapis') + 'Editar</button><button type="button" class="iap-bt iap-sec iap-mini" data-iap="duplicar">' + ic('copia') + 'Duplicar</button><button type="button" class="iap-bt iap-sec iap-mini" data-iap="arquivar">' + ic('arquivo') + (p.estado === 'arquivado' ? 'Reativar' : 'Arquivar') + '</button><button type="button" class="iap-bt iap-sec iap-mini iap-perigo" data-iap="eliminar">' + ic('lixo') + 'Eliminar</button></div></section>';
    var tabs = '<div class="iap-subs" role="tablist">' + SUBS.map(function(s){ return '<button type="button" role="tab" aria-selected="' + (M.sub === s[0]) + '" class="' + (M.sub === s[0] ? 'on' : '') + '" data-iap="sub" data-s="' + s[0] + '">' + ic(s[2]) + s[1] + '</button>'; }).join('') + '</div>';
    var corpo = M.sub === 'diag' ? sDiag(P) : M.sub === 'plano' ? sPlano(P) : M.sub === 'mat' ? sMat(P) : M.sub === 'calc' ? sCalc(P) : M.sub === 'orc' ? sOrc(P) : M.sub === 'lojas' ? sLojasProj(P) : M.sub === 'rel' ? sRel(P) : sHistProj(P);
    pinta(cab + tabs + '<div class="iap-sub">' + corpo + '</div>');
  }
  function semDiag(P){
    return '<div class="iap-vazio">' + ic('ia', 'grande') + '<p>Este projeto ainda não tem diagnóstico.</p>' + (P.imgs.length ? '<button type="button" class="iap-bt" data-iap="reanalisar">' + ic('ia') + 'Analisar as ' + P.imgs.length + ' fotografias</button>' : '<button type="button" class="iap-bt" data-iap="ir" data-v="novo">' + ic('camara') + 'Novo diagnóstico</button>') + '</div>';
  }
  function barra(v){ var x = Math.round((Number(v) || 0) * 100); return '<span class="iap-conf" title="Grau de confiança"><i style="width:' + x + '%"></i></span><small>' + x + '%</small>'; }
  function galeria(P){ return P.imgs.length ? '<div class="iap-gal">' + P.imgs.map(function(im, i){ var u = P.urls[im.storage_path]; return '<figure>' + (u ? '<a href="' + u + '" target="_blank" rel="noopener"><img src="' + u + '" alt="Fotografia ' + (i + 1) + '" loading="lazy"></a>' : '<div class="iap-semimg">sem pré-visualização</div>') + '<figcaption>' + (i + 1) + ' · ' + e((FOTO_T.find(function(t){ return t[0] === im.tipo; }) || [0, im.tipo || 'Fotografia'])[1]) + '</figcaption></figure>'; }).join('') + '</div>' : ''; }

  function sDiag(P){
    var d = P.diags[0]; if (!d) return galeria(P) + semDiag(P);
    var R = d.resultado || {}, su = R.superficie || {};
    var probs = (R.problemas_visiveis || []).map(function(x){ return '<li><span class="iap-grav g-' + x.gravidade + '">' + (GRAV[x.gravidade] || x.gravidade) + '</span><div><b>' + e(x.problema) + '</b>' + (x.imagem ? ' <small>(foto ' + x.imagem + ')</small>' : '') + '<p>' + e(x.descricao) + (x.localizacao ? ' <small>· ' + e(x.localizacao) + '</small>' : '') + '</p></div></li>'; }).join('');
    var hips = (R.hipoteses || []).map(function(h){ return '<li><div class="iap-hip-t"><b>' + e(h.hipotese) + '</b>' + barra(h.confianca) + '</div><p>' + e(h.fundamento) + '</p>' + (h.como_confirmar ? '<p class="iap-mut"><b>Como confirmar:</b> ' + e(h.como_confirmar) + '</p>' : '') + '</li>'; }).join('');
    var lst = function(t, a){ return a && a.length ? '<h5>' + t + '</h5><ul class="iap-pontos">' + a.map(function(x){ return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' : ''; };
    var insp = R.inspecao_presencial || {};
    return galeria(P) +
      '<section class="iap-card"><div class="iap-res-cab"><h4>A. Resumo da análise</h4><span class="iap-mut">' + horaPt(d.created_at) + ' · ' + e(d.fornecedor || '') + ' ' + e(d.modelo_utilizado || '') + '</span></div>' +
      '<div class="iap-sup"><span><small>Superfície</small><b>' + e(su.tipo) + '</b></span><span><small>Material provável</small><b>' + e(su.material_provavel) + '</b></span><span><small>Local</small><b>' + e(su.interior_exterior) + '</b></span><span><small>Estado aparente</small><b>' + e(String(su.estado_geral || '').replace('_', ' ')) + '</b></span><span><small>Confiança geral</small><b>' + pct(R.confianca_geral) + '</b></span></div>' +
      '<p class="iap-resumo">' + e(R.resumo) + '</p></section>' +
      (insp.recomendada ? '<div class="iap-alerta">' + ic('aviso') + '<div><b>Inspeção presencial recomendada</b><p>' + e(insp.motivo) + '</p></div></div>' : '') +
      ((R.avisos_seguranca || []).length ? '<div class="iap-alerta suave">' + ic('aviso') + '<div><b>Avisos técnicos e de segurança</b><ul>' + R.avisos_seguranca.map(function(x){ return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div></div>' : '') +
      '<div class="iap-2col"><section class="iap-card"><h4>1. Problemas efetivamente visíveis</h4>' + (probs ? '<ul class="iap-probs">' + probs + '</ul>' : '<p class="iap-mut">Nenhum problema visível identificado.</p>') + '</section>' +
      '<section class="iap-card"><h4>2–3. Hipóteses técnicas e grau de confiança</h4>' + (hips ? '<ul class="iap-hips">' + hips + '</ul>' : '<p class="iap-mut">Sem hipóteses.</p>') + '</section></div>' +
      '<section class="iap-card"><h4>4. Informação a confirmar</h4>' + lst('Por confirmar', R.informacao_a_confirmar) + lst('Perguntas da IA', R.perguntas) + lst('Fotografias que ajudariam', R.fotografias_adicionais) +
      ((R.perguntas || []).length || (R.fotografias_adicionais || []).length ? '<label class="iap-larga">Respostas e novos dados para uma nova análise<textarea data-iap-n="reobs" rows="3" maxlength="1500" placeholder="Responda às perguntas acima…"></textarea></label><div class="iap-acoes"><label class="iap-bt iap-sec">' + ic('camara') + 'Juntar fotografias<input type="file" accept="image/*" multiple data-iap-mais hidden></label><button type="button" class="iap-bt" data-iap="reanalisar">' + ic('ia') + 'Analisar de novo</button></div>' : '<div class="iap-acoes"><button type="button" class="iap-bt iap-sec" data-iap="reanalisar">' + ic('ia') + 'Analisar de novo</button></div>') + '</section>' +
      '<p class="iap-nota">A IA Projetos é uma ferramenta de apoio técnico: não substitui uma inspeção presencial. Uma fotografia não permite identificar com certeza problemas ocultos nem a origem de humidades.</p>';
  }
  function sPlano(P){
    var d = P.diags[0]; if (!d) return semDiag(P);
    var R = d.resultado || {}, pl = R.plano || {}, pr = pl.primario || {}, pi = pl.pintura || {};
    var passos = function(a){ return a && a.length ? '<ol class="iap-ol">' + a.map(function(x){ return '<li><b>' + e(x.passo) + '</b>' + (x.detalhe ? '<p>' + e(x.detalhe) + '</p>' : '') + '</li>'; }).join('') + '</ol>' : '<p class="iap-mut">Sem passos indicados.</p>'; };
    return '<section class="iap-card"><h4>B. Preparação da superfície</h4>' + passos(pl.preparacao) + '</section>' +
      '<section class="iap-card"><h4>C. Tratamento</h4>' + passos(pl.tratamento) + '</section>' +
      '<section class="iap-card"><h4>D. Primário</h4><p><b>' + (pr.necessario ? 'Necessário' : 'Não indicado como necessário') + '</b>' + (pr.tipo ? ': ' + e(pr.tipo) : '') + '</p>' + (pr.motivo ? '<p>' + e(pr.motivo) + '</p>' : '') + (pr.condicoes ? '<p class="iap-mut"><b>Condições:</b> ' + e(pr.condicoes) + '</p>' : '') + '</section>' +
      '<section class="iap-card"><h4>E. Pintura</h4><div class="iap-sup"><span><small>Tipo de tinta</small><b>' + e(pi.tipo_tinta) + '</b></span><span><small>Acabamento</small><b>' + e(pi.acabamento) + '</b></span><span><small>Demãos estimadas</small><b>' + (pi.demaos || '—') + '</b></span></div>' +
      '<p><b>Secagem:</b> ' + e(pi.secagem) + '</p>' + (pi.condicoes ? '<p><b>Condições de aplicação:</b> ' + e(pi.condicoes) + '</p>' : '') + ((pi.ferramentas || []).length ? '<p><b>Ferramentas:</b> ' + pi.ferramentas.map(e).join(', ') + '</p>' : '') + '</section>' +
      '<section class="iap-card"><h4>F. Resultado esperado</h4><p>' + e(pl.resultado_esperado || '—') + '</p></section>' +
      '<p class="iap-nota">Respeite sempre as fichas técnicas e de segurança dos fabricantes e as condições reais do suporte.</p>';
  }
  function sMat(P){
    var mats = matsAtuais(P); if (!P.diags[0] && !mats.length) return semDiag(P);
    var grupos = {};
    mats.forEach(function(m){ (grupos[m.etapa || 'ferramentas'] = grupos[m.etapa || 'ferramentas'] || []).push(m); });
    var ordem = ['protecao','limpeza','reparacao','tratamento','primario','pintura','ferramentas'];
    return '<p class="iap-mut">Nomes genéricos, sem marcas: confirme a compatibilidade com o suporte e o rendimento real na ficha técnica de cada produto. Pode editar quantidades e acrescentar produtos.</p>' +
      ordem.filter(function(k){ return grupos[k]; }).map(function(k){ return '<section class="iap-card"><h4>' + ETAPA_N[k] + '</h4><div class="iap-mats">' + grupos[k].map(cartaoMat).join('') + '</div></section>'; }).join('') +
      '<section class="iap-card"><h4>Acrescentar produto</h4><div class="iap-campos col3"><label>Nome<input data-iap-nm="nome" maxlength="200" placeholder="Ex.: fita de pintor 48 mm"></label><label>Etapa<select data-iap-nm="etapa">' + ordem.map(function(k){ return '<option value="' + k + '">' + ETAPA_N[k] + '</option>'; }).join('') + '</select></label><label>Unidade<input data-iap-nm="unidade" value="un" maxlength="20"></label></div><div class="iap-acoes"><button type="button" class="iap-bt iap-sec" data-iap="mat-novo">' + ic('mais') + 'Acrescentar</button></div></section>';
  }
  function cartaoMat(m){
    return '<article class="iap-mat"><div class="iap-mat-t"><b>' + e(m.nome) + '</b><button type="button" class="iap-x s" data-iap="mat-x" data-id="' + m.id + '" aria-label="Retirar">' + ic('lixo') + '</button></div>' +
      (m.categoria ? '<span class="iap-tag">' + e(m.categoria) + '</span>' : '') + (m.finalidade ? '<p>' + e(m.finalidade) + '</p>' : '') +
      '<dl>' + (m.superficie ? '<dt>Superfície</dt><dd>' + e(m.superficie) + '</dd>' : '') + (m.rendimento ? '<dt>Rendimento</dt><dd>' + e(m.rendimento) + '</dd>' : '') + (m.alternativas ? '<dt>Alternativas</dt><dd>' + e(m.alternativas) + '</dd>' : '') + (m.observacoes ? '<dt>Notas</dt><dd>' + e(m.observacoes) + '</dd>' : '') + '</dl>' +
      '<div class="iap-mat-q"><label>Quantidade<input type="number" inputmode="decimal" min="0" step="0.1" data-iap-mq="' + m.id + '" value="' + (m.quantidade == null ? '' : m.quantidade) + '" placeholder="por calcular"></label><span>' + e(m.unidade || 'un') + '</span></div></article>';
  }

  /* ---------------- calculadora ---------------- */
  function calcBase(P){
    var d = (P.p.dados || {}).calc || {};
    return {paredes: d.paredes || [], demaos: d.demaos || ((P.diags[0] || {}).resultado || {}).plano && ((P.diags[0].resultado.plano.pintura || {}).demaos) || 2,
      rend_tinta: d.rend_tinta || 10, demaos_prim: d.demaos_prim || 1, rend_prim: d.rend_prim || 10, massa_kg_m2: d.massa_kg_m2 == null ? 0.5 : d.massa_kg_m2, pct_massa: d.pct_massa == null ? 20 : d.pct_massa,
      m2_lixa: d.m2_lixa || 5, m2_rolo: d.m2_rolo || 40, desperd: d.desperd == null ? 10 : d.desperd};
  }
  function calcular(c){
    var area = c.paredes.reduce(function(s, w){ var a = w.area ? num(w.area) : num(w.comp) * num(w.alt); return s + Math.max(0, a - num(w.aberturas)); }, 0);
    var k = 1 + num(c.desperd) / 100;
    return {area: area,
      tinta: area * num(c.demaos) / Math.max(0.1, num(c.rend_tinta)) * k,
      primario: area * num(c.demaos_prim) / Math.max(0.1, num(c.rend_prim)) * k,
      massa: area * (num(c.pct_massa) / 100) * num(c.massa_kg_m2) * k,
      lixas: Math.ceil(area / Math.max(0.5, num(c.m2_lixa))),
      rolos: Math.max(area > 0 ? 1 : 0, Math.ceil(area / Math.max(1, num(c.m2_rolo))))};
  }
  function sCalc(P){
    var c = calcBase(P), r = calcular(c);
    var linhas = c.paredes.map(function(w, i){ return '<tr><td><input data-iap-cw="' + i + '" data-k="nome" value="' + e(w.nome || ('Parede ' + (i + 1))) + '"></td><td><input type="number" inputmode="decimal" step="0.01" min="0" data-iap-cw="' + i + '" data-k="comp" value="' + (w.comp || '') + '"></td><td><input type="number" inputmode="decimal" step="0.01" min="0" data-iap-cw="' + i + '" data-k="alt" value="' + (w.alt || '') + '"></td><td><input type="number" inputmode="decimal" step="0.01" min="0" data-iap-cw="' + i + '" data-k="area" value="' + (w.area || '') + '" placeholder="auto"></td><td><input type="number" inputmode="decimal" step="0.01" min="0" data-iap-cw="' + i + '" data-k="aberturas" value="' + (w.aberturas || '') + '" placeholder="0"></td><td><button type="button" class="iap-x s" data-iap="cw-x" data-i="' + i + '" aria-label="Retirar">' + ic('lixo') + '</button></td></tr>'; }).join('');
    var campo = function(k, rot, u, dica){ return '<label>' + rot + '<span class="iap-un"><input type="number" inputmode="decimal" step="0.1" min="0" data-iap-cp="' + k + '" value="' + c[k] + '"><i>' + u + '</i></span>' + (dica ? '<small>' + dica + '</small>' : '') + '</label>'; };
    return '<section class="iap-card"><h4>Superfícies (m)</h4><p class="iap-mut">Indique comprimento × altura de cada parede ou teto, ou a área direta. Desconte portas e janelas em "aberturas". As estimativas da IA a partir das fotografias são aproximadas: confirme as medidas no local.</p>' +
      '<div class="iap-tab-w"><table class="iap-tab"><thead><tr><th>Superfície</th><th>Comp. (m)</th><th>Alt. (m)</th><th>Área (m²)</th><th>Aberturas (m²)</th><th></th></tr></thead><tbody>' + linhas + '</tbody></table></div>' +
      '<div class="iap-acoes"><button type="button" class="iap-bt iap-sec" data-iap="cw-mais">' + ic('mais') + 'Acrescentar superfície</button></div></section>' +
      '<section class="iap-card"><h4>Produtos e rendimentos</h4><p class="iap-mut">Use o rendimento da ficha técnica do produto escolhido. Os valores iniciais são de referência e podem não corresponder ao seu produto.</p><div class="iap-campos col3">' +
      campo('demaos', 'Demãos de tinta', '×') + campo('rend_tinta', 'Rendimento da tinta', 'm²/L', 'por demão') + campo('demaos_prim', 'Demãos de primário', '×') + campo('rend_prim', 'Rendimento do primário', 'm²/L') +
      campo('pct_massa', 'Área a reparar com massa', '%') + campo('massa_kg_m2', 'Consumo de massa', 'kg/m²') + campo('m2_lixa', 'Área por folha de lixa', 'm²') + campo('m2_rolo', 'Área por rolo', 'm²') + campo('desperd', 'Margem de desperdício', '%') + '</div></section>' +
      '<section class="iap-card iap-totais"><h4>Resultado (estimativa)</h4><div class="iap-kpis">' +
      '<div class="iap-kpi"><b>' + n2(r.area, 1) + ' m²</b><span>Área total</span></div><div class="iap-kpi"><b>' + n2(r.tinta, 1) + ' L</b><span>Tinta</span></div><div class="iap-kpi"><b>' + n2(r.primario, 1) + ' L</b><span>Primário</span></div><div class="iap-kpi"><b>' + n2(r.massa, 1) + ' kg</b><span>Massa</span></div><div class="iap-kpi"><b>' + r.lixas + '</b><span>Folhas de lixa</span></div><div class="iap-kpi"><b>' + r.rolos + '</b><span>Rolos</span></div></div>' +
      '<div class="iap-acoes"><button type="button" class="iap-bt" data-iap="calc-guardar">' + ic('certo') + 'Guardar e aplicar aos materiais</button></div></section>';
  }
  async function guardarDados(P, extra){
    var dados = Object.assign({}, P.p.dados || {}, extra);
    var r = await q(cliente().from('ia_projetos').update({dados: dados}).eq('id', P.p.id).select().single());
    P.p = r; return r;
  }
  // põe as quantidades calculadas nos materiais de primário, pintura, reparação e ferramentas (só onde a unidade encaixa)
  async function aplicarQuantidades(P, soVazias){
    var r = calcular(calcBase(P)), c = cliente(), feitos = 0;
    var regra = function(m){
      var u = String(m.unidade || '').toLowerCase(), n = String(m.nome || '').toLowerCase();
      if (m.etapa === 'pintura' && /^l|litro/.test(u)) return Math.ceil(r.tinta * 10) / 10;
      if (m.etapa === 'primario' && /^l|litro/.test(u)) return Math.ceil(r.primario * 10) / 10;
      if ((m.etapa === 'reparacao' || m.etapa === 'tratamento') && /kg/.test(u) && /massa|barramento|reparação|reparacao/.test(n)) return Math.ceil(r.massa * 10) / 10;
      if (/lixa/.test(n)) return r.lixas;
      if (/rolo/.test(n) && !/fita/.test(n)) return r.rolos;
      return null;
    };
    for (var m of matsAtuais(P)){
      var v = regra(m); if (v == null || !(r.area > 0)) continue;
      if (soVazias && m.quantidade != null) continue;
      await q(c.from('ia_materiais').update({quantidade: v}).eq('id', m.id)); m.quantidade = v; feitos++;
    }
    return feitos;
  }

  /* ---------------- orçamento ---------------- */
  function sOrc(P){
    var mats = matsAtuais(P), o = (P.p.dados || {}).orc || {mao_horas: 0, mao_valor: 0, adicionais: [], margem: 10};
    var sub = {confirmado:0, utilizador:0, estimativa:0}, faltam = 0;
    var linhas = mats.map(function(m){
      var t = (num(m.quantidade) || 0) * (m.preco_unitario == null ? 0 : num(m.preco_unitario));
      if (m.preco_unitario == null || m.origem_preco === 'indisponivel' || m.quantidade == null) faltam++; else sub[m.origem_preco] = (sub[m.origem_preco] || 0) + t;
      return '<tr><td><b>' + e(m.nome) + '</b><small>' + (ETAPA_N[m.etapa] || '') + '</small></td><td class="n">' + (m.quantidade == null ? '<span class="iap-mut">—</span>' : n2(m.quantidade)) + ' ' + e(m.unidade || '') + '</td>' +
        '<td><input type="number" inputmode="decimal" min="0" step="0.01" data-iap-pp="' + m.id + '" value="' + (m.preco_unitario == null ? '' : m.preco_unitario) + '" placeholder="€"></td>' +
        '<td><select data-iap-po="' + m.id + '">' + Object.keys(ORIGEM).map(function(k){ return '<option value="' + k + '"' + (m.origem_preco === k ? ' selected' : '') + '>' + ORIGEM[k] + '</option>'; }).join('') + '</select></td><td class="n">' + (m.preco_unitario == null || m.quantidade == null ? '—' : moeda(t)) + '</td></tr>';
    }).join('');
    var matTot = sub.confirmado + sub.utilizador + sub.estimativa, mao = num(o.mao_horas) * num(o.mao_valor);
    var adic = (o.adicionais || []).reduce(function(s, a){ return s + num(a.valor); }, 0), base = matTot + mao + adic, marg = base * num(o.margem) / 100;
    return '<section class="iap-card"><h4>Materiais</h4><p class="iap-mut">Os preços nunca são inventados: escreva o preço que confirmou na loja ou no fornecedor e indique a origem. Produtos sem preço não entram no total.</p>' +
      '<div class="iap-tab-w"><table class="iap-tab orc"><thead><tr><th>Produto</th><th>Qtd.</th><th>Preço unit.</th><th>Origem do preço</th><th>Subtotal</th></tr></thead><tbody>' + (linhas || '<tr><td colspan="5" class="iap-mut">Sem materiais.</td></tr>') + '</tbody></table></div></section>' +
      '<section class="iap-card"><h4>Mão de obra e custos adicionais</h4><div class="iap-campos col3"><label>Horas de trabalho<input type="number" inputmode="decimal" min="0" step="0.5" data-iap-o="mao_horas" value="' + (o.mao_horas || '') + '"></label><label>Valor por hora (€)<input type="number" inputmode="decimal" min="0" step="0.5" data-iap-o="mao_valor" value="' + (o.mao_valor || '') + '"></label><label>Margem de segurança (%)<input type="number" inputmode="decimal" min="0" step="1" data-iap-o="margem" value="' + (o.margem == null ? 10 : o.margem) + '"></label></div>' +
      (o.adicionais || []).map(function(a, i){ return '<div class="iap-campos col3 adic"><label>Custo adicional<input data-iap-oa="' + i + '" data-k="desc" value="' + e(a.desc) + '" placeholder="Ex.: deslocação, contentor"></label><label>Valor (€)<input type="number" inputmode="decimal" min="0" step="0.01" data-iap-oa="' + i + '" data-k="valor" value="' + (a.valor || '') + '"></label><button type="button" class="iap-x s" data-iap="oa-x" data-i="' + i + '" aria-label="Retirar">' + ic('lixo') + '</button></div>'; }).join('') +
      '<div class="iap-acoes"><button type="button" class="iap-bt iap-sec" data-iap="oa-mais">' + ic('mais') + 'Custo adicional</button></div></section>' +
      '<section class="iap-card iap-totais"><h4>Orçamento preliminar</h4><dl class="iap-tot">' +
      '<dt>Materiais · preço confirmado</dt><dd>' + moeda(sub.confirmado) + '</dd><dt>Materiais · preço introduzido por si</dt><dd>' + moeda(sub.utilizador) + '</dd><dt>Materiais · estimativa</dt><dd>' + moeda(sub.estimativa) + '</dd>' +
      '<dt>Subtotal de materiais</dt><dd><b>' + moeda(matTot) + '</b></dd><dt>Mão de obra</dt><dd>' + moeda(mao) + '</dd><dt>Custos adicionais</dt><dd>' + moeda(adic) + '</dd><dt>Margem de segurança (' + n2(o.margem == null ? 10 : o.margem) + '%)</dt><dd>' + moeda(marg) + '</dd>' +
      '<dt class="t">Total estimado</dt><dd class="t">' + moeda(base + marg) + '</dd></dl>' +
      (faltam ? '<p class="iap-aviso-l">' + ic('aviso') + faltam + ' produto(s) sem preço ou quantidade não entram no total.</p>' : '') +
      '<div class="iap-acoes"><button type="button" class="iap-bt" data-iap="orc-guardar">' + ic('certo') + 'Guardar orçamento</button>' + (P.p.obra_id && matTot > 0 ? '<button type="button" class="iap-bt iap-sec" data-iap="orc-obra">' + ic('euro') + 'Lançar materiais nos custos da obra</button>' : '') + '</div></section>';
  }

  /* ---------------- lojas próximas ---------------- */
  function painelLojas(){
    var L = M.lojas || {tipo:'todas', raio:10, local:''};
    var res = '';
    if (L.aCarregar) res = '<div class="iap-vazio"><span class="iap-roda"></span><p>A procurar lojas…</p></div>';
    else if (L.erro) res = erroBox(L.erro);
    else if (L.dados){
      var D = L.dados;
      res = '<p class="iap-mut">' + D.lojas.length + ' resultado(s) num raio de ' + L.raio + ' km' + (D.origem && D.origem.nome ? ' de ' + e(D.origem.nome.split(',').slice(0, 2).join(',')) : ' da sua localização') + '. Fonte: ' + e(D.fonte) + '. Distâncias em linha reta.</p>' +
        '<p class="iap-aviso-l">' + ic('aviso') + 'Stock, preços, horários e disponibilidade dos produtos não são confirmados aqui: contacte a loja antes de se deslocar.</p>' +
        (D.lojas.length ? '<ul class="iap-lojas">' + D.lojas.map(function(l){ var rota = 'https://www.google.com/maps/dir/?api=1&destination=' + l.lat + ',' + l.lon; return '<li><div><b>' + e(l.nome) + '</b><small>' + e(l.morada || 'Morada não indicada na fonte') + '</small>' + (l.telefone ? '<small>Tel.: <a href="tel:' + e(l.telefone.replace(/\s/g, '')) + '">' + e(l.telefone) + '</a></small>' : '') + '</div><span class="iap-dist">' + n2(l.distancia_km, 1) + ' km</span><div class="iap-lj-a"><a class="iap-bt iap-sec iap-mini" href="' + rota + '" target="_blank" rel="noopener">' + ic('rota') + 'Rota</a>' + (l.site ? '<a class="iap-bt iap-sec iap-mini" href="' + e(/^https?:/.test(l.site) ? l.site : 'https://' + l.site) + '" target="_blank" rel="noopener">' + ic('globo') + 'Site</a>' : '') + '</div></li>'; }).join('') + '</ul>' : '<p class="iap-mut">Não foram encontradas lojas neste raio. Aumente o raio ou pesquise outra localidade.</p>');
    }
    return '<section class="iap-card"><h4>Lojas de construção, tintas e ferramentas</h4><div class="iap-campos col3"><label>Localidade ou código postal<input data-iap-l="local" value="' + e(L.local || '') + '" placeholder="Ex.: Braga ou 4700-000"></label>' +
      '<label>Tipo<select data-iap-l="tipo">' + [['todas','Todas'],['construcao','Materiais de construção'],['tintas','Tintas'],['ferramentas','Ferramentas']].map(function(t){ return '<option value="' + t[0] + '"' + (L.tipo === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
      '<label>Raio<select data-iap-l="raio">' + [3, 5, 10, 20, 30].map(function(r){ return '<option value="' + r + '"' + (Number(L.raio) === r ? ' selected' : '') + '>' + r + ' km</option>'; }).join('') + '</select></label></div>' +
      '<div class="iap-acoes"><button type="button" class="iap-bt" data-iap="lojas-local">' + ic('lupa') + 'Pesquisar</button><button type="button" class="iap-bt iap-sec" data-iap="lojas-gps">' + ic('mapa') + 'Usar a minha localização</button></div>' +
      '<p class="iap-mut s">A localização só é pedida quando toca em "Usar a minha localização" e não fica guardada.</p></section>' + res;
  }
  function vLojas(){ pinta(painelLojas()); }
  function sLojasProj(){ return painelLojas(); }
  async function procurarLojas(gps){
    M.lojas = M.lojas || {tipo:'todas', raio:10, local:''};
    var L = M.lojas, pedido = {tipo: L.tipo, raio_km: L.raio};
    if (gps){
      if (!navigator.geolocation){ L.erro = 'Este aparelho não permite obter a localização.'; return reabrir(); }
      L.aCarregar = true; L.erro = null; reabrir();
      try{ var pos = await new Promise(function(ok, ko){ navigator.geolocation.getCurrentPosition(ok, ko, {enableHighAccuracy: false, timeout: 15000, maximumAge: 300000}); }); pedido.lat = pos.coords.latitude; pedido.lon = pos.coords.longitude; }
      catch(x){ L.aCarregar = false; L.erro = 'Não foi possível obter a localização (autorização recusada ou sem sinal). Pesquise por localidade.'; return reabrir(); }
    } else {
      if (!String(L.local || '').trim()){ L.erro = 'Escreva uma localidade ou código postal.'; return reabrir(); }
      pedido.local = L.local; L.aCarregar = true; L.erro = null; reabrir();
    }
    try{ L.dados = await chamar('lojas', pedido); }catch(x){ L.erro = x.message; L.dados = null; }
    L.aCarregar = false; reabrir();
  }
  function reabrir(){ if (M.vista === 'proj') vProjeto(); else vLojas(); }

  /* ---------------- relatório PDF ---------------- */
  function sRel(P){
    return '<section class="iap-card"><h4>Relatório profissional (PDF)</h4><p class="iap-mut">Identificação do projeto, fotografias analisadas, diagnóstico, problemas visíveis, hipóteses e confiança, recomendações, plano de execução, materiais, quantidades, custos (quando disponíveis), observações e limitações.</p>' +
      (P.diags[0] ? '<div class="iap-acoes"><button type="button" class="iap-bt" data-iap="pdf">' + ic('doc') + 'Gerar relatório PDF</button></div>' : semDiag(P)) + '</section>' +
      '<section class="iap-card"><h4>Relatórios guardados</h4>' + (P.rels.length ? '<ul class="iap-rels">' + P.rels.map(function(r){ return '<li><span>' + ic('doc') + 'Relatório de ' + horaPt(r.created_at) + '</span><span class="iap-lj-a"><button type="button" class="iap-bt iap-sec iap-mini" data-iap="pdf-abrir" data-p="' + e(r.storage_path) + '">' + ic('baixar') + 'Abrir</button><button type="button" class="iap-bt iap-sec iap-mini" data-iap="pdf-partilhar" data-p="' + e(r.storage_path) + '">' + ic('partilhar') + 'Partilhar</button></span></li>'; }).join('') + '</ul>' : '<p class="iap-mut">Ainda sem relatórios.</p>') + '</section>';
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
      par([P.p.tipo, P.p.cliente ? 'Cliente: ' + P.p.cliente : '', ob ? 'Obra: ' + ob.nome : '', 'Diagnóstico de ' + horaPt(d.created_at), 'Emitido em ' + new Date().toLocaleDateString('pt-PT')].filter(Boolean).join('  ·  '), {c: CINZA, s: 9.5, dep: 4});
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
      tit('Problemas visíveis'); (R.problemas_visiveis || []).forEach(function(p){ pto(p.problema + ' (gravidade ' + (GRAV[p.gravidade] || p.gravidade).toLowerCase() + '): ' + p.descricao); }); if (!(R.problemas_visiveis || []).length) par('Nenhum problema visível identificado.');
      // 5. hipóteses
      tit('Hipóteses e grau de confiança'); (R.hipoteses || []).forEach(function(h){ pto(h.hipotese + ' — confiança ' + pct(h.confianca), {b: true}); par(h.fundamento + (h.como_confirmar ? ' Como confirmar: ' + h.como_confirmar : ''), {ind: 4.5, s: 9.5}); });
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
      var mats = matsAtuais(P), o = (P.p.dados || {}).orc || {};
      tit('Materiais, quantidades e custos');
      mats.forEach(function(m){ var preco = m.preco_unitario != null && m.origem_preco !== 'indisponivel' ? ' · ' + moeda(m.preco_unitario) + '/' + (m.unidade || 'un') + ' (' + ORIGEM[m.origem_preco].toLowerCase() + ')' : ' · preço não disponível'; pto((ETAPA_N[m.etapa] || '') + ': ' + m.nome + ' — ' + (m.quantidade == null ? 'quantidade por confirmar' : n2(m.quantidade) + ' ' + (m.unidade || '')) + preco); });
      var tot = mats.reduce(function(s, m){ return s + (m.preco_unitario != null && m.quantidade != null && m.origem_preco !== 'indisponivel' ? num(m.quantidade) * num(m.preco_unitario) : 0); }, 0);
      var mao = num(o.mao_horas) * num(o.mao_valor), adic = (o.adicionais || []).reduce(function(s, a){ return s + num(a.valor); }, 0), marg = (tot + mao + adic) * num(o.margem == null ? 10 : o.margem) / 100;
      if (tot + mao + adic > 0) par('Materiais ' + moeda(tot) + ' · mão de obra ' + moeda(mao) + ' · adicionais ' + moeda(adic) + ' · margem ' + moeda(marg) + ' · TOTAL ESTIMADO ' + moeda(tot + mao + adic + marg), {b: true, c: NAVY});
      else par('Total de custos ainda não disponível: faltam preços ou quantidades confirmados.', {c: CINZA});
      var cal = calcular(calcBase(P)); if (cal.area > 0) par('Quantidades calculadas para ' + n2(cal.area, 1) + ' m² com margem de desperdício de ' + calcBase(P).desperd + '%. Rendimentos a confirmar nas fichas técnicas.', {c: CINZA, s: 9});
      // 11. observações e limitações
      tit('Observações e limitações'); if (d.observacoes) par('Observações do profissional: ' + d.observacoes);
      par('Este relatório resulta de uma análise assistida por inteligência artificial a fotografias e não substitui uma inspeção presencial. Uma fotografia não permite identificar com certeza problemas ocultos, a origem de humidades ou infiltrações, nem a natureza estrutural de fissuras. Não pinte sobre humidade, bolor, sais ou infiltrações sem investigar e resolver a causa. Siga as fichas técnicas e de segurança dos fabricantes, use os equipamentos de proteção adequados e não misture produtos químicos de limpeza. Quantidades e custos são estimativas a confirmar.', {s: 9, c: CINZA});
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
      delete M.cache[P.p.id]; M.sub = 'rel'; await vProjeto();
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

  /* ---------------- histórico e comparação ---------------- */
  function sHistProj(P){
    if (!P.diags.length) return semDiag(P);
    var sel = M.comp || [];
    var linhas = P.diags.map(function(d){ var R = d.resultado || {}; return '<li><label class="iap-chk"><input type="checkbox" data-iap-cmp="' + d.id + '"' + (sel.indexOf(d.id) >= 0 ? ' checked' : '') + '></label><div><b>' + horaPt(d.created_at) + '</b><small>' + (R.problemas_visiveis || []).length + ' problemas · confiança ' + pct(d.confianca) + ' · ' + e(d.fornecedor || '') + '</small><p>' + e((R.resumo || '').slice(0, 220)) + '</p></div></li>'; }).join('');
    var comp = '';
    if (sel.length === 2){
      var A = P.diags.find(function(d){ return d.id === sel[0]; }), B = P.diags.find(function(d){ return d.id === sel[1]; });
      if (A && B){ var col = function(d){ var R = d.resultado || {}; return '<div><h5>' + horaPt(d.created_at) + '</h5><p><b>Confiança:</b> ' + pct(d.confianca) + '</p><p><b>Estado:</b> ' + e(((R.superficie || {}).estado_geral || '').replace('_', ' ')) + '</p><ul class="iap-pontos">' + (R.problemas_visiveis || []).map(function(p){ return '<li>' + e(p.problema) + ' <small>(' + (GRAV[p.gravidade] || '') + ')</small></li>'; }).join('') + '</ul></div>'; };
        comp = '<section class="iap-card"><h4>' + ic('comparar') + ' Comparação de diagnósticos</h4><div class="iap-comp">' + col(A) + col(B) + '</div></section>'; }
    }
    return '<section class="iap-card"><h4>Diagnósticos deste projeto</h4><p class="iap-mut">Escolha dois para comparar.</p><ul class="iap-hist">' + linhas + '</ul></section>' + comp;
  }
  async function vHistorico(){
    aCarregar(); var c = cliente(); await carregarProjetos();
    var ds = await q(c.from('ia_diagnosticos').select('id,projeto_id,created_at,confianca,fornecedor,modelo_utilizado,resultado').order('created_at', {ascending:false}).limit(60)) || [];
    var nome = function(pid){ var p = M.proj.find(function(x){ return x.id === pid; }); return p ? p.nome : 'Projeto'; };
    pinta('<section class="iap-card"><h4>Histórico de diagnósticos</h4>' + (ds.length ? '<ul class="iap-hist">' + ds.map(function(d){ return '<li><div><button type="button" class="iap-link" data-iap="abrir" data-id="' + d.projeto_id + '"><b>' + e(nome(d.projeto_id)) + '</b></button><small>' + horaPt(d.created_at) + ' · ' + ((d.resultado || {}).problemas_visiveis || []).length + ' problemas · confiança ' + pct(d.confianca) + ' · ' + e(d.fornecedor || '') + '</small></div></li>'; }).join('') + '</ul>' : '<p class="iap-mut">Ainda sem diagnósticos.</p>') + '</section>');
  }
  async function vRelatorios(){
    aCarregar(); var c = cliente(); await carregarProjetos();
    var rs = await q(c.from('ia_relatorios').select('*').order('created_at', {ascending:false}).limit(60)) || [];
    var nome = function(pid){ var p = M.proj.find(function(x){ return x.id === pid; }); return p ? p.nome : 'Projeto'; };
    pinta('<section class="iap-card"><h4>Relatórios gerados</h4><p class="iap-mut">Para gerar um relatório novo, abra o projeto e toque em "Relatório".</p>' + (rs.length ? '<ul class="iap-rels">' + rs.map(function(r){ return '<li><span>' + ic('doc') + '<b>' + e(nome(r.projeto_id)) + '</b> · ' + horaPt(r.created_at) + '</span><span class="iap-lj-a"><button type="button" class="iap-bt iap-sec iap-mini" data-iap="pdf-abrir" data-p="' + e(r.storage_path) + '">' + ic('baixar') + 'Abrir</button><button type="button" class="iap-bt iap-sec iap-mini" data-iap="pdf-partilhar" data-p="' + e(r.storage_path) + '">' + ic('partilhar') + 'Partilhar</button><button type="button" class="iap-bt iap-sec iap-mini" data-iap="abrir" data-id="' + r.projeto_id + '">' + ic('seta') + 'Projeto</button></span></li>'; }).join('') + '</ul>' : '<p class="iap-mut">Ainda sem relatórios.</p>') + '</section>');
  }

  /* ---------------- configurações (utilizador e administrador) ---------------- */
  async function vConfig(){
    aCarregar(); var C = M.cfg || {}, c = cliente();
    var corpo = '<section class="iap-card"><h4>A sua utilização</h4><dl class="iap-tot"><dt>Plano</dt><dd>' + e(C.plano || '—') + '</dd><dt>Análises hoje</dt><dd>' + (C.limite_dia == null ? (C.usados_hoje || 0) + ' (sem limite)' : (C.usados_hoje || 0) + ' de ' + C.limite_dia) + '</dd><dt>Fotografias por análise</dt><dd>até ' + (C.max_imagens || 6) + '</dd><dt>Unidades</dt><dd>Métricas (m, m², L, kg)</dd><dt>Moeda</dt><dd>Euro (€)</dd></dl>' +
      '<p class="iap-mut">As fotografias e os projetos ficam guardados de forma privada na sua conta. Pode eliminar um projeto (com as fotografias e relatórios) a qualquer momento em "Meus projetos".</p></section>';
    if (C.dono){
      var cfg = await q(c.from('ia_config').select('*').eq('id', 1).maybeSingle()) || {};
      var desde = new Date(Date.now() - 30 * 864e5).toISOString();
      var uso = await q(c.from('ia_uso').select('acao,fornecedor,modelo,ok,erro,custo_est,ms,created_at,user_id').gte('created_at', desde).order('created_at', {ascending:false}).limit(1000)) || [];
      var an = uso.filter(function(u){ return u.acao === 'analisar'; }), ok = an.filter(function(u){ return u.ok; }), custo = ok.reduce(function(s, u){ return s + (Number(u.custo_est) || 0); }, 0);
      var porF = {}; ok.forEach(function(u){ porF[u.fornecedor] = (porF[u.fornecedor] || 0) + 1; });
      var I = C.integracoes || {}, lim = cfg.limites || {};
      corpo += '<section class="iap-card"><h4>' + ic('defin') + ' Administração da IA Projetos</h4>' +
        '<label class="iap-sw"><input type="checkbox" data-iap-ac="ativo"' + (cfg.ativo ? ' checked' : '') + '><span>Módulo ativo para os clientes</span></label>' +
        '<div class="iap-campos col2"><label>Ordem dos fornecedores de IA<input data-iap-ac="fornecedores" value="' + e((cfg.fornecedores || []).join(', ')) + '"><small>gemini, openai, openrouter (os que não têm chave são ignorados)</small></label><label>Fotografias por análise<input type="number" min="1" max="12" data-iap-ac="max_imagens" value="' + (cfg.max_imagens || 6) + '"></label>' +
        ['gemini','openai','openrouter'].map(function(f){ return '<label>Modelo ' + f + '<input data-iap-acm="' + f + '" value="' + e((cfg.modelos || {})[f] || '') + '"></label>'; }).join('') + '</div>' +
        '<h5>Limite de análises por dia, por plano</h5><div class="iap-campos col3">' + ['teste','bronze','prata','ouro'].map(function(p){ return '<label>' + p.charAt(0).toUpperCase() + p.slice(1) + '<input type="number" min="0" max="500" data-iap-acl="' + p + '" value="' + (lim[p] == null ? '' : lim[p]) + '"></label>'; }).join('') + '</div>' +
        '<p class="iap-mut s">Estes limites só protegem contra abuso e custos; não mudam os planos nem os preços.</p>' +
        '<div class="iap-acoes"><button type="button" class="iap-bt" data-iap="cfg-guardar">' + ic('certo') + 'Guardar configuração</button></div></section>' +
        '<section class="iap-card"><h4>Integrações no servidor</h4><ul class="iap-int">' +
        [['gemini','Google Gemini (visão)','GEMINI_API_KEY'],['openai','OpenAI (visão)','OPENAI_API_KEY'],['openrouter','OpenRouter','OPENROUTER_API_KEY'],['google_places','Google Maps / Places','GOOGLE_MAPS_API_KEY']].map(function(x){ return '<li><span class="iap-ponto ' + (I[x[0]] ? 'on' : '') + '"></span><b>' + x[1] + '</b><small>' + (I[x[0]] ? 'configurado' : 'falta a variável ' + x[2]) + '</small></li>'; }).join('') +
        '<li><span class="iap-ponto on"></span><b>OpenStreetMap (lojas)</b><small>sem chave; usado quando não há Google Places</small></li></ul></section>' +
        '<section class="iap-card"><h4>Utilização nos últimos 30 dias</h4><div class="iap-kpis"><div class="iap-kpi"><b>' + ok.length + '</b><span>Análises concluídas</span></div><div class="iap-kpi"><b>' + (an.length - ok.length) + '</b><span>Análises falhadas</span></div><div class="iap-kpi"><b>' + new Set(an.map(function(u){ return u.user_id; })).size + '</b><span>Utilizadores</span></div><div class="iap-kpi"><b>$' + custo.toFixed(3) + '</b><span>Custo estimado da IA</span></div></div>' +
        '<p class="iap-mut">' + Object.keys(porF).map(function(f){ return e(f) + ': ' + porF[f]; }).join(' · ') + (ok.length ? ' · tempo médio ' + Math.round(ok.reduce(function(s, u){ return s + (u.ms || 0); }, 0) / ok.length / 1000) + ' s' : '') + '</p>' +
        '<h5>Últimos erros</h5>' + (uso.filter(function(u){ return !u.ok; }).slice(0, 8).map(function(u){ return '<p class="iap-err-l"><small>' + horaPt(u.created_at) + ' · ' + e(u.acao) + '</small> ' + e(String(u.erro || '').slice(0, 220)) + '</p>'; }).join('') || '<p class="iap-mut">Sem erros.</p>') + '</section>';
    }
    pinta(corpo);
  }

  /* ---------------- ações ---------------- */
  async function acao(b, ev){
    var a = b.dataset.iap, c = cliente();
    if (a === 'ir'){ M.vista = b.dataset.v; if (['analise','plano','materiais','calc'].indexOf(M.vista) < 0) M.comp = null; return abrir(); }
    if (a === 'recarregar'){ M.cfg = null; return abrir(); }
    if (a === 'abrir'){ M.pid = b.dataset.id; M.vista = 'proj'; M.sub = 'diag'; M.comp = null; return abrir(); }
    if (a === 'sub'){ M.sub = b.dataset.s; return vProjeto(); }
    if (a === 'passo'){ M.novo.passo = Number(b.dataset.p); return vNovo(); }
    if (a === 'tipo'){ M.novo.tipo = b.dataset.t; return vNovo(); }
    if (a === 'foto-x'){ var f = M.novo.fotos.splice(Number(b.dataset.i), 1)[0]; if (f && f.url) URL.revokeObjectURL(f.url); return vNovo(); }
    if (a === 'analisar-novo') return analisarNovo();
    if (a === 'retry-novo'){ return analisarNovo(); }
    var P = M.pid ? M.cache[M.pid] : null;
    if (a === 'reanalisar' && P){
      var extra = (document.querySelector('[data-iap-n="reobs"]') || {}).value || '';
      var st = {fotos:'ok', fotos_t: P.imgs.length + ' fotografia(s) do projeto', ia:'vai'};
      try{ await correrAnalise(P.p.id, P.imgs.slice(-((M.cfg && M.cfg.max_imagens) || 6)).map(function(i){ return i.id; }), P.p.tipo, (P.p.dados || {}).respostas || {}, [P.p.descricao, extra].filter(Boolean).join('\n'), st); }
      catch(x){ st.ia = 'erro'; pintaAnalise(st, erroBox(x.message + ' As fotografias e os dados do projeto continuam guardados.', 'reanalisar')); }
      return;
    }
    if (a === 'editar' && P) return editarProjeto(P);
    if (a === 'arquivar' && P){ await q(c.from('ia_projetos').update({estado: P.p.estado === 'arquivado' ? 'em_preparacao' : 'arquivado'}).eq('id', P.p.id)); delete M.cache[P.p.id]; await carregarProjetos(); return vProjeto(); }
    if (a === 'duplicar' && P) return duplicar(P);
    if (a === 'eliminar' && P) return eliminar(P);
    if (a === 'mat-x' && P){ if (!confirm('Retirar este produto da lista?')) return; await q(c.from('ia_materiais').delete().eq('id', b.dataset.id)); P.mats = P.mats.filter(function(m){ return m.id !== b.dataset.id; }); return vProjeto(); }
    if (a === 'mat-novo' && P){
      var g = function(k){ return (document.querySelector('[data-iap-nm="' + k + '"]') || {}).value || ''; };
      if (!g('nome').trim()) return avisar('Escreva o nome do produto.');
      var nm = await q(c.from('ia_materiais').insert({projeto_id: P.p.id, diagnostico_id: P.diags[0] ? P.diags[0].id : null, nome: g('nome').trim().slice(0, 200), etapa: g('etapa'), unidade: g('unidade') || 'un', categoria: 'Acrescentado', origem_preco: 'indisponivel', ordem: 999}).select().single());
      P.mats.push(nm); return vProjeto();
    }
    if (a === 'cw-mais' && P){ var cc = calcBase(P); cc.paredes.push({nome: 'Superfície ' + (cc.paredes.length + 1), comp: '', alt: '', area: '', aberturas: ''}); P.p.dados = Object.assign({}, P.p.dados, {calc: cc}); return vProjeto(); }
    if (a === 'cw-x' && P){ var c2 = calcBase(P); c2.paredes.splice(Number(b.dataset.i), 1); P.p.dados = Object.assign({}, P.p.dados, {calc: c2}); return vProjeto(); }
    if (a === 'calc-guardar' && P){ await guardarDados(P, {calc: calcBase(P)}); var n = await aplicarQuantidades(P, false); avisar('Calculadora guardada' + (n ? ' · ' + n + ' quantidade(s) aplicada(s) aos materiais' : '')); return vProjeto(); }
    if (a === 'oa-mais' && P){ var o = Object.assign({adicionais: []}, (P.p.dados || {}).orc); o.adicionais = (o.adicionais || []).concat([{desc: '', valor: ''}]); P.p.dados = Object.assign({}, P.p.dados, {orc: o}); return vProjeto(); }
    if (a === 'oa-x' && P){ var o2 = Object.assign({adicionais: []}, (P.p.dados || {}).orc); o2.adicionais.splice(Number(b.dataset.i), 1); P.p.dados = Object.assign({}, P.p.dados, {orc: o2}); return vProjeto(); }
    if (a === 'orc-guardar' && P){ await guardarDados(P, {orc: (P.p.dados || {}).orc || {}}); for (var m of matsAtuais(P)) await q(c.from('ia_materiais').update({preco_unitario: m.preco_unitario, origem_preco: m.origem_preco, quantidade: m.quantidade}).eq('id', m.id)); avisar('Orçamento guardado.'); return vProjeto(); }
    if (a === 'orc-obra' && P) return lancarNaObra(P);
    if (a === 'lojas-gps') return procurarLojas(true);
    if (a === 'lojas-local') return procurarLojas(false);
    if (a === 'pdf' && P) return gerarPDF(P);
    if (a === 'pdf-abrir') return abrirPDF(b.dataset.p, false);
    if (a === 'pdf-partilhar') return abrirPDF(b.dataset.p, true);
    if (a === 'cfg-guardar') return guardarConfig();
  }
  async function editarProjeto(P){
    var p = P.p, r = el(); if (!r) return;
    var box = document.createElement('div'); box.className = 'iap-modal';
    box.innerHTML = '<div class="iap-modal-c" role="dialog" aria-modal="true" aria-label="Editar projeto"><h4>Editar projeto</h4><div class="iap-campos"><label>Nome<input data-ed="nome" value="' + e(p.nome) + '" maxlength="120"></label><label>Tipo<select data-ed="tipo">' + TIPOS.map(function(t){ return '<option' + (p.tipo === t ? ' selected' : '') + '>' + e(t) + '</option>'; }).join('') + '</select></label>' +
      '<label>Estado<select data-ed="estado">' + Object.keys(EST).map(function(k){ return '<option value="' + k + '"' + (p.estado === k ? ' selected' : '') + '>' + EST[k] + '</option>'; }).join('') + '</select></label><label>Cliente<input data-ed="cliente" value="' + e(p.cliente || '') + '" maxlength="160"></label>' +
      '<label>Obra<select data-ed="obra_id"><option value="">Sem obra</option>' + obrasApp().map(function(o){ return '<option value="' + e(o.id) + '"' + (p.obra_id === o.id ? ' selected' : '') + '>' + e(o.nome) + '</option>'; }).join('') + '</select></label><label>Descrição / observações<textarea data-ed="descricao" rows="3" maxlength="4000">' + e(p.descricao || '') + '</textarea></label></div>' +
      '<div class="iap-acoes"><button type="button" class="iap-bt iap-sec" data-ed-x>Cancelar</button><button type="button" class="iap-bt" data-ed-ok>Guardar</button></div></div>';
    document.body.appendChild(box);
    box.addEventListener('click', async function(ev){
      if (ev.target === box || ev.target.closest('[data-ed-x]')) return box.remove();
      if (ev.target.closest('[data-ed-ok]')){
        var v = {}; box.querySelectorAll('[data-ed]').forEach(function(i){ v[i.dataset.ed] = i.value.trim() || null; });
        if (!v.nome) return avisar('O projeto precisa de um nome.');
        try{ P.p = await q(cliente().from('ia_projetos').update(v).eq('id', p.id).select().single()); box.remove(); await carregarProjetos(); vProjeto(); }catch(x){ avisar('Não foi possível guardar: ' + x.message); }
      }
    });
  }
  async function duplicar(P){
    if (!confirm('Duplicar "' + P.p.nome + '"? As fotografias e os materiais são copiados; os diagnósticos não.')) return;
    var c = cliente(), s = await sessao();
    try{
      var np = await q(c.from('ia_projetos').insert({nome: (P.p.nome + ' (cópia)').slice(0, 120), tipo: P.p.tipo, estado: 'novo', cliente: P.p.cliente, obra_id: P.p.obra_id, descricao: P.p.descricao, dados: P.p.dados}).select().single());
      for (var im of P.imgs){ var novo = s.user.id + '/' + np.id + '/' + im.storage_path.split('/').pop(); var cp = await c.storage.from(BUCKET).copy(im.storage_path, novo); if (!cp.error) await q(c.from('ia_imagens').insert({projeto_id: np.id, storage_path: novo, tipo: im.tipo, descricao: im.descricao, largura: im.largura, altura: im.altura, tamanho: im.tamanho})); }
      var ms = matsAtuais(P); if (ms.length) await q(c.from('ia_materiais').insert(ms.map(function(m){ return {projeto_id: np.id, etapa: m.etapa, categoria: m.categoria, nome: m.nome, finalidade: m.finalidade, superficie: m.superficie, quantidade: m.quantidade, unidade: m.unidade, rendimento: m.rendimento, preco_unitario: m.preco_unitario, origem_preco: m.origem_preco, observacoes: m.observacoes, alternativas: m.alternativas, ordem: m.ordem}; })));
      avisar('Projeto duplicado.'); await carregarProjetos(); M.pid = np.id; M.sub = 'diag'; vProjeto();
    }catch(x){ avisar('Não foi possível duplicar: ' + x.message); }
  }
  async function eliminar(P){
    if (!confirm('Eliminar o projeto "' + P.p.nome + '" com as fotografias, diagnósticos e relatórios? Esta ação não pode ser desfeita.')) return;
    var c = cliente();
    try{
      var caminhos = P.imgs.map(function(i){ return i.storage_path; }).concat(P.rels.map(function(r){ return r.storage_path; }));
      if (caminhos.length) await c.storage.from(BUCKET).remove(caminhos);
      await q(c.from('ia_projetos').delete().eq('id', P.p.id));
      delete M.cache[P.p.id]; M.pid = null; avisar('Projeto eliminado.'); M.vista = 'projetos'; abrir();
    }catch(x){ avisar('Não foi possível eliminar: ' + x.message); }
  }
  async function lancarNaObra(P){
    var ob = obrasApp().find(function(o){ return o.id === P.p.obra_id; }); if (!ob) return avisar('Associe primeiro o projeto a uma obra.');
    var tot = matsAtuais(P).reduce(function(s, m){ return s + (m.preco_unitario != null && m.quantidade != null && m.origem_preco !== 'indisponivel' ? num(m.quantidade) * num(m.preco_unitario) : 0); }, 0);
    if (!(tot > 0)) return avisar('Sem materiais com preço e quantidade.');
    if (!confirm('Lançar ' + moeda(tot) + ' como saída "Materiais de construção" no Financeiro, ligada à obra "' + ob.nome + '"?\n\nSó entram os materiais com preço e quantidade.')) return;
    try{
      S.mov = S.mov || []; S.mov.push({id: uid(), tipo: 'saida', cat: 'obra', valor: Math.round(tot * 100) / 100, data: (typeof hojeISO === 'function' ? hojeISO() : new Date().toISOString().slice(0, 10)), desc: ('Materiais · IA Projetos · ' + P.p.nome).slice(0, 140), obra: ob.id, t: Date.now()});
      if (typeof save === 'function') save();
      await guardarDados(P, {lancado_obra: {valor: tot, em: new Date().toISOString()}});
      avisar('Lançado no Financeiro da obra ' + ob.nome + '.');
    }catch(x){ avisar('Não foi possível lançar: ' + x.message); }
  }
  async function guardarConfig(){
    var g = function(s){ return document.querySelector(s); };
    var limites = {}; document.querySelectorAll('[data-iap-acl]').forEach(function(i){ if (i.value !== '') limites[i.dataset.iapAcl] = Math.max(0, Math.round(num(i.value))); });
    var modelos = {}; document.querySelectorAll('[data-iap-acm]').forEach(function(i){ if (i.value.trim()) modelos[i.dataset.iapAcm] = i.value.trim(); });
    var forn = (g('[data-iap-ac="fornecedores"]').value || '').split(',').map(function(s){ return s.trim().toLowerCase(); }).filter(function(s){ return ['gemini','openai','openrouter'].indexOf(s) >= 0; });
    try{
      await q(cliente().from('ia_config').update({ativo: g('[data-iap-ac="ativo"]').checked, fornecedores: forn.length ? forn : ['gemini'], modelos: modelos, limites: limites, max_imagens: Math.max(1, Math.min(12, Math.round(num(g('[data-iap-ac="max_imagens"]').value) || 6))), atualizado_em: new Date().toISOString()}).eq('id', 1));
      M.cfg = null; avisar('Configuração guardada.'); M.cfg = await chamar('estado').catch(function(){ return null; }); vConfig();
    }catch(x){ avisar('Não foi possível guardar: ' + x.message); }
  }

  /* ---------------- eventos (delegação) ---------------- */
  document.addEventListener('click', function(ev){
    var b = ev.target.closest('[data-iap]'); if (!b || !b.closest('#iap')) return;
    ev.preventDefault(); if (b.disabled) return;
    acao(b, ev).catch(function(x){ console.error(x); avisar(x.message || 'Erro'); });
  });
  document.addEventListener('change', async function(ev){
    var t = ev.target; if (!t.closest || !t.closest('#iap')) return;
    if (t.matches('[data-iap-foto]')){
      var max = (M.cfg && M.cfg.max_imagens) || 6, fs = Array.from(t.files || []);
      for (var f of fs){ if (M.novo.fotos.length >= max){ avisar('Máximo de ' + max + ' fotografias por análise.'); break; } if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic)$/i.test(f.name)) continue; try{ var c = await comprimir(f); M.novo.fotos.push(Object.assign(c, {tipo: 'parede', desc: ''})); }catch(x){ avisar('Não foi possível ler a fotografia ' + f.name + '.'); } }
      t.value = ''; return vNovo();
    }
    if (t.matches('[data-iap-mais]')){
      var P = M.cache[M.pid], s = await sessao(); if (!P || !s) return;
      var cc = cliente();
      for (var f2 of Array.from(t.files || []).slice(0, 6)){ try{ var c2 = await comprimir(f2); var cam = s.user.id + '/' + P.p.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg'; var up = await cc.storage.from(BUCKET).upload(cam, c2.blob, {contentType:'image/jpeg'}); if (up.error) throw up.error; await q(cc.from('ia_imagens').insert({projeto_id: P.p.id, storage_path: cam, tipo: 'pormenor', largura: c2.w, altura: c2.h, tamanho: c2.blob.size})); }catch(x){ avisar('Não foi possível enviar ' + f2.name + ': ' + x.message); } }
      delete M.cache[P.p.id]; return vProjeto();
    }
    if (t.matches('[data-iap-ft]')){ M.novo.fotos[Number(t.dataset.iapFt)].tipo = t.value; return; }
    if (t.matches('[data-iap-sel]')){ M.pid = t.value; M.comp = null; return vProjeto(); }
    if (t.matches('[data-iap-f]')){ M.filtro[t.dataset.iapF] = t.value; return vProjetos(); }
    if (t.matches('[data-iap-l]')){ M.lojas = M.lojas || {tipo:'todas', raio:10, local:''}; M.lojas[t.dataset.iapL] = t.value; return; }
    if (t.matches('[data-iap-cmp]')){ M.comp = M.comp || []; var id = t.dataset.iapCmp; if (t.checked){ M.comp.push(id); if (M.comp.length > 2) M.comp.shift(); } else M.comp = M.comp.filter(function(x){ return x !== id; }); return vProjeto(); }
    var Pc = M.pid ? M.cache[M.pid] : null; if (!Pc) return;
    if (t.matches('[data-iap-mq]')){ var m = Pc.mats.find(function(x){ return x.id === t.dataset.iapMq; }); var v = t.value === '' ? null : Math.max(0, num(t.value)); try{ await q(cliente().from('ia_materiais').update({quantidade: v}).eq('id', m.id)); m.quantidade = v; }catch(x){ avisar(x.message); } return; }
    if (t.matches('[data-iap-cw]')){ var cb = calcBase(Pc); cb.paredes[Number(t.dataset.iapCw)][t.dataset.k] = t.dataset.k === 'nome' ? t.value : (t.value === '' ? '' : num(t.value)); Pc.p.dados = Object.assign({}, Pc.p.dados, {calc: cb}); return vProjeto(); }
    if (t.matches('[data-iap-cp]')){ var cb2 = calcBase(Pc); cb2[t.dataset.iapCp] = num(t.value); Pc.p.dados = Object.assign({}, Pc.p.dados, {calc: cb2}); return vProjeto(); }
    if (t.matches('[data-iap-pp]')){ var mp = Pc.mats.find(function(x){ return x.id === t.dataset.iapPp; }); mp.preco_unitario = t.value === '' ? null : Math.max(0, num(t.value)); if (mp.preco_unitario != null && mp.origem_preco === 'indisponivel') mp.origem_preco = 'utilizador'; return vProjeto(); }
    if (t.matches('[data-iap-po]')){ var mo = Pc.mats.find(function(x){ return x.id === t.dataset.iapPo; }); mo.origem_preco = t.value; return vProjeto(); }
    if (t.matches('[data-iap-o]')){ var o = Object.assign({adicionais: []}, (Pc.p.dados || {}).orc); o[t.dataset.iapO] = num(t.value); Pc.p.dados = Object.assign({}, Pc.p.dados, {orc: o}); return vProjeto(); }
    if (t.matches('[data-iap-oa]')){ var o2 = Object.assign({adicionais: []}, (Pc.p.dados || {}).orc); o2.adicionais[Number(t.dataset.iapOa)][t.dataset.k] = t.dataset.k === 'valor' ? num(t.value) : t.value; Pc.p.dados = Object.assign({}, Pc.p.dados, {orc: o2}); return vProjeto(); }
  });
  document.addEventListener('input', function(ev){
    var t = ev.target; if (!t.closest || !t.closest('#iap') || !M.novo) return;
    if (t.matches('[data-iap-n]')){ if (t.dataset.iapN !== 'reobs') M.novo[t.dataset.iapN] = t.value; }
    else if (t.matches('[data-iap-r]')) M.novo.resp[t.dataset.iapR] = t.value;
    else if (t.matches('[data-iap-fd]')) M.novo.fotos[Number(t.dataset.iapFd)].desc = t.value;
  });
  document.addEventListener('change', function(ev){ var t = ev.target; if (t.closest && t.closest('#iap') && M.novo && (t.matches('[data-iap-n="obra"]') || t.matches('[data-iap-r]'))){ if (t.dataset.iapN) M.novo[t.dataset.iapN] = t.value; else M.novo.resp[t.dataset.iapR] = t.value; } });

  window.IAP = {abrir: abrir, _estado: M, _calcular: calcular};
})();
