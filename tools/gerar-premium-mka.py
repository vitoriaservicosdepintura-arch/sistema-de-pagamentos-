#!/usr/bin/env python3
"""Gera assets/premium-mka.css: o assistente (assets/mk-assistente.js) com a paleta azul-marinho.

O assistente tem um tema escuro roxo. No visual premium fica escuro azul-marinho: cada cor roxa/lilás
é trocada por um azul-marinho com a mesma luminosidade (o contraste mantém-se). Os verdes (online, WhatsApp)
e os vermelhos (avisos) ficam iguais. Sem brilhos coloridos.

Uso: python3 tools/gerar-premium-mka.py   (requer: pip install tinycss2)
"""
import colorsys, re, pathlib
import tinycss2

RAIZ = pathlib.Path(__file__).resolve().parent.parent
JS = (RAIZ / 'assets/mk-assistente.js').read_text(encoding='utf-8')
i = JS.index("var css = '")
CSS = JS[i + 11: JS.index("';", i)].replace('\\\n', '\n').replace("\\'", "'")

HEX = re.compile(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b')
RGBA = re.compile(r'rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)')
NAVY_H = 226 / 360   # matiz do azul-marinho #16224D


def para_navy(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if s < .12 or not (.6 <= h <= .86):        # só roxos, lilases e índigos
        return None
    s2 = min(s, .55) if l > .6 else min(s, .6)
    r2, g2, b2 = colorsys.hls_to_rgb(NAVY_H, l, s2)
    return int(r2 * 255), int(g2 * 255), int(b2 * 255)


def troca_hex(m):
    h = m.group(1)
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    n = para_navy(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
    return '#%02X%02X%02X' % n if n else m.group(0)


def troca_rgba(m):
    n = para_navy(float(m.group(1)), float(m.group(2)), float(m.group(3)))
    if not n:
        return m.group(0)
    a = m.group(4)
    return f'rgba({n[0]},{n[1]},{n[2]},{a})' if a is not None else 'rgb(%d,%d,%d)' % n


def processar(regras):
    out = []
    for r in regras:
        if r.type == 'qualified-rule':
            sel = tinycss2.serialize(r.prelude).strip()
            psel = ',\n'.join('html.mkp ' + p.strip() for p in sel.split(',') if p.strip())
            novas = []
            for d in tinycss2.parse_declaration_list(r.content, skip_whitespace=True, skip_comments=True):
                if d.type != 'declaration':
                    continue
                v = tinycss2.serialize(d.value).replace('!important', '').strip()
                if d.lower_name in ('box-shadow', 'text-shadow', 'filter') and re.search(r'rgba?\(|#', v):
                    # brilhos coloridos (roxo) desaparecem; sombras neutras ficam
                    v2 = RGBA.sub(troca_rgba, HEX.sub(troca_hex, v))
                    if v2 != v:
                        novas.append(f'{d.lower_name}:none')
                    continue
                v2 = RGBA.sub(troca_rgba, HEX.sub(troca_hex, v))
                if v2 != v:
                    novas.append(f'{d.lower_name}:{v2}')
            if novas:
                out.append(psel + '{' + ';'.join(x + ' !important' for x in novas) + '}')
        elif r.type == 'at-rule' and r.lower_at_keyword in ('media', 'supports') and r.content:
            dentro = processar(tinycss2.parse_rule_list(r.content, skip_whitespace=True, skip_comments=True))
            if dentro:
                out.append(f'@{r.lower_at_keyword} {tinycss2.serialize(r.prelude).strip()}{{\n' + '\n'.join(dentro) + '\n}')
    return out


linhas = processar(tinycss2.parse_stylesheet(CSS, skip_whitespace=True, skip_comments=True))
destino = RAIZ / 'assets/premium-mka.css'
destino.write_text('/* GERADO por tools/gerar-premium-mka.py — não editar à mão. Assistente em azul-marinho (html.mkp). */\n'
                   + '\n'.join(linhas) + '\n', encoding='utf-8')
print(f'{len(linhas)} regras → {destino.relative_to(RAIZ)}')
