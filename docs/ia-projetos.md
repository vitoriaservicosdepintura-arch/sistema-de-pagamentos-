# IA Projetos (MkonPay)

Módulo dentro da app (`app/index.html`, separador `iaproj`). O código do cliente está em `assets/ia-projetos.js` e `assets/ia-projetos.css` e só é descarregado quando se abre o separador.

## Peças
- **Base de dados**: `supabase/migrations/20261228_ia_projetos.sql`. Só cria tabelas novas `ia_*` e o bucket privado `ia-projetos`, com RLS (cada utilizador vê só o que é seu). Não altera tabelas existentes.
- **Função**: `supabase/functions/ia-projetos` (verify_jwt ligado). Ações: `estado`, `analisar`, `lojas`. As chaves ficam só no servidor.
- **Ligação à obra**: o projeto pode guardar o `obra_id` de uma obra existente (S.obras). O lançamento de materiais no Financeiro da obra só acontece com confirmação do utilizador.

## Variáveis de ambiente (segredos da função no Supabase)
| Variável | Para quê | Estado |
|---|---|---|
| `GEMINI_API_KEY` | análise de imagens (principal) | já existe |
| `OPENAI_API_KEY` | alternativa de visão | opcional |
| `OPENROUTER_API_KEY` | alternativa | opcional (sem créditos) |
| `GOOGLE_MAPS_API_KEY` | lojas pelo Google Places | opcional; sem ela usa OpenStreetMap |
| `SERPAPI_KEY` | imagens, marcas, lojas e preços de produtos reais à venda em Portugal (Google Shopping, gl=pt) | opcional; sem ela a app mostra ligações de pesquisa nas lojas portuguesas |

## Limites
`ia_config.limites` define análises por dia por plano (teste 3, bronze 5, prata 15, ouro 40). O dono não tem limite. Só o dono altera `ia_config` (ecrã Configurações → Administração).

## Regras de conteúdo
A IA separa problemas visíveis, hipóteses com confiança, informação a confirmar e inspeção presencial. Materiais com nomes genéricos, sem marcas; preços nunca inventados (origem: confirmado, utilizador, estimativa, indisponível); lojas sem stock, preço ou horário inventados.
