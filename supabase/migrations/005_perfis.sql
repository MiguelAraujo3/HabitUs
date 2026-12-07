-- Perfil público (1 por usuário), criado automaticamente no cadastro
create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  username text not null,
  criado_em timestamptz not null default now(),
  constraint username_formato check (username ~ '^[a-zA-Z0-9_]+$')
);

-- Usuário único, sem diferenciar maiúscula de minúscula
create unique index perfis_username_unico on public.perfis (lower(username));

-- Cria o perfil quando alguém se cadastra, lendo os dados enviados pelo signUp
create function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.perfis (id, nome, username)
  values (
    new.id,
    new.raw_user_meta_data->>'name',
    new.raw_user_meta_data->>'username'
  );
  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();

-- Permite checar se o usuário está livre ANTES de cadastrar (mensagem de erro amigável)
create function public.username_disponivel(p_username text)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.perfis where lower(username) = lower(p_username)
  );
$$;

grant execute on function public.username_disponivel(text) to anon, authenticated;

-- Segurança (RLS): logados veem os perfis (é uma rede social), cada um edita só o seu
alter table public.perfis enable row level security;

create policy "perfis visíveis para logados" on public.perfis
  for select to authenticated using (true);

create policy "usuário edita o próprio perfil" on public.perfis
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);