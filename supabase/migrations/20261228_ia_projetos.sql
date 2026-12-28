-- IA PROJETOS: tabelas novas (aditivas), privadas por utilizador (RLS), e bucket privado para as fotografias e relatórios.
-- Não toca em nenhuma tabela existente. As obras e os clientes continuam no estado da app (obra_id / cliente guardam a referência).

create table if not exists public.ia_config (
  id int primary key default 1 check (id = 1),
  ativo boolean not null default true,
  fornecedores text[] not null default array['gemini','openai','openrouter'],
  modelos jsonb not null default '{"gemini":"gemini-3.5-flash","openai":"gpt-4o-mini","openrouter":"google/gemini-2.5-flash"}'::jsonb,
  limites jsonb not null default '{"teste":3,"bronze":5,"prata":15,"ouro":40}'::jsonb,
  max_imagens int not null default 6 check (max_imagens between 1 and 12),
  atualizado_em timestamptz not null default now()
);
insert into public.ia_config (id) values (1) on conflict do nothing;

create table if not exists public.ia_projetos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  descricao text check (char_length(descricao) <= 4000),
  tipo text check (char_length(tipo) <= 60),
  estado text not null default 'novo' check (estado in ('novo','em_analise','aguardando','em_preparacao','em_execucao','concluido','arquivado')),
  cliente text check (char_length(cliente) <= 160),
  obra_id text check (char_length(obra_id) <= 80),
  dados jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ia_projetos_user_idx on public.ia_projetos (user_id, updated_at desc);

