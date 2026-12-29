// IA PROJETOS (MkonPay): análise de fotografias de superfícies, plano de execução, materiais e lojas próximas.
// Só utilizadores com sessão do MkonPay. As chaves ficam aqui no servidor (variáveis de ambiente), nunca no navegador.
//
// Ações (POST JSON, com o token da sessão no cabeçalho Authorization):
//   { acao: "estado" }                                                     → configuração, fornecedores disponíveis e uso de hoje
//   { acao: "analisar", projeto_id, imagens[], tipo?, respostas?, observacoes? } → diagnóstico estruturado (validado e gravado)
//   { acao: "lojas", lat?, lon?, local?, raio_km?, tipo? }                   → lojas reais perto (Google Places ou OpenStreetMap)
//   { acao: "produtos", consultas: [{ id, q }] }                            → produtos reais à venda em Portugal (imagem, loja, preço)
//   { acao: "roteiro", projeto_id }                                         → guião do vídeo tutorial escrito pela IA a partir da análise guardada
//   { acao: "narrar", projeto_id, cena }                                    → voz (narração) de uma cena desse guião
//
// Fornecedores de IA (adaptadores; a ordem vem de ia_config.fornecedores; só entram os que têm chave):
//   gemini      GEMINI_API_KEY        (modelo em ia_config.modelos.gemini, com reservas automáticas)
//   openai      OPENAI_API_KEY        (modelo em ia_config.modelos.openai)
//   openrouter  OPENROUTER_API_KEY    (modelo em ia_config.modelos.openrouter)
// Lojas: GOOGLE_MAPS_API_KEY (Places API, opcional); sem ela usa OpenStreetMap (Nominatim + Overpass).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@^2.100.0";
// base64 sem dependências externas
function encodeBase64(b: Uint8Array): string { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const SB_URL = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const UA = "MkonPay-IA-Projetos/1.0 (mkonpay.vercel.app)";

/* ---------------- esquema da resposta da IA ---------------- */
const ETAPAS = ["protecao", "limpeza", "reparacao", "tratamento", "primario", "pintura", "execucao", "acabamento", "ferramentas"];
// setores da construção civil (a mesma lista que a app mostra no início); cada análise é classificada num deles
const SETORES: Record<string, [string, string]> = {
  pintura: ["Pintura", "pinturas interiores e exteriores: preparação do suporte, tratamento de fissuras, humidade e bolor, primário, tinta e acabamento"],
  canalizacao: ["Canalização", "redes de água e esgoto, torneiras, autoclismos, sifões, esquentadores e termoacumuladores, fugas, entupimentos, pressão e materiais de tubagem (multicamada, PPR, PVC); avisa sempre para fechar a água e para o gás exigir técnico credenciado"],
  alvenaria: ["Pedreiro e alvenaria", "paredes de tijolo e bloco, rebocos, betão, fissuras, demolições parciais, regularização, argamassas e cimento-cola"],
  eletricidade: ["Eletricidade", "quadros elétricos, disjuntores e diferenciais, tomadas, interruptores, iluminação, cablagem e tubagem; desligar a corrente antes de qualquer trabalho; instalações e alterações ao quadro só por eletricista credenciado e conforme as regras técnicas (RTIEBT)"],
  carpintaria: ["Carpintaria", "portas, rodapés, roupeiros, cozinhas, soalho de madeira, estruturas de madeira, ferragens, vernizes e óleos; sinais de caruncho e humidade na madeira"],
  pladur: ["Pladur e tetos falsos", "gesso cartonado: perfis, placas (normal, hidrófuga, corta-fogo), parafusos, fita e massa de juntas, isolamento acústico em lã mineral, tetos falsos e sancas"],
  azulejos: ["Ladrilhos e azulejos", "cerâmica, porcelanato, cimento-cola, juntas, impermeabilização em zonas húmidas, nivelamento, cortes e remates"],
  pavimentos: ["Pavimentos", "flutuante, vinílico, madeira, microcimento: regularização do suporte, base acústica, rodapés, transições e humidade do pavimento"],
  impermeabilizacao: ["Impermeabilização", "terraços, coberturas planas, varandas, caves, casas de banho: membranas, telas, primários, juntas e escoamentos; investigar sempre a origem da água"],
  telhados: ["Telhados e coberturas", "telhas, caleiras, rufos, beirados, painel sandwich, impermeabilização; trabalho em altura exige linha de vida, arnês e EPI"],
  capoto: ["Isolamento térmico (capoto)", "sistema ETICS: placas EPS/XPS/lã, cola, buchas, rede, reboco armado, primário e acabamento; pontes térmicas e humidades"],
  serralharia: ["Serralharia", "grades, portões, corrimãos, estruturas metálicas, ferrugem, soldadura, decapagem, primário anticorrosivo e esmalte"],
  caixilharia: ["Janelas e caixilharia", "alumínio, PVC e madeira: vidros, vedantes, silicones, estores, infiltrações pelas janelas, condensações e afinações"],
  avac: ["Climatização (AVAC)", "ar condicionado, bombas de calor, ventilação, exaustão, condensados e manutenção de filtros; gases fluorados só por técnico certificado"],
  limpeza_obra: ["Limpeza pós-obra", "remoção de pó fino, restos de tinta, cimento, silicone e cola, autocolantes, vidros e caixilhos, pavimentos, sanitários e cozinha; resíduos de obra e entulho"],
  limpeza_casa: ["Limpeza residencial", "limpeza diária e profunda: cozinha, casas de banho, quartos, sala, pavimentos, vidros, eletrodomésticos, pó, gordura, calcário, bolor, roupa, loiça e arrumação"],
  jardinagem: ["Jardins e exteriores", "relva, sebes, árvores, rega, pavimentos exteriores, muros, limpeza de terrenos e lavagem a pressão"],
  demolicao: ["Demolição e remoção", "demolições, desmontagens, remoção de entulho e de materiais, contentores, proteção de zonas vizinhas e possível amianto (só empresa autorizada)"],
  remodelacao: ["Remodelação geral", "obras com várias especialidades: ordem dos trabalhos, especialidades envolvidas e coordenação"],
};
const setorDe = (k: unknown) => SETORES[String(k || "")] ? String(k) : "";
const S = (d: string) => ({ type: "STRING", description: d });
const N = (d: string) => ({ type: "NUMBER", description: d });
const ARR = (items: unknown, d = "") => ({ type: "ARRAY", items, description: d });
const OBJ = (properties: Record<string, unknown>, required: string[]) => ({ type: "OBJECT", properties, required });
const PASSO = OBJ({ passo: S("ação curta"), detalhe: S("como fazer, com cuidados") }, ["passo", "detalhe"]);
const ESQUEMA = OBJ({
  superficie: OBJ({
    tipo: S("parede, teto, fachada, divisão, pavimento, madeira, metal…"),
    material_provavel: S("reboco, gesso, pladur, betão, madeira, metal, azulejo ou indeterminado"),
    interior_exterior: { type: "STRING", enum: ["interior", "exterior", "indeterminado"] },
    estado_geral: { type: "STRING", enum: ["bom", "razoavel", "degradado", "muito_degradado", "indeterminado"] },
    confianca: N("0 a 1"),
  }, ["tipo", "material_provavel", "interior_exterior", "estado_geral", "confianca"]),
  resumo: S("2 a 4 frases sobre o estado aparente"),
  problemas_visiveis: ARR(OBJ({
    problema: S("nome curto: fissura, tinta descascada, bolhas, mancha, sinais de humidade, possível bolor, sujidade…"),
    descricao: S("o que se vê na fotografia"), localizacao: S("onde na imagem"),
    gravidade: { type: "STRING", enum: ["baixa", "media", "alta"] }, imagem: N("número da fotografia, a começar em 1"),
  }, ["problema", "descricao", "gravidade"]), "só o que é efetivamente visível"),
  hipoteses: ARR(OBJ({
    hipotese: S("causa possível"), fundamento: S("porque é compatível com o que se vê"),
    confianca: N("0 a 1"), como_confirmar: S("o que verificar no local"),
  }, ["hipotese", "fundamento", "confianca", "como_confirmar"])),
  confianca_geral: N("0 a 1"),
  informacao_a_confirmar: ARR(S("dado em falta")),
  perguntas: ARR(S("pergunta curta ao profissional que melhoraria a análise")),
  fotografias_adicionais: ARR(S("fotografia que ajudaria")),
  inspecao_presencial: OBJ({ recomendada: { type: "BOOLEAN" }, motivo: S("porquê") }, ["recomendada", "motivo"]),
  avisos_seguranca: ARR(S("aviso técnico ou de segurança")),
  plano: OBJ({
    preparacao: ARR(PASSO), tratamento: ARR(PASSO),
    primario: OBJ({ necessario: { type: "BOOLEAN" }, tipo: S("tipo genérico de primário"), motivo: S("compatibilidade com o suporte"), condicoes: S("condições de aplicação") }, ["necessario", "tipo", "motivo"]),
    pintura: OBJ({ tipo_tinta: S("tipo genérico"), acabamento: S("mate, acetinado…"), demaos: N("número estimado"), secagem: S("respeitar a ficha técnica do fabricante"), ferramentas: ARR(S("ferramenta")), condicoes: S("temperatura, humidade, ventilação") }, ["tipo_tinta", "acabamento", "demaos", "secagem", "ferramentas", "condicoes"]),
    resultado_esperado: S("acabamento pretendido"),
  }, ["preparacao", "tratamento", "primario", "pintura", "resultado_esperado"]),
  materiais: ARR(OBJ({
    etapa: { type: "STRING", enum: ETAPAS }, categoria: S("categoria"), nome: S("nome GENÉRICO, sem marca"),
    finalidade: S("para que serve"), superficie: S("superfície compatível"),
    unidade: S("L, kg, un, m, rolo…"), rendimento_tipico: S("ex.: 10-12 m²/L por demão; ou 'confirmar na ficha técnica'"),
    observacoes: S("notas técnicas"), alternativas: S("alternativas compatíveis"),
    quantidade_sugerida: N("quantidade estimada a comprar, na unidade indicada, para a área estimada (0 se impossível)"),
    embalagem_sugerida: S("embalagem comum em Portugal a comprar, ex.: '1 lata de 15 L', '2 latas de 4 L', '1 balde de 5 kg', '3 rolos de fita 48 mm', '1 un'"),
    base_calculo: S("como chegaste à quantidade: área, demãos, rendimento típico, desperdício"),
  }, ["etapa", "categoria", "nome", "finalidade", "unidade", "quantidade_sugerida", "embalagem_sugerida", "base_calculo"])),
  area_estimada_m2: OBJ({ valor: N("área visível aproximada, ou 0 se impossível"), confianca: N("0 a 1"), nota: S("como foi estimada") }, ["valor", "confianca", "nota"]),
  fotos_analise: ARR(OBJ({
    imagem: N("número da fotografia, a começar em 1"),
    descricao: S("descrição DETALHADA do que se vê nesta fotografia: divisão ou zona, materiais, estado, sujidade, objetos e tudo o que é relevante para o trabalho"),
    elementos: ARR(S("elemento visível relevante, com a sua posição (ex.: 'tomada dupla junto à bancada, à direita')")),
  }, ["imagem", "descricao", "elementos"]), "uma entrada por cada fotografia"),
  inventario: ARR(OBJ({
    item: S("objeto, utensílio, móvel, equipamento ou elemento identificado"),
    zona: S("onde está (divisão, parede, bancada, chão…)"),
    estado: S("estado e o que se nota: sujo, gorduroso, com calcário, desarrumado, partido, a funcionar…"),
    acao: S("o que fazer com ele neste trabalho: limpar com…, arrumar em…, proteger, retirar, reparar, substituir"),
  }, ["item", "zona", "estado", "acao"]), "inventário dos objetos e elementos identificados nas fotografias (obrigatório e muito detalhado em limpezas: móveis, utensílios, eletrodomésticos, loiça, roupa, objetos fora do lugar, arrumação)"),
  etapas: ARR(OBJ({ fase: S("nome da fase própria do setor, por ordem"), passos: ARR(PASSO) }, ["fase", "passos"]), "plano de execução por fases próprias do setor escolhido (ex.: limpeza: arrumação, pó de cima para baixo, cozinha, casas de banho, pavimentos)"),
  estimativa: OBJ({ tempo: S("tempo estimado para o trabalho (ex.: '4 a 6 horas', '2 dias')"), pessoas: N("número de pessoas recomendado"), nota: S("em que se baseia a estimativa") }, ["tempo", "pessoas", "nota"]),
  analise_trabalho: OBJ({
    entendimento: S("o trabalho pretendido, resumido pelas tuas palavras (vazio se não foi descrito)"),
    adequacao: { type: "STRING", enum: ["adequado", "adequado_com_condicoes", "nao_recomendado", "sem_descricao"] },
    avaliacao: S("se o trabalho descrito resolve o que se vê nas fotografias, e porquê"),
    trabalhos_previos: ARR(S("o que tem de ser feito antes do trabalho descrito")),
    pontos_atencao: ARR(S("risco, limitação ou cuidado específico deste trabalho")),
    sugestoes: ARR(S("melhoria ou alternativa ao trabalho descrito")),
  }, ["entendimento", "adequacao", "avaliacao", "trabalhos_previos", "pontos_atencao", "sugestoes"]),
}, ["superficie", "resumo", "problemas_visiveis", "hipoteses", "confianca_geral", "informacao_a_confirmar", "perguntas", "inspecao_presencial", "avisos_seguranca", "plano", "materiais", "area_estimada_m2", "fotos_analise", "inventario", "etapas", "estimativa", "analise_trabalho"]);

const INSTRUCOES = `És um técnico sénior de construção civil, remodelação, manutenção e limpeza de edifícios em Portugal, a apoiar um profissional do setor indicado.
Analisa as fotografias e responde APENAS com o JSON pedido, em português de Portugal, com unidades métricas.
Regras obrigatórias:
- Separa sempre o que é EFETIVAMENTE VISÍVEL (problemas_visiveis) das HIPÓTESES (com grau de confiança de 0 a 1 e como confirmar no local).
- Uma fotografia não permite diagnosticar com certeza problemas ocultos: uma mancha pode ser compatível com humidade, mas não indica a origem da infiltração.
- Nunca recomendes pintar por cima de humidade, bolor, sais ou infiltrações sem primeiro investigar e resolver a causa; nesses casos recomenda inspeção presencial.
- Fissuras com abertura, em escada, diagonais a partir de vãos ou com desnível podem ser estruturais: avisa e recomenda avaliação por técnico qualificado.
- Não inventes marcas, produtos comerciais, preços, rendimentos exatos nem especificações: usa nomes genéricos (ex.: "primário acrílico fixador para reboco") e manda confirmar na ficha técnica do fabricante.
- Não recomendes misturar produtos químicos de limpeza. Indica ventilação, EPI e leitura das fichas de segurança quando relevante.
- Não indiques um produto só pelo aspeto visual: diz que a compatibilidade com o suporte deve ser confirmada.
- Se faltarem dados importantes (material do suporte, interior/exterior, área), coloca perguntas curtas e diz que fotografias adicionais ajudariam.
- Estima a área das superfícies a tratar a partir das fotografias (usa portas, janelas, tomadas, azulejos e pessoas como referência de escala; uma porta interior tem cerca de 0,80 x 2,00 m) e indica a confiança em area_estimada_m2. Se o profissional indicar medidas, usa-as.
- Para CADA material e ferramenta calcula a quantidade a comprar para essa área (tintas e primários: área x demãos / rendimento típico, mais 10% de desperdício; massas: kg por m2 da zona a reparar; ferramentas: número de unidades para uma equipa) e sugere a embalagem comum à venda em Portugal (tintas: 0,75 L, 2,5 L, 4 L, 5 L, 15 L; massas: 1 kg, 5 kg, 15 kg, 25 kg; fita: rolos). Explica a base do cálculo em base_calculo. São estimativas: diz que devem ser confirmadas no local.
- Se a imagem não mostrar uma superfície de construção, diz isso no resumo, com confiança baixa, e não inventes problemas.
- Analisa a imagem de forma real e completa: se for uma casa inteira ou uma fachada, observa todos os elementos visíveis (paredes, pinturas, rebocos, telhado, beirados, caleiras, caixilharia, varandas, muros, soleiras, sinais de humidade e fissuras) e indica em que zona da imagem está cada problema.
- Se o profissional descrever o trabalho que vai fazer no imóvel, analisa essa descrição em "analise_trabalho": se é adequada ao que se vê, o que tem de ser feito antes, os riscos e as melhorias. O plano de execução e os materiais devem servir esse trabalho, sem deixar de tratar primeiro os problemas encontrados.
- Se não houver descrição, usa "sem_descricao" em analise_trabalho.adequacao e propõe tu o trabalho mais adequado ao que se vê.
- Descreve CADA fotografia em pormenor em "fotos_analise": 4 a 8 frases sobre a zona, os materiais, o estado e tudo o que lá está, e pelo menos 8 "elementos" com a posição de cada um na imagem (à esquerda, ao centro, no canto…).
- Lista em "inventario" CADA objeto e elemento que vês, um por linha (não agrupes: "pratos sujos na banca", "frigideira com gordura no fogão", "garrafas no parapeito"…), com a zona, o estado e o que fazer. Em LIMPEZAS o inventário é obrigatório e exaustivo (normalmente 15 a 40 linhas): móveis, utensílios, eletrodomésticos, loiça, têxteis, lixo, objetos fora do lugar, cada superfície e o tipo de sujidade (pó, gordura, calcário, manchas, bolor, restos de obra), e onde arrumar cada coisa. Noutros setores lista os elementos técnicos visíveis (tomadas, tubos, torneiras, juntas, fissuras, caixilhos…).
- Nas limpezas, as "etapas" devem ter fases e passos concretos por zona (arrumar e separar o lixo, loiça, bancadas, fogão e exaustor, eletrodomésticos, armários, vidros, pavimento, verificação final), com os produtos a usar em cada passo.
- O plano em "etapas" usa as fases próprias do setor escolhido, por ordem lógica. O campo "plano" (preparação, tratamento, primário, pintura) é para pintura: noutros setores preenche preparação e tratamento com o essencial, primario.necessario=false e em pintura escreve "não aplicável" quando não houver pintura.
- Em limpezas, os materiais são produtos e equipamentos de limpeza com os nomes usados nos supermercados portugueses (ex.: "desengordurante multiusos", "anticalcário", "lixívia", "limpa-vidros", "detergente para pavimentos", "panos de microfibra", "esfregona", "aspirador"); nunca recomendes misturar lixívia com amoníaco ou ácidos; indica luvas e ventilação.
- Usa a etapa "execucao" para os materiais do trabalho principal de setores que não são pintura (canalização, eletricidade, pladur, limpeza…) e "acabamento" para os remates finais.
- Estima o tempo e o número de pessoas em "estimativa".
- A lista de materiais deve cobrir TODA a análise e todo o plano: proteção, limpeza, reparação de cada problema encontrado, tratamento, primário, pintura e acabamento, e as ferramentas e EPI necessários. Cada nome de material deve ser o termo genérico com que o produto é vendido nas lojas portuguesas (ex.: "massa de reparação para fissuras", "solução anti-bolor", "tinta plástica mate interior", "rolo de pintura antigota 22 cm", "fita de pintor"), para que a app o possa pesquisar no mercado.`;

/* ---------------- validação/normalização da resposta ---------------- */
const txt = (v: unknown, n = 600) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const num01 = (v: unknown) => { const x = Number(v); return isFinite(x) ? Math.max(0, Math.min(1, x > 1 ? x / 100 : x)) : 0; };
const lista = <T>(v: unknown, f: (x: Record<string, unknown>) => T | null, max = 20): T[] =>
  (Array.isArray(v) ? v : []).slice(0, max).map((x) => (x && typeof x === "object" ? f(x as Record<string, unknown>) : typeof x === "string" ? f({ _: x }) : null)).filter((x): x is T => x !== null);
const strs = (v: unknown, max = 10) => (Array.isArray(v) ? v : []).map((x) => txt(x, 300)).filter(Boolean).slice(0, max);
function normalizar(r: Record<string, unknown>) {
  const sup = (r.superficie || {}) as Record<string, unknown>;
  const plano = (r.plano || {}) as Record<string, unknown>;
  const pri = (plano.primario || {}) as Record<string, unknown>, pin = (plano.pintura || {}) as Record<string, unknown>;
  const passos = (v: unknown) => lista(v, (x) => { const p = txt(x.passo || x._, 160); return p ? { passo: p, detalhe: txt(x.detalhe, 600) } : null; }, 14);
  const insp = (r.inspecao_presencial || {}) as Record<string, unknown>;
  const area = (r.area_estimada_m2 || {}) as Record<string, unknown>;
  const at = (r.analise_trabalho || {}) as Record<string, unknown>;
  const est = (r.estimativa || {}) as Record<string, unknown>;
  const out = {
    superficie: {
      tipo: txt(sup.tipo, 60) || "indeterminado", material_provavel: txt(sup.material_provavel, 60) || "indeterminado",
      interior_exterior: ["interior", "exterior"].includes(String(sup.interior_exterior)) ? String(sup.interior_exterior) : "indeterminado",
      estado_geral: ["bom", "razoavel", "degradado", "muito_degradado"].includes(String(sup.estado_geral)) ? String(sup.estado_geral) : "indeterminado",
      confianca: num01(sup.confianca),
    },
    resumo: txt(r.resumo, 1200),
    problemas_visiveis: lista(r.problemas_visiveis, (x) => { const p = txt(x.problema || x._, 80); return p ? { problema: p, descricao: txt(x.descricao, 400), localizacao: txt(x.localizacao, 160), gravidade: ["baixa", "media", "alta"].includes(String(x.gravidade)) ? String(x.gravidade) : "media", imagem: Math.max(0, Math.round(Number(x.imagem) || 0)) } : null; }),
    hipoteses: lista(r.hipoteses, (x) => { const h = txt(x.hipotese || x._, 200); return h ? { hipotese: h, fundamento: txt(x.fundamento, 400), confianca: num01(x.confianca), como_confirmar: txt(x.como_confirmar, 300) } : null; }, 12),
    confianca_geral: num01(r.confianca_geral),
    informacao_a_confirmar: strs(r.informacao_a_confirmar), perguntas: strs(r.perguntas, 6), fotografias_adicionais: strs(r.fotografias_adicionais, 6),
    inspecao_presencial: { recomendada: insp.recomendada === true || insp.recomendada === "true", motivo: txt(insp.motivo, 400) },
    avisos_seguranca: strs(r.avisos_seguranca, 10),
    plano: {
      preparacao: passos(plano.preparacao), tratamento: passos(plano.tratamento),
      primario: { necessario: pri.necessario === true || pri.necessario === "true", tipo: txt(pri.tipo, 160), motivo: txt(pri.motivo, 300), condicoes: txt(pri.condicoes, 300) },
      pintura: { tipo_tinta: txt(pin.tipo_tinta, 160), acabamento: txt(pin.acabamento, 80), demaos: Math.max(0, Math.min(6, Math.round(Number(pin.demaos) || 0))), secagem: txt(pin.secagem, 200) || "Respeitar a ficha técnica do fabricante.", ferramentas: strs(pin.ferramentas, 15), condicoes: txt(pin.condicoes, 300) },
      resultado_esperado: txt(plano.resultado_esperado, 400),
    },
    materiais: lista(r.materiais, (x) => { const n = txt(x.nome || x._, 200); return n ? { etapa: ETAPAS.includes(String(x.etapa)) ? String(x.etapa) : "ferramentas", categoria: txt(x.categoria, 60), nome: n, finalidade: txt(x.finalidade, 200), superficie: txt(x.superficie, 120), unidade: txt(x.unidade, 20) || "un", rendimento_tipico: txt(x.rendimento_tipico, 120), observacoes: txt(x.observacoes, 300), alternativas: txt(x.alternativas, 200), quantidade_sugerida: Math.max(0, Math.round((Number(x.quantidade_sugerida) || 0) * 100) / 100), embalagem_sugerida: txt(x.embalagem_sugerida, 120), base_calculo: txt(x.base_calculo, 300) } : null; }, 40),
    area_estimada_m2: { valor: Math.max(0, Number(area.valor) || 0), confianca: num01(area.confianca), nota: txt(area.nota, 200) },
    fotos_analise: lista(r.fotos_analise, (x) => { const d = txt(x.descricao || x._, 1500); return d ? { imagem: Math.max(1, Math.round(Number(x.imagem) || 1)), descricao: d, elementos: strs(x.elementos, 20) } : null; }, 8),
    inventario: lista(r.inventario, (x) => { const it = txt(x.item || x._, 120); return it ? { item: it, zona: txt(x.zona, 80), estado: txt(x.estado, 200), acao: txt(x.acao, 240) } : null; }, 60),
    etapas: lista(r.etapas, (x) => { const f = txt(x.fase || x._, 80); return f ? { fase: f, passos: passos(x.passos) } : null; }, 10),
    estimativa: { tempo: txt(est.tempo, 80), pessoas: Math.max(0, Math.min(30, Math.round(Number(est.pessoas) || 0))), nota: txt(est.nota, 300) },
    analise_trabalho: {
      entendimento: txt(at.entendimento, 500),
      adequacao: ["adequado", "adequado_com_condicoes", "nao_recomendado", "sem_descricao"].includes(String(at.adequacao)) ? String(at.adequacao) : "sem_descricao",
      avaliacao: txt(at.avaliacao, 900), trabalhos_previos: strs(at.trabalhos_previos, 10), pontos_atencao: strs(at.pontos_atencao, 10), sugestoes: strs(at.sugestoes, 8),
    },
  };
  if (!out.resumo || (!out.problemas_visiveis.length && !out.plano.preparacao.length && !out.etapas.length && !out.materiais.length)) throw new Error("resposta_incompleta");
  return out;
}
function extrairJSON(s: string) {
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("sem_json");
  return JSON.parse(s.slice(a, b + 1));
}

/* ---------------- adaptadores de IA ---------------- */
type Img = { mime: string; b64: string };
type Saida = { dados: Record<string, unknown>; modelo: string; tin?: number; tout?: number };
// USD por 1 milhão de tokens [entrada, saída]: só para o painel do administrador estimar custos
const PRECO_1M: Record<string, [number, number]> = { gemini: [0.3, 2.5], openai: [0.15, 0.6], openrouter: [0.3, 2.5] };

// cada modelo tem um tempo máximo; se estiver sobrecarregado (503/429) passa logo ao seguinte
const TEMPO_GEMINI: Record<string, number> = { "gemini-3.5-flash": 50000, "gemini-3.1-flash-lite": 35000, "gemini-flash-latest": 40000 };
async function gemini(key: string, modelos: string[], texto: string, imgs: Img[]): Promise<Saida> {
  let ultimo = "";
  for (const m of modelos) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: "POST", signal: AbortSignal.timeout(TEMPO_GEMINI[m] || 45000), headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCOES }] },
        contents: [{ role: "user", parts: [...imgs.map((i) => ({ inline_data: { mime_type: i.mime, data: i.b64 } })), { text: texto }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema: ESQUEMA, temperature: 0.2 },
      }),
    }).catch((e) => { ultimo = `${m} ${e}`; return null; });
    if (!r) continue;
    if (!r.ok) { ultimo = `${m} ${r.status} ${(await r.text()).slice(0, 180)}`; continue; }
    const d = await r.json();
    const t = (d?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("");
    if (!t) { ultimo = `${m} sem texto (${d?.candidates?.[0]?.finishReason || d?.promptFeedback?.blockReason || "?"})`; continue; }
    try { return { dados: extrairJSON(t), modelo: m, tin: d?.usageMetadata?.promptTokenCount, tout: d?.usageMetadata?.candidatesTokenCount }; }
    catch { ultimo = `${m} json_invalido`; }
  }
  throw new Error("gemini: " + ultimo);
}
async function openaiLike(url: string, key: string, modelo: string, texto: string, imgs: Img[], extra: Record<string, string> = {}): Promise<Saida> {
  const r = await fetch(url, {
    method: "POST", signal: AbortSignal.timeout(75000), headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, ...extra },
    body: JSON.stringify({
      model: modelo, temperature: 0.2, response_format: { type: "json_object" },
      messages: [
        { role: "system", content: INSTRUCOES + "\nResponde só com um objeto JSON com esta estrutura (tipos em maiúsculas): " + JSON.stringify(ESQUEMA) },
        { role: "user", content: [...imgs.map((i) => ({ type: "image_url", image_url: { url: `data:${i.mime};base64,${i.b64}` } })), { type: "text", text: texto }] },
      ],
    }),
  });
  if (!r.ok) throw new Error(`${modelo} ${r.status} ${(await r.text()).slice(0, 180)}`);
  const d = await r.json();
  return { dados: extrairJSON(String(d?.choices?.[0]?.message?.content || "")), modelo, tin: d?.usage?.prompt_tokens, tout: d?.usage?.completion_tokens };
}

