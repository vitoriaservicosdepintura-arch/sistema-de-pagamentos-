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
  var FOTO_T = [['parede','Parede'],['teto','Teto'],['divisao','Divisão'],['fachada','Fachada'],['casa','Casa inteira'],['pormenor','Pormenor']];
  var ETAPA_N = {protecao:'Proteção', limpeza:'Limpeza e preparação', reparacao:'Reparação', tratamento:'Tratamento', primario:'Primário', pintura:'Pintura', ferramentas:'Ferramentas e acessórios'};
  var GRAV = {baixa:'Baixa', media:'Média', alta:'Alta'};

  // estado do módulo (memória da página)
  var M = {vista:'novo', pid:null, cfg:null, proj:[], cache:{}, novo:null, lojas:null, iniciado:false, prod:{}};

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
    ['materiais','Materiais','balde'], ['lojas','Onde comprar','mapa'], ['relat','Relatório','doc']
  ];
  function moldura(corpo){
    var nav = NAV.map(function(n){ return '<button type="button" class="iap-nv' + (M.vista === n[0] ? ' on' : '') + '" data-iap="ir" data-v="' + n[0] + '">' + ic(n[2]) + '<span>' + n[1] + '</span></button>'; }).join('');
    return '<div class="iap"><div class="iap-cab"><div class="iap-tit">' + ic('ia', 'grande') + '<div><h2>IA Projetos</h2><p>Fotografe o imóvel, descreva o trabalho e receba a análise, o plano, os materiais e onde comprar</p></div></div>' +
      (M.cfg && M.cfg.limite_dia != null ? '<span class="iap-quota" title="Análises por dia no seu plano">' + M.cfg.usados_hoje + ' / ' + M.cfg.limite_dia + ' análises hoje</span>' : '') +
      '</div><nav class="iap-nav" aria-label="IA Projetos">' + nav + '</nav><div class="iap-corpo">' + corpo + '</div></div>';
  }
  // redesenha o módulo; tira primeiro o foco de um campo (o "blur" dispararia outro "change" a meio da troca)
  var aPintar = false;
  function pinta(corpo){ var r = el(); if (!r || aPintar) return; aPintar = true;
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
      if (!M.iniciado){ M.iniciado = true; await carregarProjetos(); if (!vista && M.proj.length){ M.pid = M.proj[0].id; M.vista = 'analise'; } }
      if (M.vista === 'novo') return vNovo();
      return await vProjeto();
    }catch(x){ console.error('IA Projetos', x); pinta(erroBox('Não foi possível carregar: ' + (x.message || x), 'recarregar')); }
  }

  /* ---------------- 1. Nova análise: fotografias + descrição do trabalho ---------------- */
  function obrasApp(){ try{ return (S.obras || []).map(function(o){ return {id: o.id, nome: o.nome || 'Obra', cliente: o.cliente || '', estado: o.estado}; }); }catch(x){ return []; } }
  function vNovo(){
    if (!M.novo) M.novo = {fotos:[], desc:'', nome:'', obra:''};
    var N = M.novo, max = (M.cfg && M.cfg.max_imagens) || 6, semIA = M.cfg && M.cfg.fornecedores && !M.cfg.fornecedores.length;
    pinta('<section class="iap-card"><h4>' + ic('camara') + ' Fotografias do imóvel</h4>' +
      '<p class="iap-mut">Tire ou escolha até ' + max + ' fotografias: uma parede, uma divisão, a fachada ou a casa inteira. Com boa luz e de frente, a análise fica melhor.</p>' +
      '<div class="iap-fotobts"><label class="iap-fotobt iap-fb-cam">' + ic('camara') + '<b>Tirar fotografia</b><small>Abre a câmara</small><input type="file" accept="image/*" capture="environment" data-iap-foto hidden></label>' +
      '<label class="iap-fotobt iap-fb-gal">' + ic('galeria') + '<b>Escolher da galeria</b><small>Uma ou várias fotos</small><input type="file" accept="image/*" multiple data-iap-foto hidden></label></div>' +
      (N.fotos.length ? '<div class="iap-fotos">' + N.fotos.map(function(f, i){ return '<figure class="iap-foto"><img src="' + f.url + '" alt="Fotografia ' + (i + 1) + '"><button type="button" class="iap-x" data-iap="foto-x" data-i="' + i + '" aria-label="Retirar fotografia">' + ic('fechar') + '</button>' +
        '<select data-iap-ft="' + i + '" aria-label="O que mostra a fotografia ' + (i + 1) + '">' + FOTO_T.map(function(t){ return '<option value="' + t[0] + '"' + (f.tipo === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></figure>'; }).join('') + '</div>' : '') +
      '</section>' +
      '<section class="iap-card"><h4>' + ic('lapis') + ' O que vai ser feito no imóvel</h4>' +
      '<label class="iap-larga">Descrição breve do trabalho<textarea data-iap-n="desc" rows="4" maxlength="1500" placeholder="Ex.: Pintar a fachada de branco e as janelas de cinzento, reparar as fissuras e tratar a humidade junto ao chão.">' + e(N.desc) + '</textarea></label>' +
      '<p class="iap-mut s">A IA analisa as fotografias e também esta descrição: diz se o trabalho é adequado ao que vê, o que tem de ser feito antes e os cuidados a ter.</p>' +
      '<div class="iap-campos col2"><label>Nome (opcional)<input data-iap-n="nome" value="' + e(N.nome) + '" placeholder="Ex.: Moradia Rua das Flores" maxlength="120"></label>' +
      '<label>Associar a uma obra (opcional)<select data-iap-n="obra"><option value="">Sem obra</option>' + obrasApp().filter(function(o){ return o.estado !== 'concluida' || o.id === N.obra; }).map(function(o){ return '<option value="' + e(o.id) + '"' + (N.obra === o.id ? ' selected' : '') + '>' + e(o.nome) + (o.cliente ? ' · ' + e(o.cliente) : '') + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="iap-pe"><span class="iap-mut">' + N.fotos.length + ' de ' + max + ' fotografias</span><button type="button" class="iap-bt" data-iap="analisar-novo"' + (N.fotos.length && !semIA ? '' : ' disabled') + '>' + ic('ia') + 'Analisar com IA</button></div></section>' + avisoCfg());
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
        var p = await q(c.from('ia_projetos').insert({nome: nome, estado: 'em_analise', obra_id: N.obra || null, descricao: N.desc || null, dados: {}}).select().single());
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
    M.pid = pid; M.vista = 'analise';
    setTimeout(function(){ abrir(); }, 600);
  }

  /* ---------------- página da análise (as 5 secções seguintes) ---------------- */
  async function vProjeto(){
    if (!M.pid){ if (!M.proj.length) await carregarProjetos(); if (M.proj.length) M.pid = M.proj[0].id; }
    if (!M.pid && M.vista === 'lojas'){ pinta('<div class="iap-sub">' + painelLojas(null) + '</div>'); return; }
    if (!M.pid){ pinta('<div class="iap-vazio">' + ic('camara', 'grande') + '<p>Ainda não tem análises. Fotografe o imóvel e descreva o trabalho.</p><button type="button" class="iap-bt" data-iap="ir" data-v="novo">' + ic('camara') + 'Nova análise</button></div>'); return; }
    aCarregar('A abrir a análise…');
    var P = await carregarProjeto(M.pid);
    var p = P.p, ob = obrasApp().find(function(o){ return o.id === p.obra_id; });
    var seletor = '<label class="iap-sel-l">Análise<select class="iap-proj-sel" data-iap-sel>' + (M.proj.length ? M.proj : [p]).map(function(x){ return '<option value="' + x.id + '"' + (x.id === p.id ? ' selected' : '') + '>' + e(x.nome) + ' · ' + dataPt(x.created_at) + '</option>'; }).join('') + '</select></label>';
    var cab = '<section class="iap-card iap-pcab"><div class="iap-pcab-t">' + seletor + (ob ? '<div class="iap-tags"><span class="iap-tag">Obra: ' + e(ob.nome) + '</span></div>' : '') + '</div>' +
      '<div class="iap-pcab-a"><button type="button" class="iap-bt iap-sec iap-mini" data-iap="editar">' + ic('lapis') + 'Editar</button><button type="button" class="iap-bt iap-sec iap-mini iap-perigo" data-iap="eliminar">' + ic('lixo') + 'Eliminar</button></div></section>';
    var corpo = M.vista === 'plano' ? sPlano(P) : M.vista === 'materiais' ? sMat(P) : M.vista === 'lojas' ? painelLojas(P) : M.vista === 'relat' ? sRel(P) : sDiag(P);
    pinta(cab + '<div class="iap-sub">' + corpo + '</div>');
  }
  function semDiag(P){
    return '<div class="iap-vazio">' + ic('ia', 'grande') + '<p>Esta análise ainda não foi feita pela IA.</p>' + (P.imgs.length ? '<button type="button" class="iap-bt" data-iap="reanalisar">' + ic('ia') + 'Analisar as ' + P.imgs.length + ' fotografias</button>' : '<button type="button" class="iap-bt" data-iap="ir" data-v="novo">' + ic('camara') + 'Nova análise</button>') + '</div>';
  }
  function barra(v){ var x = Math.round((Number(v) || 0) * 100); return '<span class="iap-conf" title="Grau de confiança"><i style="width:' + x + '%"></i></span><small>' + x + '%</small>'; }
  function galeria(P){ return P.imgs.length ? '<div class="iap-gal">' + P.imgs.map(function(im, i){ var u = P.urls[im.storage_path]; return '<figure>' + (u ? '<a href="' + u + '" target="_blank" rel="noopener"><img src="' + u + '" alt="Fotografia ' + (i + 1) + '" loading="lazy"></a>' : '<div class="iap-semimg">sem pré-visualização</div>') + '<figcaption>' + (i + 1) + ' · ' + e((FOTO_T.find(function(t){ return t[0] === im.tipo; }) || [0, im.tipo || 'Fotografia'])[1]) + '</figcaption></figure>'; }).join('') + '</div>' : ''; }
  var ADEQ = {adequado:['Adequado','ok'], adequado_com_condicoes:['Adequado com condições','cond'], nao_recomendado:['Não recomendado assim','nao'], sem_descricao:['Trabalho proposto pela IA','cond']};

  function sDiag(P){
    var d = P.diags[0]; if (!d) return galeria(P) + semDiag(P);
    var R = d.resultado || {}, su = R.superficie || {}, T = R.analise_trabalho || {};
    var probs = (R.problemas_visiveis || []).map(function(x){ return '<li><span class="iap-grav g-' + x.gravidade + '">' + (GRAV[x.gravidade] || x.gravidade) + '</span><div><b>' + e(x.problema) + '</b>' + (x.imagem ? ' <small>(foto ' + x.imagem + ')</small>' : '') + '<p>' + e(x.descricao) + (x.localizacao ? ' <small>· ' + e(x.localizacao) + '</small>' : '') + '</p></div></li>'; }).join('');
    var hips = (R.hipoteses || []).map(function(h){ return '<li><div class="iap-hip-t"><b>' + e(h.hipotese) + '</b>' + barra(h.confianca) + '</div><p>' + e(h.fundamento) + '</p>' + (h.como_confirmar ? '<p class="iap-mut"><b>Como confirmar:</b> ' + e(h.como_confirmar) + '</p>' : '') + '</li>'; }).join('');
    var lst = function(t, a){ return a && a.length ? '<h5>' + t + '</h5><ul class="iap-pontos">' + a.map(function(x){ return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' : ''; };
    var insp = R.inspecao_presencial || {}, ad = ADEQ[T.adequacao] || ADEQ.sem_descricao;
    return galeria(P) +
      '<section class="iap-card"><div class="iap-res-cab"><h4>Resumo da análise</h4><span class="iap-mut">' + horaPt(d.created_at) + '</span></div>' +
      '<div class="iap-sup"><span><small>Superfície</small><b>' + e(su.tipo) + '</b></span><span><small>Material provável</small><b>' + e(su.material_provavel) + '</b></span><span><small>Local</small><b>' + e(su.interior_exterior) + '</b></span><span><small>Estado aparente</small><b>' + e(String(su.estado_geral || '').replace('_', ' ')) + '</b></span><span><small>Confiança</small><b>' + pct(R.confianca_geral) + '</b></span></div>' +
      '<p class="iap-resumo">' + e(R.resumo) + '</p></section>' +
      '<section class="iap-card iap-trab"><div class="iap-res-cab"><h4>Trabalho a fazer no imóvel</h4><span class="iap-adeq a-' + ad[1] + '">' + ad[0] + '</span></div>' +
      (P.p.descricao ? '<p class="iap-desc"><small>O que descreveu</small>' + e(P.p.descricao) + '</p>' : '') +
      (T.entendimento ? '<p><b>A IA entendeu:</b> ' + e(T.entendimento) + '</p>' : '') + (T.avaliacao ? '<p>' + e(T.avaliacao) + '</p>' : '') +
      lst('Fazer antes', T.trabalhos_previos) + lst('Pontos de atenção', T.pontos_atencao) + lst('Sugestões', T.sugestoes) + '</section>' +
      (insp.recomendada ? '<div class="iap-alerta">' + ic('aviso') + '<div><b>Inspeção presencial recomendada</b><p>' + e(insp.motivo) + '</p></div></div>' : '') +
      ((R.avisos_seguranca || []).length ? '<div class="iap-alerta suave">' + ic('aviso') + '<div><b>Avisos técnicos e de segurança</b><ul>' + R.avisos_seguranca.map(function(x){ return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div></div>' : '') +
      '<div class="iap-2col"><section class="iap-card"><h4>Problemas visíveis</h4>' + (probs ? '<ul class="iap-probs">' + probs + '</ul>' : '<p class="iap-mut">Nenhum problema visível identificado.</p>') + '</section>' +
      '<section class="iap-card"><h4>Causas possíveis e confiança</h4>' + (hips ? '<ul class="iap-hips">' + hips + '</ul>' : '<p class="iap-mut">Sem hipóteses.</p>') + '</section></div>' +
      ((R.informacao_a_confirmar || []).length || (R.perguntas || []).length || (R.fotografias_adicionais || []).length ? '<section class="iap-card"><h4>A confirmar</h4>' + lst('Informação em falta', R.informacao_a_confirmar) + lst('Perguntas da IA', R.perguntas) + lst('Fotografias que ajudariam', R.fotografias_adicionais) + '</section>' : '') +
      '<section class="iap-card"><h4>Analisar de novo</h4><label class="iap-larga">Respostas ou mais pormenores sobre o trabalho<textarea data-iap-n="reobs" rows="3" maxlength="1500" placeholder="Responda às perguntas ou acrescente informação…"></textarea></label><div class="iap-acoes"><label class="iap-bt iap-sec">' + ic('camara') + 'Juntar fotografias<input type="file" accept="image/*" multiple data-iap-mais hidden></label><button type="button" class="iap-bt" data-iap="reanalisar">' + ic('ia') + 'Analisar de novo</button></div></section>' +
      '<p class="iap-nota">A IA Projetos é uma ferramenta de apoio técnico: não substitui uma inspeção presencial. Uma fotografia não permite identificar com certeza problemas ocultos nem a origem de humidades.</p>';
  }
  function sPlano(P){
    var d = P.diags[0]; if (!d) return semDiag(P);
    var R = d.resultado || {}, pl = R.plano || {}, pr = pl.primario || {}, pi = pl.pintura || {}, T = R.analise_trabalho || {};
    var passos = function(a){ return a && a.length ? '<ol class="iap-ol">' + a.map(function(x){ return '<li><b>' + e(x.passo) + '</b>' + (x.detalhe ? '<p>' + e(x.detalhe) + '</p>' : '') + '</li>'; }).join('') + '</ol>' : '<p class="iap-mut">Sem passos indicados.</p>'; };
    return ((T.trabalhos_previos || []).length ? '<section class="iap-card"><h4>1. Antes de começar</h4><ol class="iap-ol">' + T.trabalhos_previos.map(function(x){ return '<li><b>' + e(x) + '</b></li>'; }).join('') + '</ol></section>' : '') +
      '<section class="iap-card"><h4>2. Preparação da superfície</h4>' + passos(pl.preparacao) + '</section>' +
      '<section class="iap-card"><h4>3. Tratamento</h4>' + passos(pl.tratamento) + '</section>' +
      '<section class="iap-card"><h4>4. Primário</h4><p><b>' + (pr.necessario ? 'Necessário' : 'Não indicado como necessário') + '</b>' + (pr.tipo ? ': ' + e(pr.tipo) : '') + '</p>' + (pr.motivo ? '<p>' + e(pr.motivo) + '</p>' : '') + (pr.condicoes ? '<p class="iap-mut"><b>Condições:</b> ' + e(pr.condicoes) + '</p>' : '') + '</section>' +
      '<section class="iap-card"><h4>5. Pintura e acabamento</h4><div class="iap-sup"><span><small>Tipo de tinta</small><b>' + e(pi.tipo_tinta) + '</b></span><span><small>Acabamento</small><b>' + e(pi.acabamento) + '</b></span><span><small>Demãos estimadas</small><b>' + (pi.demaos || '—') + '</b></span></div>' +
      '<p><b>Secagem:</b> ' + e(pi.secagem) + '</p>' + (pi.condicoes ? '<p><b>Condições de aplicação:</b> ' + e(pi.condicoes) + '</p>' : '') + ((pi.ferramentas || []).length ? '<p><b>Ferramentas:</b> ' + pi.ferramentas.map(e).join(', ') + '</p>' : '') + '</section>' +
      '<section class="iap-card"><h4>6. Resultado esperado</h4><p>' + e(pl.resultado_esperado || '—') + '</p></section>' +
      '<p class="iap-nota">Respeite sempre as fichas técnicas e de segurança dos fabricantes e as condições reais do suporte.</p>';
  }
  var ORDEM_ETAPAS = ['protecao','limpeza','reparacao','tratamento','primario','pintura','ferramentas'];
  var LOJA_DE = {pintura:'tintas', primario:'tintas', tratamento:'tintas', ferramentas:'ferramentas', protecao:'construcao', limpeza:'construcao', reparacao:'construcao'};
  function sMat(P){
    var mats = matsAtuais(P); if (!P.diags[0] && !mats.length) return semDiag(P);
    var grupos = {};
    mats.forEach(function(m){ (grupos[m.etapa || 'ferramentas'] = grupos[m.etapa || 'ferramentas'] || []).push(m); });
    setTimeout(function(){ carregarProdutos(P); }, 0);
    return '<p class="iap-mut">Materiais escolhidos pela IA para toda a análise. Em cada um vê produtos reais à venda em Portugal, de várias marcas, e pode procurar onde comprar perto de si. Confirme sempre a compatibilidade com o suporte na ficha técnica.</p>' + avisoProdutos(P) +
      ORDEM_ETAPAS.filter(function(k){ return grupos[k]; }).map(function(k){ return '<section class="iap-card"><div class="iap-res-cab"><h4>' + ETAPA_N[k] + '</h4><button type="button" class="iap-bt iap-sec iap-mini" data-iap="comprar" data-t="' + LOJA_DE[k] + '">' + ic('mapa') + 'Onde comprar</button></div><div class="iap-mats">' + grupos[k].map(cartaoMat).join('') + '</div></section>'; }).join('') +
      '<section class="iap-card"><h4>Acrescentar produto</h4><div class="iap-campos col3"><label>Nome<input data-iap-nm="nome" maxlength="200" placeholder="Ex.: fita de pintor 48 mm"></label><label>Etapa<select data-iap-nm="etapa">' + ORDEM_ETAPAS.map(function(k){ return '<option value="' + k + '">' + ETAPA_N[k] + '</option>'; }).join('') + '</select></label><label>Unidade<input data-iap-nm="unidade" value="un" maxlength="20"></label></div><div class="iap-acoes"><button type="button" class="iap-bt iap-sec" data-iap="mat-novo">' + ic('mais') + 'Acrescentar</button></div></section>';
  }
  function cartaoMat(m){
    return '<article class="iap-mat"><div class="iap-mat-t"><b>' + e(m.nome) + '</b><button type="button" class="iap-x s" data-iap="mat-x" data-id="' + m.id + '" aria-label="Retirar ' + e(m.nome) + '">' + ic('lixo') + '</button></div>' +
      (m.categoria ? '<span class="iap-tag">' + e(m.categoria) + '</span>' : '') + (m.finalidade ? '<p>' + e(m.finalidade) + '</p>' : '') +
      '<dl>' + (m.superficie ? '<dt>Superfície</dt><dd>' + e(m.superficie) + '</dd>' : '') + (m.rendimento ? '<dt>Rendimento</dt><dd>' + e(m.rendimento) + '</dd>' : '') + (m.alternativas ? '<dt>Alternativas</dt><dd>' + e(m.alternativas) + '</dd>' : '') + (m.observacoes ? '<dt>Notas</dt><dd>' + e(m.observacoes) + '</dd>' : '') + '</dl>' +
      '<div class="iap-mat-q"><label>Quantidade<input type="number" inputmode="decimal" min="0" step="0.1" data-iap-mq="' + m.id + '" value="' + (m.quantidade == null ? '' : m.quantidade) + '" placeholder="opcional"></label><span>' + e(m.unidade || 'un') + '</span></div>' +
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
    var cab = '<div class="iap-prod-cab"><b>Produtos no mercado português</b><button type="button" class="iap-bt iap-sec iap-mini" data-iap="comprar" data-t="' + (LOJA_DE[m.etapa] || 'todas') + '">' + ic('mapa') + 'Onde comprar perto</button></div>';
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
  var TIPO_LOJA = [['todas','Todas'],['construcao','Materiais de construção'],['tintas','Tintas'],['ferramentas','Ferramentas']];
  function painelLojas(P){
    var L = M.lojas || {tipo:'todas', raio:10, local:''};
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
          return '<li><div><b>' + e(l.nome) + '</b><small>' + e(l.morada || 'Morada não indicada na fonte') + '</small>' + (l.telefone ? '<small>Tel.: ' + e(l.telefone) + '</small>' : '') + '</div><span class="iap-dist">' + n2(l.distancia_km, 1) + ' km</span><div class="iap-lj-a"><a class="iap-bt iap-mini" href="' + rota + '" target="_blank" rel="noopener">' + ic('rota') + 'Como chegar</a><a class="iap-bt iap-sec iap-mini" href="' + mapa + '" target="_blank" rel="noopener">' + ic('mapa') + 'Ver no mapa</a>' + (tel ? '<a class="iap-bt iap-sec iap-mini" href="tel:' + tel + '">Ligar</a>' : '') + (l.site ? '<a class="iap-bt iap-sec iap-mini" href="' + e(/^https?:/.test(l.site) ? l.site : 'https://' + l.site) + '" target="_blank" rel="noopener">' + ic('globo') + 'Site</a>' : '') + '</div></li>'; }).join('') + '</ul>' : '<p class="iap-mut">Não foram encontradas lojas nesta distância. Aumente a distância ou pesquise outra localidade.</p>');
    }
    return (mats.length ? '<section class="iap-card"><h4>' + ic('balde') + ' Lista de compras desta análise</h4><ul class="iap-compras">' + mats.map(function(m){ return '<li><span>' + e(m.nome) + '</span><small>' + (m.quantidade == null ? (ETAPA_N[m.etapa] || '') : n2(m.quantidade) + ' ' + e(m.unidade || '')) + '</small></li>'; }).join('') + '</ul></section>' : '') +
      '<section class="iap-card"><h4>' + ic('mapa') + ' Lojas perto de si</h4><div class="iap-campos col3"><label>Localidade ou código postal<input data-iap-l="local" value="' + e(L.local || '') + '" placeholder="Ex.: Braga ou 4700-000"></label>' +
      '<label>Tipo de loja<select data-iap-l="tipo">' + TIPO_LOJA.map(function(t){ return '<option value="' + t[0] + '"' + (L.tipo === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
      '<label>Distância<select data-iap-l="raio">' + [3, 5, 10, 20, 30].map(function(r){ return '<option value="' + r + '"' + (Number(L.raio) === r ? ' selected' : '') + '>até ' + r + ' km</option>'; }).join('') + '</select></label></div>' +
      '<div class="iap-acoes"><button type="button" class="iap-bt" data-iap="lojas-gps">' + ic('mapa') + 'Usar a minha localização</button><button type="button" class="iap-bt iap-sec" data-iap="lojas-local">' + ic('lupa') + 'Pesquisar localidade</button></div>' +
      '<p class="iap-mut s">A localização só é pedida quando toca em "Usar a minha localização", é usada só para procurar as lojas no OpenStreetMap e não fica guardada.</p></section>' + res;
  }
  async function procurarLojas(gps){
    M.lojas = M.lojas || {tipo:'todas', raio:10, local:''};
    var L = M.lojas, pedido = {tipo: L.tipo, raio_km: L.raio};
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
  var FILTRO_OSM = {todas:'doityourself|hardware|paint|trade|building_materials', tintas:'paint|hardware', construcao:'doityourself|trade|building_materials|hardware', ferramentas:'hardware|tool_hire|doityourself'};
  var FRASES_NOM = {todas:['hardware store','paint shop','DIY store','building materials'], tintas:['paint shop','hardware store'], construcao:['building materials','DIY store','hardware store'], ferramentas:['hardware store','DIY store']};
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
  function sRel(P){
    return '<section class="iap-card"><h4>Relatório completo (PDF)</h4><p class="iap-mut">Inclui as fotografias, o trabalho descrito e a análise da IA, os problemas visíveis, as causas possíveis, o plano de execução, os materiais e as limitações.</p>' +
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
      mats.forEach(function(m){ pto((ETAPA_N[m.etapa] || '') + ': ' + m.nome + (m.quantidade == null ? '' : ' — ' + n2(m.quantidade) + ' ' + (m.unidade || '')) + (m.finalidade ? '. ' + m.finalidade : '') + (m.rendimento ? ' (rendimento: ' + m.rendimento + ')' : '')); });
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
      delete M.cache[P.p.id]; M.vista = 'relat'; await vProjeto();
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
    if (a === 'reanalisar-pid'){ M.vista = 'analise'; return vProjeto(); }
    if (a === 'lojas-gps') return procurarLojas(true);
    if (a === 'lojas-local') return procurarLojas(false);
    if (a === 'pdf-abrir') return abrirPDF(b.dataset.p, false);
    if (a === 'pdf-partilhar') return abrirPDF(b.dataset.p, true);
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
      '<label>Obra<select data-ed="obra_id"><option value="">Sem obra</option>' + obrasApp().map(function(o){ return '<option value="' + e(o.id) + '"' + (p.obra_id === o.id ? ' selected' : '') + '>' + e(o.nome) + '</option>'; }).join('') + '</select></label><label>O que vai ser feito no imóvel<textarea data-ed="descricao" rows="4" maxlength="1500">' + e(p.descricao || '') + '</textarea></label></div>' +
      '<p class="iap-mut s">Se mudar a descrição, toque depois em "Analisar de novo" para a IA a ter em conta.</p>' +
      '<div class="iap-acoes"><button type="button" class="iap-bt iap-sec" data-ed-x>Cancelar</button><button type="button" class="iap-bt" data-ed-ok>Guardar</button></div></div>';
    document.body.appendChild(box);
    box.addEventListener('click', async function(ev){
      if (ev.target === box || ev.target.closest('[data-ed-x]')) return box.remove();
      if (ev.target.closest('[data-ed-ok]')){
        var v = {}; box.querySelectorAll('[data-ed]').forEach(function(i){ v[i.dataset.ed] = i.value.trim() || null; });
        if (!v.nome) return avisar('A análise precisa de um nome.');
        try{ P.p = await q(cliente().from('ia_projetos').update(v).eq('id', p.id).select().single()); box.remove(); await carregarProjetos(); vProjeto(); }catch(x){ avisar('Não foi possível guardar: ' + x.message); }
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
      delete M.cache[P.p.id]; M.pid = null; avisar('Análise eliminada.'); await carregarProjetos(); M.vista = M.proj.length ? 'analise' : 'novo'; abrir();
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
    if (t.matches('[data-iap-sel]')){ M.pid = t.value; return vProjeto(); }
    if (t.matches('[data-iap-l]')){ M.lojas = M.lojas || {tipo:'todas', raio:10, local:''}; M.lojas[t.dataset.iapL] = t.value; return; }
    var Pc = M.pid ? M.cache[M.pid] : null; if (!Pc) return;
    if (t.matches('[data-iap-mq]')){ var m = Pc.mats.find(function(x){ return x.id === t.dataset.iapMq; }); var v = t.value === '' ? null : Math.max(0, num(t.value)); try{ await q(cliente().from('ia_materiais').update({quantidade: v}).eq('id', m.id)); m.quantidade = v; }catch(x){ avisar(x.message); } return; }
  });
  document.addEventListener('input', function(ev){
    var t = ev.target; if (!t.closest || !t.closest('#iap')) return;
    if (t.matches('[data-iap-l="local"]')){ M.lojas = M.lojas || {tipo:'todas', raio:10, local:''}; M.lojas.local = t.value; return; }
    if (!M.novo) return;
    if (t.matches('[data-iap-n]') && t.dataset.iapN !== 'reobs') M.novo[t.dataset.iapN] = t.value;
  });

  window.IAP = {abrir: abrir, _estado: M};
})();