create table if not exists public.ia_imagens (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.ia_projetos(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  storage_path text not null unique,
  tipo text check (char_length(tipo) <= 40),
  descricao text check (char_length(descricao) <= 500),
  largura int, altura int, tamanho int check (tamanho <= 10485760),
  created_at timestamptz not null default now()
);
create index if not exists ia_imagens_proj_idx on public.ia_imagens (projeto_id);

create table if not exists public.ia_diagnosticos (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.ia_projetos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  resultado jsonb not null,
  problemas_visiveis jsonb not null default '[]'::jsonb,
  hipoteses jsonb not null default '[]'::jsonb,
  confianca numeric check (confianca between 0 and 1),
  observacoes text,
  modelo_utilizado text, fornecedor text,
  imagens uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists ia_diag_proj_idx on public.ia_diagnosticos (projeto_id, created_at desc);

create table if not exists public.ia_planos_execucao (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.ia_projetos(id) on delete cascade,
  diagnostico_id uuid references public.ia_diagnosticos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  etapas jsonb not null default '[]'::jsonb,
  recomendacoes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ia_planos_proj_idx on public.ia_planos_execucao (projeto_id);

create table if not exists public.ia_materiais (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.ia_projetos(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  diagnostico_id uuid references public.ia_diagnosticos(id) on delete set null,
  etapa text, categoria text, nome text not null check (char_length(nome) between 1 and 200),
  finalidade text, superficie text,
  quantidade numeric check (quantidade >= 0), unidade text check (char_length(unidade) <= 20),
  rendimento text, preco_unitario numeric check (preco_unitario >= 0),
  origem_preco text not null default 'indisponivel' check (origem_preco in ('confirmado','utilizador','estimativa','indisponivel')),
  observacoes text, alternativas text, ordem int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists ia_mat_proj_idx on public.ia_materiais (projeto_id, ordem);

create table if not exists public.ia_relatorios (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.ia_projetos(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);
create index if not exists ia_rel_proj_idx on public.ia_relatorios (projeto_id);

create table if not exists public.ia_uso (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade,
  acao text not null, fornecedor text, modelo text, ok boolean not null default true, erro text,
  tokens_in int, tokens_out int, custo_est numeric, ms int,
  created_at timestamptz not null default now()
);
create index if not exists ia_uso_user_idx on public.ia_uso (user_id, created_at desc);

-- updated_at automático
create or replace function public.ia_tocar_updated() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists ia_projetos_upd on public.ia_projetos;
create trigger ia_projetos_upd before update on public.ia_projetos for each row execute function public.ia_tocar_updated();

-- RLS: cada utilizador só vê e mexe no que é seu; o dono do sistema vê tudo (leitura) para suporte
alter table public.ia_config enable row level security;
alter table public.ia_projetos enable row level security;
alter table public.ia_imagens enable row level security;
alter table public.ia_diagnosticos enable row level security;
alter table public.ia_planos_execucao enable row level security;
alter table public.ia_materiais enable row level security;
alter table public.ia_relatorios enable row level security;
alter table public.ia_uso enable row level security;

create policy "ia_config: todos leem" on public.ia_config for select to authenticated using (true);
create policy "ia_config: só o dono altera" on public.ia_config for update to authenticated using ((select public.is_dono())) with check ((select public.is_dono()));

create policy "ia_projetos: ler os seus" on public.ia_projetos for select to authenticated using (user_id = (select auth.uid()) or (select public.is_dono()));
create policy "ia_projetos: criar os seus" on public.ia_projetos for insert to authenticated with check (user_id = (select auth.uid()));
create policy "ia_projetos: alterar os seus" on public.ia_projetos for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ia_projetos: apagar os seus" on public.ia_projetos for delete to authenticated using (user_id = (select auth.uid()));

create policy "ia_imagens: ler as suas" on public.ia_imagens for select to authenticated using (user_id = (select auth.uid()));
create policy "ia_imagens: criar as suas" on public.ia_imagens for insert to authenticated with check (user_id = (select auth.uid())
  and exists (select 1 from public.ia_projetos p where p.id = projeto_id and p.user_id = (select auth.uid()))
  and split_part(storage_path, '/', 1) = (select auth.uid())::text);
create policy "ia_imagens: alterar as suas" on public.ia_imagens for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ia_imagens: apagar as suas" on public.ia_imagens for delete to authenticated using (user_id = (select auth.uid()));

-- diagnósticos e planos são gravados só pela função do servidor (depois de validar a resposta da IA)
create policy "ia_diag: ler os seus" on public.ia_diagnosticos for select to authenticated using (user_id = (select auth.uid()));
create policy "ia_diag: apagar os seus" on public.ia_diagnosticos for delete to authenticated using (user_id = (select auth.uid()));
create policy "ia_planos: ler os seus" on public.ia_planos_execucao for select to authenticated using (user_id = (select auth.uid()));
create policy "ia_planos: apagar os seus" on public.ia_planos_execucao for delete to authenticated using (user_id = (select auth.uid()));

create policy "ia_mat: ler os seus" on public.ia_materiais for select to authenticated using (user_id = (select auth.uid()));
create policy "ia_mat: criar os seus" on public.ia_materiais for insert to authenticated with check (user_id = (select auth.uid())
  and exists (select 1 from public.ia_projetos p where p.id = projeto_id and p.user_id = (select auth.uid())));
create policy "ia_mat: alterar os seus" on public.ia_materiais for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ia_mat: apagar os seus" on public.ia_materiais for delete to authenticated using (user_id = (select auth.uid()));

create policy "ia_rel: ler os seus" on public.ia_relatorios for select to authenticated using (user_id = (select auth.uid()));
create policy "ia_rel: criar os seus" on public.ia_relatorios for insert to authenticated with check (user_id = (select auth.uid())
  and exists (select 1 from public.ia_projetos p where p.id = projeto_id and p.user_id = (select auth.uid())));
create policy "ia_rel: apagar os seus" on public.ia_relatorios for delete to authenticated using (user_id = (select auth.uid()));

create policy "ia_uso: ler o seu ou o dono tudo" on public.ia_uso for select to authenticated using (user_id = (select auth.uid()) or (select public.is_dono()));

-- bucket privado: <user_id>/<projeto_id>/<ficheiro>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ia-projetos', 'ia-projetos', false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;
create policy "ia-projetos: ler os seus" on storage.objects for select to authenticated using (bucket_id = 'ia-projetos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ia-projetos: enviar os seus" on storage.objects for insert to authenticated with check (bucket_id = 'ia-projetos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ia-projetos: atualizar os seus" on storage.objects for update to authenticated using (bucket_id = 'ia-projetos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ia-projetos: apagar os seus" on storage.objects for delete to authenticated using (bucket_id = 'ia-projetos' and (storage.foldername(name))[1] = (select auth.uid())::text);
