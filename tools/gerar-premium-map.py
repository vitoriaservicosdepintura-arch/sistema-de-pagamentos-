#!/usr/bin/env python3
"""Gera assets/premium-map.css a partir do CSS original da app (app/index.html).

Para cada regra do CSS antigo que define cores, cria a mesma regra prefixada com `html.mkp`
e com as cores trocadas pela paleta premium (azul-marinho, neutros, verde/vermelho só com significado).
Remove gradientes, sombras coloridas e brilhos. Não mexe em tamanhos, posições nem em nada que não seja cor.

Uso: python3 tools/gerar-premium-map.py   (requer: pip install tinycss2)
"""
import colorsys, re, sys, pathlib
import tinycss2

RAIZ = pathlib.Path(__file__).resolve().parent.parent
HTML = (RAIZ / 'app/index.html').read_text(encoding='utf-8')
CSS = HTML[HTML.index('<style>') + 7: HTML.index('</style>')]

IGNORAR = re.compile(r'mka|dp-novo|dp-ult|dp-ver-ant|#fundo-tema|tema-amostra|\.t-(classico|dinheiro|pintura|prosperidade|setor)\b|\.av\b|\.av-|'
                     r'data-tema=(dinheiro|pintura|prosperidade|setor)|lg-moedas|\.festa|#intro|\.intro|pp-selo|ta-bts|dp-dup|sv-tudo|ob-pg')
PROPS_COR = {'color', 'background', 'background-color', 'background-image', 'border', 'border-color', 'border-top',
             'border-bottom', 'border-left', 'border-right', 'border-top-color', 'border-bottom-color',
             'border-left-color', 'border-right-color', 'outline', 'outline-color', 'fill', 'stroke', 'box-shadow',
             'text-shadow', 'filter', 'accent-color', 'caret-color', 'text-decoration-color', '-webkit-text-fill-color'}

HEX = re.compile(r'#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b')
RGB = re.compile(r'rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)')


def parse(c):
    m = HEX.fullmatch(c)
    if m:
        h = m.group(1)
        if len(h) in (3, 4):
            h = ''.join(x * 2 for x in h)
        r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1
        return r, g, b, a
    m = RGB.fullmatch(c)
    if m:
        a = m.group(4)
        a = 1 if a is None else (float(a[:-1]) / 100 if a.endswith('%') else float(a))
        return float(m.group(1)), float(m.group(2)), float(m.group(3)), a
    return None