/* ---------------- apoio ---------------- */
function admin(): SupabaseClient { return createClient(SB_URL, SR, { auth: { persistSession: false } }); }
async function utilizador(req: Request) {
  const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return null;
  const { data } = await admin().auth.getUser(tok);
  if (!data?.user) return null;
  // o dono do sistema é decidido pela própria base de dados (função is_dono), com a sessão do utilizador
  const doUtilizador = createClient(SB_URL, ANON, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${tok}` } } });
  const { data: dono } = await doUtilizador.rpc("is_dono");
  return { id: data.user.id, dono: dono === true };
}
async function planoDe(db: SupabaseClient, uid: string, dono: boolean) {
  if (dono) return { plano: "dono", ativo: true };
  const { data: c } = await db.from("contas").select("plano,estado,teste_ate,pago_ate").eq("user_id", uid).maybeSingle();
  if (!c) return { plano: "bronze", ativo: false };
  const ativo = (c.estado === "ativo" && (!c.pago_ate || Date.parse(c.pago_ate) + 6 * 864e5 > Date.now())) || (c.estado === "teste" && Date.parse(c.teste_ate) > Date.now());
  return { plano: c.estado === "teste" ? "teste" : (c.plano || "bronze"), ativo };
}
async function config(db: SupabaseClient) {
  const { data } = await db.from("ia_config").select("*").eq("id", 1).maybeSingle();
  return data || { ativo: true, fornecedores: ["gemini", "openai", "openrouter"], modelos: {}, limites: { teste: 3, bronze: 5, prata: 15, ouro: 40 }, max_imagens: 6 };
}
async function usoHoje(db: SupabaseClient, uid: string, acao = "analisar") {
  const ini = new Date(); ini.setUTCHours(0, 0, 0, 0);
  const { count } = await db.from("ia_uso").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("acao", acao).eq("ok", true).gte("created_at", ini.toISOString());
  return count || 0;
}
const disponiveis = (): Record<string, boolean> => ({ gemini: !!Deno.env.get("GEMINI_API_KEY"), openai: !!Deno.env.get("OPENAI_API_KEY"), openrouter: !!Deno.env.get("OPENROUTER_API_KEY"), google_places: !!Deno.env.get("GOOGLE_MAPS_API_KEY"), produtos_serpapi: !!Deno.env.get("SERPAPI_KEY") });
const km = (a: number, b: number, c: number, d: number) => { const R = 6371, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

/* ---------------- lojas ---------------- */
type Loja = { nome: string; tipo: string; morada: string; lat: number; lon: number; distancia_km: number; site: string; telefone: string; fonte: string };
async function geocodificar(local: string) {
  const r = await fetch("https://nominatim.openstreetmap.org/search?" + new URLSearchParams({ q: local, format: "json", limit: "1", "accept-language": "pt" }), { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
  const d = r.ok ? await r.json() : [];
  if (!d[0]) return null;
  return { lat: Number(d[0].lat), lon: Number(d[0].lon), nome: String(d[0].display_name || local) };
}
const OVERPASS = ["https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
// Nominatim (OpenStreetMap): pesquisa por categoria dentro de uma caixa à volta do ponto; fiável a partir de servidores na nuvem
const FRASES_LOJA: Record<string, string[]> = {
  todas: ["hardware store", "paint shop", "DIY store", "building materials", "supermarket", "variety store", "department store"],
  tintas: ["paint shop", "hardware store"],
  construcao: ["building materials", "DIY store", "hardware store"],
  ferramentas: ["hardware store", "DIY store", "variety store"],
  // supermercados (têm secção de bricolage e de limpeza) e lojas chinesas / bazares (ferramentas, limpeza, utilidades)
  supermercados: ["supermarket", "hypermarket", "department store"],
  bazar: ["variety store", "houseware store", "general store"],
  limpeza: ["supermarket", "variety store", "chemist", "houseware store"],
};
const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
async function lojasNominatim(lat: number, lon: number, raio: number, tipo: string): Promise<Loja[]> {
  const dLat = raio / 111, dLon = raio / (111 * Math.max(0.2, Math.cos(lat * Math.PI / 180)));
  const caixa = [lon - dLon, lat + dLat, lon + dLon, lat - dLat].map((x) => x.toFixed(5)).join(",");
  const vistos = new Set<string>(), out: Loja[] = [];
  const frases = FRASES_LOJA[tipo] || FRASES_LOJA.todas;
  for (let i = 0; i < frases.length; i++) {
    if (i) await espera(1100); // regra do Nominatim: no máximo 1 pedido por segundo
    const r = await fetch("https://nominatim.openstreetmap.org/search?" + new URLSearchParams({ q: frases[i], viewbox: caixa, bounded: "1", format: "jsonv2", limit: "40", addressdetails: "1", extratags: "1", "accept-language": "pt" }), { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (!r || !r.ok) continue;
    // deno-lint-ignore no-explicit-any
    for (const p of (await r.json().catch(() => [])) as any[]) {
      if (p.category !== "shop" || !p.name || vistos.has(p.osm_type + p.osm_id)) continue;
      vistos.add(p.osm_type + p.osm_id);
      const a = p.address || {}, x = p.extratags || {}, la = Number(p.lat), lo = Number(p.lon);
      const rua = a.road ? a.road + (a.house_number ? " " + a.house_number : "") : "";
      const dist = Math.round(km(lat, lon, la, lo) * 10) / 10;
      if (dist > raio) continue;
      out.push({ nome: p.name, tipo: p.type || "", morada: [rua, a.postcode, a.city || a.town || a.village].filter(Boolean).join(", "), lat: la, lon: lo, distancia_km: dist, site: x.website || x["contact:website"] || "", telefone: x.phone || x["contact:phone"] || "", fonte: "OpenStreetMap" });
    }
  }
  return out.sort((a, b) => a.distancia_km - b.distancia_km).slice(0, 40);
}
async function lojasOSM(lat: number, lon: number, raio: number, tipo: string): Promise<Loja[]> {
  const filtros: Record<string, string[]> = {
    todas: ['shop~"^(doityourself|hardware|paint|trade|building_materials|supermarket|variety_store|department_store|general|houseware)$"'],
    tintas: ['shop="paint"'], construcao: ['shop~"^(doityourself|trade|building_materials|hardware)$"'], ferramentas: ['shop~"^(hardware|tool_hire|doityourself|variety_store)$"'],
    supermercados: ['shop~"^(supermarket|department_store)$"'], bazar: ['shop~"^(variety_store|general|houseware)$"'], limpeza: ['shop~"^(supermarket|variety_store|chemist|houseware|general)$"'],
  };
  const f = filtros[tipo] || filtros.todas, R = Math.round(raio * 1000);
  const q = `[out:json][timeout:20];(${f.map((x) => `nwr[${x}](around:${R},${lat},${lon});`).join("")});out center tags 80;`;
  // o servidor principal (overpass-api.de) recusa pedidos vindos de servidores na nuvem (406): usa espelhos públicos primeiro
  // deno-lint-ignore no-explicit-any
  let d: any = null, ultimo = "";
  for (const base of OVERPASS) {
    try {
      const r = await fetch(base + "?data=" + encodeURIComponent(q), { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(9000) });
      if (!r.ok) { ultimo = `${base} ${r.status}`; continue; }
      d = await r.json(); break;
    } catch (e) { ultimo = `${base} ${String(e).slice(0, 80)}`; }
  }
  if (!d) throw new Error("overpass " + ultimo);
  // deno-lint-ignore no-explicit-any
  return (d.elements || []).map((e: any) => {
    const t = e.tags || {}, la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
    if (!t.name || la == null) return null;
    const rua = t["addr:street"] ? t["addr:street"] + (t["addr:housenumber"] ? " " + t["addr:housenumber"] : "") : "";
    const morada = [rua, t["addr:postcode"], t["addr:city"]].filter(Boolean).join(", ");
    return { nome: t.name, tipo: t.shop || "", morada, lat: la, lon: lo, distancia_km: Math.round(km(lat, lon, la, lo) * 10) / 10, site: t.website || t["contact:website"] || "", telefone: t.phone || t["contact:phone"] || "", fonte: "OpenStreetMap" };
  }).filter(Boolean).sort((a: Loja, b: Loja) => a.distancia_km - b.distancia_km).slice(0, 40);
}
async function lojasGoogle(key: string, lat: number, lon: number, raio: number, tipo: string): Promise<Loja[]> {
  const termo = tipo === "tintas" ? "loja de tintas" : tipo === "ferramentas" ? "loja de ferramentas" : tipo === "supermercados" ? "supermercado" : tipo === "bazar" ? "loja chinesa bazar" : tipo === "limpeza" ? "produtos de limpeza supermercado drogaria" : "loja de materiais de construção";
  const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST", signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.location,places.websiteUri,places.nationalPhoneNumber,places.primaryType" },
    body: JSON.stringify({ textQuery: termo, languageCode: "pt", locationBias: { circle: { center: { latitude: lat, longitude: lon }, radius: Math.min(50000, raio * 1000) } }, maxResultCount: 20 }),
  });
  if (!r.ok) throw new Error("places " + r.status);
  const d = await r.json();
  // deno-lint-ignore no-explicit-any
  return (d.places || []).map((p: any) => ({ nome: p.displayName?.text || "", tipo: p.primaryType || "", morada: p.formattedAddress || "", lat: p.location?.latitude, lon: p.location?.longitude, distancia_km: Math.round(km(lat, lon, p.location?.latitude, p.location?.longitude) * 10) / 10, site: p.websiteUri || "", telefone: p.nationalPhoneNumber || "", fonte: "Google Maps" }))
    .filter((x: Loja) => x.nome).sort((a: Loja, b: Loja) => a.distancia_km - b.distancia_km);
}

/* ---------------- produtos reais à venda em Portugal (com imagem, marca, loja e preço da própria fonte) ---------------- */
// SERPAPI_KEY: Google Shopping de Portugal (gl=pt, google.pt), com imagem, loja e preço de cada produto.
// Sem esta chave não há imagens: a app mostra ligações de pesquisa nas lojas portuguesas (nada é inventado).
type Produto = { titulo: string; imagem: string; loja: string; preco: string; link: string; fonte: string };
async function produtosSerpapi(key: string, q: string): Promise<Produto[]> {
  const r = await fetch("https://serpapi.com/search.json?" + new URLSearchParams({ engine: "google_shopping", q, gl: "pt", hl: "pt", google_domain: "google.pt", location: "Portugal", api_key: key }), { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error("serpapi " + r.status);
  const d = await r.json();
  // deno-lint-ignore no-explicit-any
  return (d.shopping_results || []).slice(0, 8).map((x: any) => ({ titulo: txt(x.title, 160), imagem: String(x.thumbnail || ""), loja: txt(x.source, 60), preco: txt(x.price, 30), link: String(x.product_link || x.link || ""), fonte: "Google Shopping" }))
    .filter((x: Produto) => x.titulo && /^https:/.test(x.imagem));
}
/* ---------------- vídeo tutorial: guião escrito pela IA e narração ---------------- */
// O vídeo é montado no aparelho do utilizador (fotografias reais + guião + voz). Aqui só se escreve o guião e se gera a voz.
const TIPOS_CENA = ["abertura", "fotografia", "problemas", "trabalho", "preparacao", "tratamento", "primario", "pintura", "execucao", "materiais", "ferramentas", "seguranca", "final"];
const ESQUEMA_ROTEIRO = OBJ({
  titulo: S("título curto do tutorial"),
  cenas: ARR(OBJ({
    tipo: { type: "STRING", enum: TIPOS_CENA },
    titulo: S("título da cena, até 40 caracteres"),
    narracao: S("o que a voz diz nesta cena: 1 a 3 frases curtas, no máximo 45 palavras, em português de Portugal, a falar para o profissional"),
    pontos: ARR(S("ponto curto mostrado no ecrã, até 60 caracteres"), "0 a 4 pontos"),
    imagem: N("número da fotografia a mostrar (1 = primeira), ou 0 para nenhuma"),
  }, ["tipo", "titulo", "narracao", "pontos", "imagem"]), "8 a 14 cenas, por esta ordem: abertura, fotografias e problemas, trabalho, fases do plano, materiais, ferramentas, segurança, final"),
}, ["titulo", "cenas"]);
const INSTRUCOES_ROTEIRO = `És o técnico sénior que fez esta análise e vais apresentar um VÍDEO TUTORIAL curto (1 a 2 minutos) a um profissional de pintura e remodelação em Portugal.
Escreve o guião em JSON, em português de Portugal, com frases curtas e naturais para serem lidas em voz alta (sem símbolos, sem listas, sem abreviaturas como "m2": escreve "metros quadrados").
Regras:
- Usa SÓ o que está na análise fornecida e no que se vê nas fotografias: não inventes problemas, quantidades, marcas nem preços.
- Abertura: apresenta a obra e o objetivo do trabalho. Depois mostra as fotografias reais (indica a fotografia certa em "imagem") e explica o que se vê e onde.
- Explica o trabalho pedido e se é adequado, depois cada fase do plano de execução com os passos principais: usa as "etapas" do setor (tipo de cena "execucao") e, em pintura, preparação, tratamento, primário e pintura.
- Materiais: resume o que comprar e para quê, com as quantidades e embalagens indicadas na análise (são estimativas). Ferramentas e equipamento de proteção numa cena própria.
- Segurança: os avisos importantes. Se a análise recomenda inspeção presencial ou há suspeita de humidade, bolor ou fissuras estruturais, diz isso claramente.
- Final: lembra que é uma estimativa da IA a partir de fotografias, a confirmar no local e nas fichas técnicas dos fabricantes.
- "pontos" são textos curtos para o ecrã (até 4 por cena); "narracao" é o que a voz diz (no máximo 45 palavras por cena).`;

type Cena = { tipo: string; titulo: string; narracao: string; pontos: string[]; imagem: number };
function normalizarRoteiro(r: Record<string, unknown>, nImgs: number): { titulo: string; cenas: Cena[] } {
  const cenas = lista(r.cenas, (x) => {
    const narracao = txt(x.narracao, 420).replace(/[*#_`]/g, "");
    if (!narracao) return null;
    const im = Math.round(Number(x.imagem) || 0);
    return { tipo: TIPOS_CENA.includes(String(x.tipo)) ? String(x.tipo) : "fotografia", titulo: txt(x.titulo, 60), narracao, pontos: strs(x.pontos, 4).map((p) => p.slice(0, 70)), imagem: im >= 1 && im <= nImgs ? im : 0 };
  }, 16);
  if (cenas.length < 4) throw new Error("roteiro_incompleto");
  return { titulo: txt(r.titulo, 80) || "Tutorial da obra", cenas };
}
// sem IA disponível: guião montado diretamente a partir da análise (mesmos dados, frases simples)
// deno-lint-ignore no-explicit-any
function roteiroDaAnalise(nome: string, res: any, mats: any[], nImgs: number): { titulo: string; cenas: Cena[] } {
  const c: Cena[] = [];
  const area = res?.area_estimada_m2?.valor ? ` A área estimada é de cerca de ${Math.round(res.area_estimada_m2.valor)} metros quadrados.` : "";
  c.push({ tipo: "abertura", titulo: txt(nome, 60) || "Tutorial da obra", narracao: txt(`Tutorial da obra ${nome}. ${res?.resumo || ""}`, 400), pontos: [], imagem: nImgs ? 1 : 0 });
  const probs = (res?.problemas_visiveis || []).slice(0, 6);
  for (let i = 0; i < Math.max(1, Math.min(nImgs, 3)); i++) {
    const daFoto = probs.filter((p: { imagem?: number }) => (p.imagem || 1) === i + 1).slice(0, 3);
    if (!daFoto.length && i > 0) continue;
    c.push({ tipo: "problemas", titulo: `Fotografia ${i + 1}`, narracao: daFoto.length ? txt("Nesta fotografia vê-se " + daFoto.map((p: { problema: string; localizacao?: string }) => `${p.problema.toLowerCase()}${p.localizacao ? ", " + p.localizacao : ""}`).join("; ") + ".", 400) : "Esta é a superfície analisada.", pontos: daFoto.map((p: { problema: string }) => p.problema), imagem: nImgs ? i + 1 : 0 });
  }
  const at = res?.analise_trabalho;
  if (at?.avaliacao) c.push({ tipo: "trabalho", titulo: "O trabalho pedido", narracao: txt(at.avaliacao, 400), pontos: (at.trabalhos_previos || []).slice(0, 3), imagem: 0 });
  const fases: [string, string, unknown[]][] = [["preparacao", "Preparação", res?.plano?.preparacao || []], ["tratamento", "Tratamento", res?.plano?.tratamento || []]];
  for (const [t, nomeF, passos] of fases) {
    const ps = (passos as { passo: string; detalhe?: string }[]).slice(0, 4);
    if (ps.length) c.push({ tipo: t, titulo: nomeF, narracao: txt(`${nomeF}: ` + ps.map((p) => p.passo).join(", ") + ".", 400), pontos: ps.map((p) => p.passo), imagem: 0 });
  }
  const pri = res?.plano?.primario;
  if (pri?.necessario) c.push({ tipo: "primario", titulo: "Primário", narracao: txt(`Aplicar ${pri.tipo}. ${pri.motivo || ""}`, 400), pontos: [pri.tipo].filter(Boolean), imagem: 0 });
  const pin = res?.plano?.pintura;
  if (pin?.tipo_tinta) c.push({ tipo: "pintura", titulo: "Pintura", narracao: txt(`Pintar com ${pin.tipo_tinta}, acabamento ${pin.acabamento}, em ${pin.demaos} demãos. ${pin.secagem || ""}`, 400), pontos: [pin.tipo_tinta, `${pin.demaos} demãos`].filter(Boolean), imagem: 0 });
  const comprar = mats.filter((m) => m.etapa !== "ferramentas").slice(0, 8), ferr = mats.filter((m) => m.etapa === "ferramentas").slice(0, 8);
  if (comprar.length) c.push({ tipo: "materiais", titulo: "Materiais", narracao: txt(`Para esta obra vai precisar de ${comprar.slice(0, 5).map((m) => m.nome.toLowerCase()).join(", ")}. As quantidades são estimativas para a área vista nas fotografias.${area}`, 420), pontos: [], imagem: 0 });
  if (ferr.length) c.push({ tipo: "ferramentas", titulo: "Ferramentas", narracao: txt(`Ferramentas e proteção: ${ferr.slice(0, 6).map((m) => m.nome.toLowerCase()).join(", ")}.`, 400), pontos: [], imagem: 0 });
  const av = (res?.avisos_seguranca || []).slice(0, 3);
  if (av.length || res?.inspecao_presencial?.recomendada) c.push({ tipo: "seguranca", titulo: "Atenção", narracao: txt([res?.inspecao_presencial?.recomendada ? `Recomenda-se inspeção no local: ${res.inspecao_presencial.motivo}` : "", ...av].filter(Boolean).join(" "), 420), pontos: av.map((a: string) => a.slice(0, 70)), imagem: 0 });
  c.push({ tipo: "final", titulo: "Confirme no local", narracao: "Esta análise foi feita pela inteligência artificial a partir das fotografias. Confirme as medidas e o estado da superfície no local, e siga sempre as fichas técnicas dos fabricantes. Bom trabalho!", pontos: [], imagem: 0 });
  return { titulo: txt(nome, 80) || "Tutorial da obra", cenas: c };
}
async function roteiroGemini(key: string, modelos: string[], contexto: string, imgs: Img[]): Promise<{ dados: Record<string, unknown>; modelo: string; tin?: number; tout?: number }> {
  let ultimo = "";
  for (const m of modelos) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: "POST", signal: AbortSignal.timeout(TEMPO_GEMINI[m] || 40000), headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCOES_ROTEIRO }] },
        contents: [{ role: "user", parts: [...imgs.map((i) => ({ inline_data: { mime_type: i.mime, data: i.b64 } })), { text: contexto }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema: ESQUEMA_ROTEIRO, temperature: 0.4 },
      }),
    }).catch((e) => { ultimo = `${m} ${e}`; return null; });
    if (!r) continue;
    if (!r.ok) { ultimo = `${m} ${r.status} ${(await r.text()).slice(0, 160)}`; continue; }
    const d = await r.json();
    const t = (d?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("");
    try { return { dados: extrairJSON(t), modelo: m, tin: d?.usageMetadata?.promptTokenCount, tout: d?.usageMetadata?.candidatesTokenCount }; }
    catch { ultimo = `${m} json_invalido`; }
  }
  throw new Error("gemini: " + ultimo);
}

