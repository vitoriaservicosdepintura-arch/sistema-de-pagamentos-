/* IA Projetos (MkonPay): vídeo tutorial montado no aparelho.
   Junta as fotografias reais da análise, o guião escrito pela IA, a voz de cada cena, o plano e os materiais,
   desenha tudo num canvas e grava com o MediaRecorder (vídeo + som). Nada sai do aparelho até o utilizador guardar. */
(function(){
  'use strict';
  var W = 720, H = 1280, FPS = 30, M0 = 48;
  var COR = {navy: '#14213d', navy2: '#1d2f57', navy3: '#27406f', ouro: '#c9a64a', ouroC: '#e8d49a', branco: '#ffffff', mut: '#b8c2d6', mal: '#e0694c', med: '#e0a83c', bom: '#4cbf7f'};
  var FONTE = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var ROTULO = {abertura: 'Apresentação', fotografia: 'Fotografias', problemas: 'O que se vê', trabalho: 'O trabalho', preparacao: 'Preparação', tratamento: 'Tratamento', primario: 'Primário', pintura: 'Pintura', execucao: 'Execução', materiais: 'Materiais', ferramentas: 'Ferramentas e proteção', seguranca: 'Segurança', final: 'Para terminar'};

  function tiposGravacao(){
    var l = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return [];
    return l.filter(function(t){ try{ return MediaRecorder.isTypeSupported(t); }catch(x){ return false; } });
  }
  function suporta(){
    var c = document.createElement('canvas');
    return !!(c.captureStream && window.MediaRecorder && (window.AudioContext || window.webkitAudioContext) && tiposGravacao().length);
  }

  /* ---------- desenho ---------- */
  function fonte(px, peso){ return (peso || 400) + ' ' + px + 'px ' + FONTE; }
  function quebrar(g, texto, larg, maxL){
    var pal = String(texto || '').split(/\s+/).filter(Boolean), linhas = [], atual = '';
    for (var i = 0; i < pal.length; i++){
      var t = atual ? atual + ' ' + pal[i] : pal[i];
      if (g.measureText(t).width <= larg || !atual) atual = t; else { linhas.push(atual); atual = pal[i]; }
    }
    if (atual) linhas.push(atual);
    if (maxL && linhas.length > maxL){
      linhas = linhas.slice(0, maxL); var u = linhas[maxL - 1];
      while (u.length > 1 && g.measureText(u + '…').width > larg) u = u.slice(0, -1);
      linhas[maxL - 1] = u.replace(/[\s,.;:]+$/, '') + '…';
    }
    return linhas;
  }
  function escrever(g, texto, x, y, larg, px, peso, cor, maxL, alt){
    g.font = fonte(px, peso); g.fillStyle = cor; g.textBaseline = 'top';
    var ls = quebrar(g, texto, larg, maxL), lh = alt || Math.round(px * 1.22);
    ls.forEach(function(l, i){ g.fillText(l, x, y + i * lh); });
    return y + ls.length * lh;
  }
  function retR(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  var suave = function(p){ p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); };
  // fotografia a preencher a área, com um zoom lento (efeito Ken Burns)
  function foto(g, img, x, y, w, h, p, r){
    g.save(); retR(g, x, y, w, h, r || 0); g.clip();
    var s = Math.max(w / img.width, h / img.height) * (1.04 + 0.09 * p);
    var dw = img.width * s, dh = img.height * s;
    g.drawImage(img, x + (w - dw) / 2 - (dw - w) * 0.08 * (p - 0.5), y + (h - dh) / 2 - (dh - h) * 0.06 * (p - 0.5), dw, dh);
    g.restore();
  }
  function fundo(g){ var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, COR.navy2); gr.addColorStop(1, COR.navy); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  function cabecalho(g, cena, i, n){
    g.font = fonte(24, 700); g.fillStyle = COR.ouro; g.textBaseline = 'top'; g.fillText('IA Projetos', M0, 52);
    g.font = fonte(22, 600); g.fillStyle = COR.mut; var t = (i + 1) + ' / ' + n; g.fillText(t, W - M0 - g.measureText(t).width, 54);
    g.font = fonte(24, 600); g.fillStyle = COR.ouroC; g.fillText(ROTULO[cena.tipo] || '', M0, 104);
    return escrever(g, cena.titulo, M0, 140, W - 2 * M0, 48, 800, COR.branco, 2, 56);
  }
  function legenda(g, txt){
    if (!txt) return;
    g.font = fonte(31, 600); var ls = quebrar(g, txt, W - 2 * M0 - 40, 3), lh = 40, h = ls.length * lh + 34, y = 1228 - h;
    g.fillStyle = 'rgba(8,14,30,.78)'; retR(g, M0 - 8, y, W - 2 * M0 + 16, h, 18); g.fill();
    g.fillStyle = COR.branco; g.textBaseline = 'top'; ls.forEach(function(l, k){ g.fillText(l, M0 + 12, y + 17 + k * lh); });
  }
  function pontos(g, lista, y0, p, numerar, corPonto){
    var y = y0;
    lista.forEach(function(t, k){
      var a = suave((p - 0.08 - k * 0.12) / 0.12); if (a <= 0) return;
      g.save(); g.globalAlpha = a; g.translate(0, (1 - a) * 18);
      g.font = fonte(32, 600); var ls = quebrar(g, t, W - 2 * M0 - 110, 2), h = ls.length * 40 + 40;
      g.fillStyle = 'rgba(255,255,255,.08)'; retR(g, M0, y, W - 2 * M0, h, 18); g.fill();
      g.fillStyle = corPonto || COR.ouro; g.beginPath(); g.arc(M0 + 44, y + h / 2, 22, 0, Math.PI * 2); g.fill();
      if (numerar){ g.fillStyle = COR.navy; g.font = fonte(24, 800); g.textBaseline = 'middle'; var nt = String(k + 1); g.fillText(nt, M0 + 44 - g.measureText(nt).width / 2, y + h / 2 + 1); }
      g.fillStyle = COR.branco; g.font = fonte(32, 600); g.textBaseline = 'top'; ls.forEach(function(l, j){ g.fillText(l, M0 + 86, y + 20 + j * 40); });
      g.restore(); y += h + 14;
    });
    return y;
  }
  function aviso(g, x, y, s){ g.fillStyle = COR.med; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 1.05, y + s * 0.8); g.lineTo(x - s * 1.05, y + s * 0.8); g.closePath(); g.fill(); g.fillStyle = COR.navy; g.font = fonte(s, 900); g.textBaseline = 'middle'; g.fillText('!', x - g.measureText('!').width / 2, y + s * 0.12); }
  function linhasMateriais(g, mats, y0, yMax, p){
    var hR = 112, total = mats.length * hR, vis = yMax - y0, desl = total > vis ? (total - vis) * suave((p - 0.15) / 0.7) : 0;
    g.save(); g.beginPath(); g.rect(0, y0, W, vis); g.clip();
    mats.forEach(function(m, k){
      var y = y0 + k * hR - desl; if (y > yMax || y + hR < y0) return;
      var a = suave((p - 0.04 - k * 0.05) / 0.1); if (a <= 0) return;
      g.globalAlpha = a; g.fillStyle = k % 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.1)'; retR(g, M0, y, W - 2 * M0, hR - 12, 16); g.fill();
      g.fillStyle = COR.branco; escrever(g, m.nome, M0 + 22, y + 14, W - 2 * M0 - 44, 30, 700, COR.branco, 1);
      escrever(g, [m.qtd, m.embal].filter(Boolean).join('  ·  ') || 'Quantidade a confirmar', M0 + 22, y + 56, W - 2 * M0 - 44, 26, 600, COR.ouroC, 1);
      g.globalAlpha = 1;
    });
    g.restore();
  }
  function desenharCena(g, o, k, t, imgs){
    var c = o.cenas[k], d = o.tl[k], p = Math.max(0, Math.min(1, (t - d.ini) / d.dur)), img = c.imagem ? imgs[c.imagem - 1] : null;
    fundo(g);
    if (c.tipo === 'abertura'){
      if (img){ foto(g, img, 0, 0, W, H, p, 0); var gr = g.createLinearGradient(0, H * 0.2, 0, H); gr.addColorStop(0, 'rgba(20,33,61,0)'); gr.addColorStop(0.32, 'rgba(20,33,61,.82)'); gr.addColorStop(0.5, 'rgba(20,33,61,.94)'); gr.addColorStop(1, 'rgba(20,33,61,.97)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      g.font = fonte(24, 700); var wP = g.measureText('IA Projetos · MkonPay').width + 40; g.fillStyle = 'rgba(20,33,61,.85)'; retR(g, M0, 52, wP, 52, 26); g.fill(); g.fillStyle = COR.ouro; g.textBaseline = 'top'; g.fillText('IA Projetos · MkonPay', M0 + 20, 65);
      var y = escrever(g, 'Vídeo tutorial da obra', M0, 640, W - 2 * M0, 30, 700, COR.ouro, 1);
      y = escrever(g, o.titulo, M0, y + 10, W - 2 * M0, 62, 800, COR.branco, 3, 70);
      escrever(g, [o.local, o.data].filter(Boolean).join('  ·  '), M0, y + 16, W - 2 * M0, 28, 500, COR.mut, 2);
    } else if (c.tipo === 'final'){
      var y2 = 330;
      g.fillStyle = COR.ouro; g.beginPath(); g.arc(W / 2, y2, 70, 0, Math.PI * 2); g.fill();
      g.strokeStyle = COR.navy; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2 - 32, y2 + 2); g.lineTo(W / 2 - 8, y2 + 26); g.lineTo(W / 2 + 34, y2 - 22); g.stroke();
      g.textAlign = 'center';
      escrever(g, c.titulo || 'Confirme no local', W / 2, y2 + 120, W - 2 * M0, 48, 800, COR.branco, 2, 56);
      escrever(g, 'Estimativa da IA feita a partir das fotografias. Confirme medidas e estado no local e siga as fichas técnicas dos fabricantes.', W / 2, y2 + 250, W - 2 * M0 - 40, 28, 500, COR.mut, 5, 38);
      escrever(g, 'IA Projetos · MkonPay', W / 2, 860, W, 28, 700, COR.ouro, 1);
      g.textAlign = 'left';
    } else {
      var yT = cabecalho(g, c, k, o.cenas.length) + 22;
      if (c.tipo === 'materiais' || c.tipo === 'ferramentas'){
        var ms = (o.materiais || []).filter(function(m){ return c.tipo === 'ferramentas' ? m.etapa === 'ferramentas' : m.etapa !== 'ferramentas'; });
        if (ms.length) linhasMateriais(g, ms, yT, 1010, p); else pontos(g, c.pontos, yT, p, false);
      } else if (img){
        var nP = Math.min(3, c.pontos.length), hF = Math.max(360, Math.min(720, 1050 - yT - (nP ? 20 + nP * 94 : 0)));
        foto(g, img, M0, yT, W - 2 * M0, hF, p, 24);
        g.strokeStyle = 'rgba(201,166,74,.9)'; g.lineWidth = 4; retR(g, M0, yT, W - 2 * M0, hF, 24); g.stroke();
        g.fillStyle = 'rgba(20,33,61,.85)'; retR(g, M0 + 16, yT + 16, 170, 44, 22); g.fill(); g.font = fonte(22, 700); g.fillStyle = COR.ouroC; g.textBaseline = 'top'; g.fillText('Fotografia ' + c.imagem, M0 + 34, yT + 27);
        pontos(g, c.pontos.slice(0, 3), yT + hF + 20, p, false, c.tipo === 'problemas' ? COR.mal : COR.ouro);
      } else if (c.tipo === 'seguranca'){
        aviso(g, W / 2, yT + 70, 64);
        pontos(g, c.pontos, yT + 170, p, false, COR.med);
      } else {
        pontos(g, c.pontos, yT + 10, p, /preparacao|tratamento|primario|pintura|execucao/.test(c.tipo));
      }
    }
    // legenda sincronizada com a voz: frases distribuídas pelo tempo da cena
    var partes = d.partes, ti = (t - d.ini) / Math.max(0.1, d.fala), acc = 0, atual = partes[partes.length - 1] || '';
    for (var j = 0; j < partes.length; j++){ acc += partes[j].length / d.chars; if (ti <= acc){ atual = partes[j]; break; } }
    legenda(g, atual);
    // entrada suave de cada cena
    var e = suave((t - d.ini) / 0.35); if (e < 1){ g.fillStyle = 'rgba(20,33,61,' + (1 - e) + ')'; g.fillRect(0, 0, W, H); }
    // barra de progresso do vídeo
    g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, H - 8, W, 8); g.fillStyle = COR.ouro; g.fillRect(0, H - 8, W * Math.min(1, t / o.total), 8);
  }
  function partesLegenda(t){
    var fr = String(t || '').match(/[^.!?]+[.!?]*/g) || [t], out = [];
    fr.forEach(function(f){ f = f.trim(); if (!f) return; if (f.length <= 95) return out.push(f); var pal = f.split(' '), cur = ''; pal.forEach(function(w){ if ((cur + ' ' + w).length > 88 && cur){ out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); if (cur) out.push(cur); });
    return out.length ? out : [''];
  }

  /* ---------- som ---------- */
  function b64(s){ var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  async function paraBuffer(actx, v){
    if (!v) return null;
    if (v.mp3) return await actx.decodeAudioData(b64(v.mp3).buffer);
    if (v.audio){
      var u = b64(v.audio), n = Math.floor(u.length / 2), dv = new DataView(u.buffer), rate = v.rate || 24000;
      var buf = actx.createBuffer(1, n, rate), ch = buf.getChannelData(0);
      for (var i = 0; i < n; i++) ch[i] = dv.getInt16(i * 2, true) / 32768;
      return buf;
    }
    return null;
  }
  async function carregarImagem(url){
    var r = await fetch(url); if (!r.ok) throw new Error('foto ' + r.status);
    var b = await r.blob();
    if (window.createImageBitmap) return await createImageBitmap(b);
    return await new Promise(function(ok, ko){ var im = new Image(); im.onload = function(){ ok(im); }; im.onerror = ko; im.src = URL.createObjectURL(b); });
  }

  /* ---------- montagem e gravação ---------- */
  async function criar(o){
    var prog = o.progresso || function(){};
    var actx = o.audio || new (window.AudioContext || window.webkitAudioContext)();
    try{ await actx.resume(); }catch(x){}
    // 1) fotografias reais
    prog('fotos', 0, o.fotos.length);
    var imgs = [];
    for (var i = 0; i < o.fotos.length; i++){ try{ imgs.push(await carregarImagem(o.fotos[i])); }catch(x){ imgs.push(null); } prog('fotos', i + 1, o.fotos.length); }
    o.cenas.forEach(function(c){ if (c.imagem && !imgs[c.imagem - 1]) c.imagem = 0; });
    // 2) voz de cada cena
    var bufs = [], semVoz = 0;
    for (var k = 0; k < o.cenas.length; k++){
      prog('voz', k, o.cenas.length);
      var b = null; try{ b = await paraBuffer(actx, await o.voz(k)); }catch(x){ b = null; }
      if (!b) semVoz++; bufs.push(b);
    }
    prog('voz', o.cenas.length, o.cenas.length);
    // 3) linha do tempo: cada cena dura o tempo da voz (ou o tempo de leitura da legenda)
    var t = 0;
    o.tl = o.cenas.map(function(c, k){
      var pal = String(c.narracao).split(/\s+/).length, fala = bufs[k] ? bufs[k].duration : Math.max(3.5, pal / 2.4);
      var dur = Math.max(c.tipo === 'abertura' ? 4.5 : 4, fala + (bufs[k] ? 0.8 : 0.6)), partes = partesLegenda(c.narracao);
      var x = {ini: t, dur: dur, fala: fala, partes: partes, chars: Math.max(1, partes.join('').length)}; t += dur; return x;
    });
    o.total = t;
    // 4) gravar o canvas e o som em tempo real
    var cv = o.canvas; cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    var dest = actx.createMediaStreamDestination();
    var stream = new MediaStream(cv.captureStream(FPS).getVideoTracks().concat(dest.stream.getAudioTracks()));
    var mime = tiposGravacao()[0], partesV = [];
    var rec = new MediaRecorder(stream, {mimeType: mime, videoBitsPerSecond: 1500000, audioBitsPerSecond: 96000});
    rec.ondataavailable = function(ev){ if (ev.data && ev.data.size) partesV.push(ev.data); };
    var acabou = new Promise(function(ok){ rec.onstop = ok; });
    var tranca = null; try{ if (navigator.wakeLock) tranca = await navigator.wakeLock.request('screen'); }catch(x){}
    desenharCena(g, o, 0, 0, imgs);
    rec.start(1000);
    var t0 = actx.currentTime + 0.3;
    bufs.forEach(function(bf, k){ if (!bf) return; var s = actx.createBufferSource(); s.buffer = bf; s.connect(dest); if (o.ouvir !== false) s.connect(actx.destination); s.start(t0 + o.tl[k].ini + 0.25); });
    await new Promise(function(ok){
      var parar = false;
      var passo = function(){
        if (parar) return;
        var tt = actx.currentTime - t0, k2 = 0;
        while (k2 < o.tl.length - 1 && tt >= o.tl[k2].ini + o.tl[k2].dur) k2++;
        desenharCena(g, o, k2, Math.max(0, Math.min(tt, o.total)), imgs);
        prog('gravar', Math.min(tt, o.total), o.total);
        if (tt >= o.total + 0.4){ parar = true; clearInterval(iv); ok(); }
      };
      var iv = setInterval(passo, 1000 / FPS);
    });
    rec.stop(); await acabou;
    try{ if (tranca) tranca.release(); }catch(x){}
    var tipo = mime.split(';')[0];
    return {blob: new Blob(partesV, {type: tipo}), mime: tipo, ext: /mp4/.test(tipo) ? 'mp4' : 'webm', duracao: o.total, semVoz: semVoz};
  }

  window.IAPVideo = {suporta: suporta, criar: criar, _desenhar: desenharCena, W: W, H: H};
})();