def familia(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    h *= 360
    if s < 0.12 or l > 0.985 or l < 0.04:
        return 'neutro', l
    if 85 <= h <= 170 and s > 0.2:
        return 'ok', l
    if (h < 14 or h > 340) and s > 0.35:
        return 'bad', l
    return 'marca', l


def mapear(c, papel, texto_escuro=None):
    p = parse(c)
    if not p:
        return c
    r, g, b, a = p
    fam, l = familia(r, g, b)
    if fam == 'neutro':
        return c
    if papel == 'texto':
        if fam == 'ok':
            novo = '#0E7A4B' if l < 0.75 else '#E8F5EE'
        elif fam == 'bad':
            novo = '#C0392B' if l < 0.75 else '#FCECEA'
        else:
            novo = ('#141A26' if l < 0.25 else '#22336B' if l < 0.42 else '#4A5568' if l < 0.62 else
                    '#6B7484' if l < 0.82 else '#F4F6F9')
    elif papel == 'borda':
        if fam == 'ok':
            novo = '#B9E0CB' if l > 0.6 else '#0E7A4B'
        elif fam == 'bad':
            novo = '#EFC3BD' if l > 0.6 else '#C0392B'
        else:
            novo = '#E3E7ED' if l > 0.8 else '#CDD3DD' if l > 0.6 else '#22336B'
    else:  # fundo e outros
        if fam == 'ok':
            novo = '#E8F5EE' if l > 0.8 or (texto_escuro and l > .42) else '#0E7A4B'
        elif fam == 'bad':
            novo = '#FCECEA' if l > 0.8 or (texto_escuro and l > .42) else '#C0392B'
        else:
            if l > 0.95: novo = '#FFFFFF'
            elif l > 0.9: novo = '#F8F9FB'
            elif l > 0.8: novo = '#EEF1F8'
            elif l > 0.42 and (texto_escuro or (texto_escuro is None and l > 0.6)): novo = '#E4E9F4'
            else: novo = '#16224D'
    if a < 1:
        rr, gg, bb = int(novo[1:3], 16), int(novo[3:5], 16), int(novo[5:7], 16)
        return f'rgba({rr},{gg},{bb},{round(a, 3)})'
    return novo


def cores_em(v):
    return [m.group(0) for m in HEX.finditer(v)] + [m.group(0) for m in RGB.finditer(v)]


def trocar(v, papel, te=None):
    v = HEX.sub(lambda m: mapear(m.group(0), papel, te), v)
    return RGB.sub(lambda m: mapear(m.group(0), papel, te), v)


def declaracao(nome, valor, te=None):
    """Devolve a declaração premium (ou None se não houver nada a mudar)."""
    v = valor.replace('!important', '').strip()
    low = v.lower()
    if nome in ('box-shadow', 'text-shadow'):
        return f'{nome}:none' if low != 'none' else None
    if nome == 'filter':
        return 'filter:none' if ('drop-shadow' in low or 'saturate' in low or 'hue' in low or 'brightness' in low) else None
    if 'gradient(' in low:
        cs = cores_em(v)
        if not cs:
            return None
        var_ = re.search(r'var\(--(acc|ink|ok|bad)[^)]*\)', v)
        if var_ and nome in ('background', 'background-color'):
            return f'background:{var_.group(0)}'   # gradiente feito a partir da cor do tema: fica a cor, lisa
        opacas = [c for c in cs if parse(c) and parse(c)[3] >= .5]
        if not opacas:
            solida = 'transparent'   # brilho decorativo
        else:
            lum = lambda c: colorsys.rgb_to_hls(*(x / 255 for x in parse(c)[:3]))[1]
            todas_claras = all(lum(c) > .8 for c in opacas)
            solida = mapear(max(opacas, key=lum) if todas_claras else min(opacas, key=lum), 'fundo', te)
        if nome == 'background-image':
            return 'background-image:none'
        if nome in ('background', 'background-color'):
            return f'background:{solida}'
        if nome.startswith('border'):
            return f'{nome}:{trocar(re.sub(r"(linear|radial|conic)-gradient\(.*\)", cs[0], v), "borda")}'
        return None
    if not cores_em(v):
        return None
    papel = 'texto' if nome in ('color', '-webkit-text-fill-color', 'caret-color', 'text-decoration-color') else \
        'borda' if nome.startswith('border') or nome.startswith('outline') else 'fundo'
    novo = trocar(v, papel, te if papel == 'fundo' else None)
    if novo == v:
        return None
    return f'{nome}:{novo}'


def prefixar(sel):
    partes = []
    for s in sel.split(','):
        s = s.strip()
        if not s:
            continue
        if IGNORAR.search(s):
            continue
        if s.startswith(':root'):
            s = 'html.mkp' + s[5:]
        elif s.startswith('html'):
            s = 'html.mkp' + s[4:]
        else:
            s = 'html.mkp ' + s
        partes.append(s)
    return ',\n'.join(partes)


def processar(regras, nivel=0):
    out = []
    for r in regras:
        if r.type == 'qualified-rule':
            sel = tinycss2.serialize(r.prelude).strip()
            psel = prefixar(sel)
            if not psel:
                continue
            decls = tinycss2.parse_declaration_list(r.content, skip_whitespace=True, skip_comments=True)
            novas = []
            txt_grad = any(d.type == 'declaration' and 'clip' in d.lower_name and 'text' in tinycss2.serialize(d.value) for d in decls)
            if txt_grad:
                out.append(f'{psel}{{background:none !important;-webkit-text-fill-color:currentColor !important;color:#141A26 !important}}')
                continue
            te = None
            mantidas = []
            for d in decls:
                if d.type == 'declaration' and d.lower_name == 'color':
                    cc = cores_em(tinycss2.serialize(d.value))
                    if cc and parse(cc[0]):
                        r0, g0, b0, _ = parse(cc[0]); te = colorsys.rgb_to_hls(r0 / 255, g0 / 255, b0 / 255)[1] < .55
                    elif 'var(--ink' in tinycss2.serialize(d.value) or 'var(--acc' in tinycss2.serialize(d.value):
                        te = True
            for d in decls:
                if d.type != 'declaration':
                    continue
                nome = d.lower_name
                if nome not in PROPS_COR and not (nome.startswith('--') and cores_em(tinycss2.serialize(d.value))):
                    continue
                dec = declaracao(nome, tinycss2.serialize(d.value), te)
                if dec:
                    novas.append(dec + ' !important')
                elif nome in ('color', 'background', 'background-color', '-webkit-text-fill-color') and cores_em(tinycss2.serialize(d.value)) \
                        and 'gradient(' not in tinycss2.serialize(d.value):
                    # cor neutra (branco, preto, cinza) da mesma regra: repete-a, para que a regra continue coerente
                    mantidas.append(f'{nome}:{tinycss2.serialize(d.value).replace("!important", "").strip()} !important')
            if novas and any(n.startswith('background') and re.search('#16224D|#0E7A4B|#C0392B', n) for n in novas):
                novas += [m for m in mantidas if m.startswith('color')]
            if novas:
                out.append(f'{psel}{{{";".join(novas)}}}')
        elif r.type == 'at-rule' and r.lower_at_keyword in ('media', 'supports') and r.content:
            dentro = processar(tinycss2.parse_rule_list(r.content, skip_whitespace=True, skip_comments=True), nivel + 1)
            if dentro:
                out.append(f'@{r.lower_at_keyword} {tinycss2.serialize(r.prelude).strip()}{{\n' + '\n'.join(dentro) + '\n}')
    return out


regras = tinycss2.parse_stylesheet(CSS, skip_whitespace=True, skip_comments=True)
linhas = processar(regras)
cab = ('/* GERADO por tools/gerar-premium-map.py — não editar à mão.\n'
       '   Cores do CSS original trocadas pela paleta premium (só quando <html class="mkp">). */\n')
destino = RAIZ / 'assets/premium-map.css'
destino.write_text(cab + '\n'.join(linhas) + '\n', encoding='utf-8')
print(f'{len(linhas)} regras → {destino.relative_to(RAIZ)} ({destino.stat().st_size // 1024} KB)')