// voz feminina (a mesma da assistente MkonPay): Gemini TTS (Leda, pt-PT) → ElevenLabs (Bella/Jessica) → OpenRouter
type Voz = { audio?: string; rate?: number; mp3?: string; via: string };
const VOZES_11 = ["hpp4J3VqNfWAUOO0d1Us" /* Bella */, "cgSgspJ2msm6clMCkdW9" /* Jessica */];
const MODELOS_TTS = ["gemini-3.1-flash-tts-preview", "gemini-3.8-flash-lite-tts"];
const pausaTTS: Record<string, number> = {};
const livre = (k: string) => !(pausaTTS[k] > Date.now());
function wavParaPcm(b: Uint8Array): { audio: string; rate: number } {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), tag = (o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  if (b.length > 44 && tag(0) === "RIFF" && tag(8) === "WAVE") {
    let o = 12, rate = 24000, canais = 1;
    while (o + 8 <= b.length) {
      const id = tag(o), tam = dv.getUint32(o + 4, true);
      if (id === "fmt ") { canais = dv.getUint16(o + 10, true); rate = dv.getUint32(o + 12, true); }
      if (id === "data") {
        let dados = b.subarray(o + 8, Math.min(b.length, o + 8 + tam));
        if (canais === 2) { const m = new Uint8Array(dados.length / 2); for (let i = 0, j = 0; i + 3 < dados.length; i += 4, j += 2) { m[j] = dados[i]; m[j + 1] = dados[i + 1]; } dados = m; }
        return { audio: encodeBase64(dados), rate };
      }
      o += 8 + tam + (tam % 2);
    }
  }
  return { audio: encodeBase64(b), rate: 24000 };
}
async function vozGemini(key: string, texto: string): Promise<Voz> {
  let ultimo = "";
  for (const m of MODELOS_TTS) {
    if (!livre(m)) continue;
    for (const comLingua of [true, false]) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST", signal: AbortSignal.timeout(25000), headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: texto }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { ...(comLingua ? { languageCode: "pt-PT" } : {}), voiceConfig: { prebuiltVoiceConfig: { voiceName: "Leda" } } } } }),
      }).catch((e) => { ultimo += ` | ${m} ${e}`; return null; });
      if (!r) break;
      if (r.status === 400 && comLingua) { ultimo += ` | ${m} 400`; continue; }
      if (!r.ok) { if (r.status === 429) pausaTTS[m] = Date.now() + 5 * 60000; ultimo += ` | ${m} ${r.status}`; break; }
      const d = await r.json();
      const p = d?.candidates?.[0]?.content?.parts?.find((x: { inlineData?: unknown }) => x.inlineData)?.inlineData;
      if (!p?.data) { ultimo += ` | ${m} sem audio`; break; }
      const mt = String(p.mimeType || "");
      if (/wav/i.test(mt)) return { ...wavParaPcm(Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0))), via: "gemini" };
      return { audio: p.data, rate: /rate=(\d+)/.test(mt) ? Number(mt.match(/rate=(\d+)/)![1]) : 24000, via: "gemini" };
    }
  }
  throw new Error("gemini-tts" + ultimo);
}
async function vozEleven(key: string, texto: string): Promise<Voz> {
  let ultimo = "";
  for (const v of VOZES_11) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v}?output_format=mp3_44100_64`, {
      method: "POST", signal: AbortSignal.timeout(20000), headers: { "Content-Type": "application/json", "xi-api-key": key, Accept: "audio/mpeg" },
      body: JSON.stringify({ text: texto, model_id: Deno.env.get("ELEVENLABS_MODEL") || "eleven_flash_v2_5", language_code: "pt", voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 } }),
    }).catch((e) => { ultimo = `${v} ${e}`; return null; });
    if (!r) continue;
    if (r.ok) { const b = new Uint8Array(await r.arrayBuffer()); if (b.length > 800) return { mp3: encodeBase64(b), via: "elevenlabs" }; ultimo = v + " curto"; continue; }
    const corpo = (await r.text()).slice(0, 160); ultimo = `${v} ${r.status} ${corpo}`;
    if (r.status === 401 || r.status === 429 || /quota|credits|limit/i.test(corpo)) { pausaTTS.eleven = Date.now() + 10 * 60000; break; }
  }
  throw new Error("elevenlabs " + ultimo);
}
async function vozOpenRouter(key: string, texto: string): Promise<Voz> {
  const r = await fetch("https://openrouter.ai/api/v1/audio/speech", {
    method: "POST", signal: AbortSignal.timeout(25000),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, "HTTP-Referer": "https://mkonpay.vercel.app", "X-Title": "MkonPay IA Projetos" },
    body: JSON.stringify({ model: "google/gemini-3.1-flash-tts-preview", input: texto, voice: "Leda", response_format: "wav", speed: 1.0 }),
  });
  if (!r.ok) throw new Error("openrouter " + r.status);
  const b = new Uint8Array(await r.arrayBuffer());
  if (b.length < 1000) throw new Error("openrouter curto");
  return { ...wavParaPcm(b), via: "openrouter" };
}
async function narrar(texto: string): Promise<Voz> {
  const erros: string[] = [];
  const g = Deno.env.get("GEMINI_API_KEY"), el = Deno.env.get("ELEVENLABS_API_KEY"), or = Deno.env.get("OPENROUTER_API_KEY");
  if (g) { try { return await vozGemini(g.trim(), texto); } catch (e) { erros.push(String(e).slice(0, 200)); } }
  if (el && livre("eleven")) { try { return await vozEleven(el.trim(), texto); } catch (e) { erros.push(String(e).slice(0, 200)); } }
  if (or) { try { return await vozOpenRouter(or.trim(), texto); } catch (e) { erros.push(String(e).slice(0, 200)); } }
  throw new Error(erros.join(" | ") || "sem_voz");
}
// vídeos por dia em cada plano (o administrador pode mudar em ia_config.limites.videos, sem alterar a base de dados)
const VIDEOS_DIA: Record<string, number> = { teste: 1, bronze: 2, prata: 5, ouro: 10 };

/* ---------------- servidor ---------------- */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);
  const db = admin();
  let uid = "", acao = "";
  try {
    const u = await utilizador(req);
    if (!u) return json({ error: "sessao", mensagem: "Entre na sua conta MkonPay para usar a IA Projetos." }, 401);
    uid = u.id;
    const body = await req.json().catch(() => ({}));
    acao = String(body.acao || "");
    const cfg = await config(db);
    const pl = await planoDe(db, uid, u.dono);
    const limite = pl.plano === "dono" ? null : Number((cfg.limites || {})[pl.plano] ?? 5);

    if (acao === "estado") {
      return json({ ativo: cfg.ativo, plano: pl.plano, dono: u.dono, conta_ativa: pl.ativo, limite_dia: limite, usados_hoje: await usoHoje(db, uid), videos_dia: pl.plano === "dono" ? null : Number(((cfg.limites || {}).videos || {})[pl.plano] ?? VIDEOS_DIA[pl.plano] ?? 1), videos_hoje: await usoHoje(db, uid, "roteiro"), max_imagens: cfg.max_imagens, fornecedores: (cfg.fornecedores || []).filter((f: string) => disponiveis()[f]), integracoes: disponiveis() });
    }

    if (acao === "lojas") {
      let lat = Number(body.lat), lon = Number(body.lon), ref = "";
      if (!isFinite(lat) || !isFinite(lon) || (lat === 0 && lon === 0) || body.lat == null) {
        const local = txt(body.local, 120);
        if (!local) return json({ error: "local", mensagem: "Indique uma localidade ou código postal, ou autorize a localização." }, 400);
        const g = await geocodificar(local);
        if (!g) return json({ error: "local_desconhecido", mensagem: "Não encontrei essa localidade." }, 404);
        lat = g.lat; lon = g.lon; ref = g.nome;
      }
      const raio = Math.max(1, Math.min(30, Number(body.raio_km) || 10)), tipo = txt(body.tipo, 20) || "todas";
      const gk = Deno.env.get("GOOGLE_MAPS_API_KEY");
      let lojas: Loja[] = [], fonte = "OpenStreetMap", aviso = "";
      if (gk) { try { lojas = await lojasGoogle(gk, lat, lon, raio, tipo); fonte = "Google Maps"; } catch (e) { aviso = String(e); } }
      if (!lojas.length) {
        try { lojas = await lojasNominatim(lat, lon, raio, tipo); fonte = "OpenStreetMap"; if (!lojas.length) lojas = await lojasOSM(lat, lon, raio, tipo).catch(() => []); }
        catch (e) { console.error("lojas", String(e)); await db.from("ia_uso").insert({ user_id: uid, acao: "lojas", ok: false, erro: String(e).slice(0, 300) }); return json({ error: "lojas_indisponivel", mensagem: "O serviço de mapas não respondeu. Tente de novo dentro de um minuto." }, 503); }
      }
      await db.from("ia_uso").insert({ user_id: uid, acao: "lojas", fornecedor: fonte, ok: true });
      return json({ origem: { lat, lon, nome: ref }, fonte, lojas, aviso });
    }

    if (acao === "produtos") {
      const consultas = (Array.isArray(body.consultas) ? body.consultas : []).slice(0, 10)
        .map((c: { id?: unknown; q?: unknown }) => ({ id: txt(c?.id, 60), q: txt(c?.q, 120) })).filter((c: { id: string; q: string }) => c.id && c.q.length > 2);
      const sk = Deno.env.get("SERPAPI_KEY");
      if (!sk) return json({ fornecedor: null, resultados: {} });
      const resultados: Record<string, Produto[]> = {}, erros: string[] = [];
      await Promise.all(consultas.map(async (c: { id: string; q: string }) => {
        try { resultados[c.id] = await produtosSerpapi(sk, c.q); }
        catch (e) { erros.push(String(e).slice(0, 120)); resultados[c.id] = []; }
      }));
      await db.from("ia_uso").insert({ user_id: uid, acao: "produtos", fornecedor: "serpapi", ok: !erros.length || Object.values(resultados).some((r) => r.length), erro: erros.join(" | ").slice(0, 500) || null });
      return json({ fornecedor: "Google Shopping", resultados });
    }

    if (acao === "roteiro") {
      if (!cfg.ativo && !u.dono) return json({ error: "desativado", mensagem: "A IA Projetos está desativada pelo administrador." }, 403);
      if (!pl.ativo) return json({ error: "conta", mensagem: "A sua conta não está ativa." }, 403);
      const limV = pl.plano === "dono" ? null : Number(((cfg.limites || {}).videos || {})[pl.plano] ?? VIDEOS_DIA[pl.plano] ?? 1);
      if (limV !== null && await usoHoje(db, uid, "roteiro") >= limV) return json({ error: "limite", mensagem: `Chegou ao limite de ${limV} vídeo(s) tutorial por dia do seu plano. Volte amanhã.` }, 429);
      const pid = txt(body.projeto_id, 40);
      const { data: proj } = await db.from("ia_projetos").select("id,user_id,nome,tipo,descricao,dados").eq("id", pid).maybeSingle();
      if (!proj || proj.user_id !== uid) return json({ error: "projeto", mensagem: "Projeto não encontrado." }, 404);
      const { data: dg } = await db.from("ia_diagnosticos").select("id,resultado,imagens").eq("projeto_id", pid).eq("user_id", uid).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!dg?.resultado) return json({ error: "sem_analise", mensagem: "Faça primeiro a análise da IA." }, 400);
      const { data: mats } = await db.from("ia_materiais").select("nome,etapa,unidade,quantidade,finalidade").eq("projeto_id", pid).eq("user_id", uid).eq("diagnostico_id", dg.id).order("ordem");
      const { data: ims } = await db.from("ia_imagens").select("id,storage_path,tipo,descricao").eq("projeto_id", pid).eq("user_id", uid).order("created_at");
      const usadas = (ims || []).filter((i) => !Array.isArray(dg.imagens) || !dg.imagens.length || dg.imagens.includes(i.id)).slice(0, 6);
      // deno-lint-ignore no-explicit-any
      const res = dg.resultado as any;
      // deno-lint-ignore no-explicit-any
      const embal = new Map((res.materiais || []).map((m: any) => [String(m.nome), m.embalagem_sugerida || ""]));
      const listaMats = (mats || []).map((m) => `- ${m.nome} (${m.etapa}): ${m.quantidade ?? "?"} ${m.unidade || ""}${embal.get(m.nome) ? ", embalagem: " + embal.get(m.nome) : ""}${m.finalidade ? ", para " + m.finalidade : ""}`).join("\n");
      const contexto = [
        `Obra: ${txt(proj.nome, 120)}`, setorDe(proj.tipo) ? `Setor: ${SETORES[setorDe(proj.tipo)][0]}` : "", proj.descricao ? `Trabalho descrito pelo profissional: ${txt(proj.descricao, 800)}` : "",
        // deno-lint-ignore no-explicit-any
        (proj.dados as any)?.local?.nome ? `Local: ${txt(String((proj.dados as any).local.nome).split(",").slice(0, 2).join(","), 120)}` : "",
        ...usadas.map((im, i) => `Fotografia ${i + 1}: ${txt(im.tipo, 40) || "superfície"}${im.descricao ? " — " + txt(im.descricao, 160) : ""}`),
        "ANÁLISE DA IA (JSON):", JSON.stringify({ superficie: res.superficie, resumo: res.resumo, problemas_visiveis: res.problemas_visiveis, hipoteses: res.hipoteses, analise_trabalho: res.analise_trabalho, plano: res.plano, etapas: res.etapas, fotos_analise: res.fotos_analise, inventario: (res.inventario || []).slice(0, 25), estimativa: res.estimativa, area_estimada_m2: res.area_estimada_m2, avisos_seguranca: res.avisos_seguranca, inspecao_presencial: res.inspecao_presencial }).slice(0, 14000),
        "MATERIAIS E QUANTIDADES ATUAIS (o profissional pode ter ajustado):", listaMats || "(sem materiais)",
      ].filter(Boolean).join("\n");
      const imgs: Img[] = [];
      for (const im of usadas) {
        const { data: f } = await db.storage.from("ia-projetos").download(im.storage_path);
        if (f) imgs.push({ mime: f.type && /^image\//.test(f.type) ? f.type : "image/jpeg", b64: encodeBase64(new Uint8Array(await f.arrayBuffer())) });
      }
      const t0 = Date.now();
      let roteiro: { titulo: string; cenas: Cena[] }, origem = "ia", modelo = "", tin = 0, tout = 0, erro = "";
      const gk = Deno.env.get("GEMINI_API_KEY");
      try {
        if (!gk) throw new Error("sem_chave");
        const mods = (cfg.modelos || {}) as Record<string, string>;
        const s = await roteiroGemini(gk, [...new Set([mods.gemini || "gemini-3.5-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite"])], contexto, imgs);
        roteiro = normalizarRoteiro(s.dados, usadas.length); modelo = s.modelo; tin = s.tin || 0; tout = s.tout || 0;
      } catch (e) {
        erro = String(e).slice(0, 400); origem = "analise";
        roteiro = roteiroDaAnalise(proj.nome, res, mats || [], usadas.length);
      }
      const video = { roteiro, origem, diagnostico_id: dg.id, imagens: usadas.map((i) => i.storage_path), criado: new Date().toISOString() };
      // deno-lint-ignore no-explicit-any
      await db.from("ia_projetos").update({ dados: { ...((proj.dados as any) || {}), video } }).eq("id", pid);
      const p = PRECO_1M.gemini, custo = (tin * p[0] + tout * p[1]) / 1e6;
      await db.from("ia_uso").insert({ user_id: uid, acao: "roteiro", fornecedor: origem === "ia" ? "gemini" : "analise", modelo: modelo || null, ok: true, erro: erro || null, tokens_in: tin || null, tokens_out: tout || null, custo_est: Math.round(custo * 1e6) / 1e6, ms: Date.now() - t0 });
      return json({ video, materiais: mats || [] });
    }

    if (acao === "narrar") {
      const pid = txt(body.projeto_id, 40), i = Math.round(Number(body.cena));
      const { data: proj } = await db.from("ia_projetos").select("user_id,dados").eq("id", pid).maybeSingle();
      // deno-lint-ignore no-explicit-any
      const cenas = ((proj?.dados as any)?.video?.roteiro?.cenas || []) as Cena[];
      if (!proj || proj.user_id !== uid || !(i >= 0 && i < cenas.length)) return json({ error: "cena", mensagem: "Cena não encontrada. Crie o guião de novo." }, 404);
      // limite simples para a voz: no máximo 20 cenas por vídeo permitido no dia
      const limV = pl.plano === "dono" ? null : Number(((cfg.limites || {}).videos || {})[pl.plano] ?? VIDEOS_DIA[pl.plano] ?? 1);
      if (limV !== null && await usoHoje(db, uid, "narrar") >= limV * 20) return json({ error: "limite", mensagem: "Chegou ao limite de narrações de hoje." }, 429);
      const t0 = Date.now();
      try {
        const v = await narrar(cenas[i].narracao);
        await db.from("ia_uso").insert({ user_id: uid, acao: "narrar", fornecedor: v.via, ok: true, ms: Date.now() - t0 });
        return json(v);
      } catch (e) {
        await db.from("ia_uso").insert({ user_id: uid, acao: "narrar", ok: false, erro: String(e).slice(0, 500), ms: Date.now() - t0 });
        return json({ error: "voz_indisponivel", mensagem: "A voz não está disponível agora; o vídeo fica com legendas." }, 503);
      }
    }

    if (acao === "analisar") {
      if (!cfg.ativo && !u.dono) return json({ error: "desativado", mensagem: "A IA Projetos está desativada pelo administrador." }, 403);
      if (!pl.ativo) return json({ error: "conta", mensagem: "A sua conta não está ativa." }, 403);
      const usados = await usoHoje(db, uid);
      if (limite !== null && usados >= limite) return json({ error: "limite", mensagem: `Chegou ao limite de ${limite} análises por dia do seu plano. Volte amanhã ou fale connosco para aumentar.` }, 429);
      const pid = txt(body.projeto_id, 40);
      const { data: proj } = await db.from("ia_projetos").select("id,user_id,nome,tipo,descricao").eq("id", pid).maybeSingle();
      if (!proj || proj.user_id !== uid) return json({ error: "projeto", mensagem: "Projeto não encontrado." }, 404);
      const ids = (Array.isArray(body.imagens) ? body.imagens : []).map((x: unknown) => txt(x, 40)).filter(Boolean).slice(0, cfg.max_imagens || 6);
      if (!ids.length) return json({ error: "imagens", mensagem: "Envie pelo menos uma fotografia." }, 400);
      const { data: ims } = await db.from("ia_imagens").select("id,storage_path,tipo,descricao").eq("projeto_id", pid).eq("user_id", uid).in("id", ids);
      if (!ims?.length) return json({ error: "imagens", mensagem: "Envie pelo menos uma fotografia." }, 400);
      const imgs: Img[] = [];
      for (const im of ims) {
        const { data: f, error } = await db.storage.from("ia-projetos").download(im.storage_path);
        if (error || !f) return json({ error: "imagem", mensagem: "Não consegui ler uma das fotografias. Tente enviá-la de novo." }, 400);
        const b = new Uint8Array(await f.arrayBuffer());
        if (b.length > 10 * 1024 * 1024) return json({ error: "imagem_grande", mensagem: "Uma fotografia é demasiado grande." }, 413);
        imgs.push({ mime: f.type && /^image\//.test(f.type) ? f.type : "image/jpeg", b64: encodeBase64(b) });
      }
      const resp = (body.respostas && typeof body.respostas === "object") ? body.respostas as Record<string, unknown> : {};
      const contexto = [
        `Projeto: ${txt(proj.nome, 120)}`,
        setorDe(body.tipo || proj.tipo) ? `SETOR DO TRABALHO: ${SETORES[setorDe(body.tipo || proj.tipo)][0]}. Analisa como especialista deste setor, com foco em: ${SETORES[setorDe(body.tipo || proj.tipo)][1]}.` : `Tipo de intervenção: ${txt(body.tipo || proj.tipo, 60) || "não indicado"}`,
        ...ims.map((im, i) => `Fotografia ${i + 1}: ${txt(im.tipo, 40) || "superfície"}${im.descricao ? " — " + txt(im.descricao, 200) : ""}`),
        ...Object.entries(resp).filter(([, v]) => v !== "" && v != null).slice(0, 12).map(([k, v]) => `${txt(k, 40)}: ${txt(String(v), 200)}`),
        txt(body.descricao_trabalho, 1500) ? `TRABALHO QUE VAI SER FEITO NO IMÓVEL (descrito pelo profissional): ${txt(body.descricao_trabalho, 1500)}` : "Trabalho pretendido: não descrito.",
        body.observacoes ? `Observações do profissional: ${txt(body.observacoes, 1500)}` : "",
      ].filter(Boolean).join("\n");
      const ordem: string[] = (cfg.fornecedores || ["gemini", "openai", "openrouter"]).filter((f: string) => disponiveis()[f]);
      if (!ordem.length) return json({ error: "sem_fornecedor", mensagem: "Nenhum fornecedor de IA configurado no servidor." }, 503);
      const mods = (cfg.modelos || {}) as Record<string, string>;
      const erros: string[] = []; let saida: Saida | null = null, forn = "", norm: ReturnType<typeof normalizar> | null = null;
      const t0 = Date.now();
      for (const f of ordem) {
        try {
          if (f === "gemini") saida = await gemini(Deno.env.get("GEMINI_API_KEY")!, [...new Set([mods.gemini || "gemini-3.5-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"])], contexto, imgs);
          else if (f === "openai") saida = await openaiLike("https://api.openai.com/v1/chat/completions", Deno.env.get("OPENAI_API_KEY")!, mods.openai || "gpt-4o-mini", contexto, imgs);
          else if (f === "openrouter") saida = await openaiLike("https://openrouter.ai/api/v1/chat/completions", Deno.env.get("OPENROUTER_API_KEY")!, mods.openrouter || "google/gemini-2.5-flash", contexto, imgs, { "HTTP-Referer": "https://mkonpay.vercel.app", "X-Title": "MkonPay IA Projetos" });
          if (saida) { norm = normalizar(saida.dados); forn = f; break; }
        } catch (e) { erros.push(`${f}: ${String(e).slice(0, 220)}`); saida = null; }
      }
      const ms = Date.now() - t0;
      if (!saida || !norm) {
        await db.from("ia_uso").insert({ user_id: uid, acao: "analisar", ok: false, erro: erros.join(" | ").slice(0, 1000), ms });
        return json({ error: "ia_falhou", mensagem: "A análise não foi concluída (os serviços de IA não responderam como esperado). As fotografias ficaram guardadas: pode tentar de novo.", detalhe: erros.map((e) => e.split(":")[0]) }, 502);
      }
      const p = PRECO_1M[forn] || [0, 0], custo = ((saida.tin || 0) * p[0] + (saida.tout || 0) * p[1]) / 1e6;
      const { data: dg, error: e1 } = await db.from("ia_diagnosticos").insert({
        projeto_id: pid, user_id: uid, resultado: norm, problemas_visiveis: norm.problemas_visiveis, hipoteses: norm.hipoteses,
        confianca: norm.confianca_geral, observacoes: txt(body.descricao_trabalho || body.observacoes, 1500), modelo_utilizado: saida.modelo, fornecedor: forn, imagens: ims.map((i) => i.id),
      }).select("id,created_at").single();
      if (e1) throw e1;
      await db.from("ia_planos_execucao").insert({ projeto_id: pid, diagnostico_id: dg.id, user_id: uid, etapas: norm.plano, recomendacoes: { avisos: norm.avisos_seguranca, inspecao: norm.inspecao_presencial } });
      if (norm.materiais.length) await db.from("ia_materiais").insert(norm.materiais.map((m, i) => ({
        projeto_id: pid, user_id: uid, diagnostico_id: dg.id, etapa: m.etapa, categoria: m.categoria, nome: m.nome, finalidade: m.finalidade,
        superficie: m.superficie, unidade: m.unidade, rendimento: m.rendimento_tipico, observacoes: m.observacoes, alternativas: m.alternativas, origem_preco: "indisponivel", ordem: i,
        quantidade: m.quantidade_sugerida > 0 ? m.quantidade_sugerida : null,
      })));
      await db.from("ia_projetos").update({ estado: norm.perguntas.length || norm.inspecao_presencial.recomendada ? "aguardando" : "em_preparacao" }).eq("id", pid);
      await db.from("ia_uso").insert({ user_id: uid, acao: "analisar", fornecedor: forn, modelo: saida.modelo, ok: true, tokens_in: saida.tin || null, tokens_out: saida.tout || null, custo_est: Math.round(custo * 1e6) / 1e6, ms });
      return json({ diagnostico_id: dg.id, criado: dg.created_at, fornecedor: forn, modelo: saida.modelo, resultado: norm, ms, usados_hoje: await usoHoje(db, uid), limite_dia: limite });
    }
    return json({ error: "acao" }, 400);
  } catch (e) {
    console.error("ia-projetos", acao, e);
    try { if (uid) await db.from("ia_uso").insert({ user_id: uid, acao: acao || "?", ok: false, erro: String(e).slice(0, 500) }); } catch { /* sem registo */ }
    return json({ error: "erro", mensagem: "Ocorreu um erro no servidor. Tente de novo." }, 500);
  }
});
