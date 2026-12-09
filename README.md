<p align="center">
  <img src="docs/images/logo-readme.svg" alt="Logo do HabitUs" width="420">
</p>

# HabitUs

**Aplicação web para criar hábitos, acompanhar a constância e compartilhar a rotina em grupos e no feed.**

[Descrição](#descrição) · [Funcionalidades](#funcionalidades) · [Telas](#telas) · [Tecnologias](#tecnologias) · [Instalação](#instalação) · [Testes](#testes) · [Equipe](#equipe)

## Descrição

HabitUs é um projeto acadêmico de programação web. A aplicação permite cadastrar hábitos, registrar conclusões diárias, acompanhar sequências e recordes, publicar no feed e participar de grupos com atividades e ranking.

A versão atual usa Next.js, React, TypeScript, Tailwind CSS e Supabase. O Supabase fornece autenticação, persistência dos dados e sessões compartilhadas.

## Funcionalidades

### Hábitos

- Cadastro, edição e exclusão de hábitos.
- Categorias, descrição e frequência diária, em dias específicos ou por metas semanais.
- Registro e desmarcação de conclusões.
- Progresso do dia, sequência atual e maior sequência.
- Sincronização entre abas abertas.

### Conta e perfil

- Cadastro e login com e-mail e senha.
- Sessão persistente até o usuário encerrar a conta.
- Visualização e edição de nome, nome de usuário e descrição.
- Perfil próprio e consulta pública de outros usuários.
- Resumo dos hábitos ativos e das postagens.

### Feed

- Criação, edição e exclusão de postagens.
- Busca de usuários por nome ou nome de usuário.
- Curtidas e comentários.
- Painel lateral com os hábitos do dia.

### Grupos

- Criação de grupos com categoria, período e atividades.
- Entrada por código ou link de convite.
- Feed, atividades, membros e ranking.
- Publicação de conclusões com foto e texto.
- Gerenciamento do grupo, remoção de membros e saída.

## Funcionalidades não implementadas

Recursos que existiam ou aparecem apenas como elemento visual não devem ser considerados disponíveis no sistema:

- **Recuperação de senha:** este recurso foi removido da página de login e não possui fluxo implementado.
- **Novos recursos administrativos fora das opções já descritas:** não foram encontrados outros elementos públicos com `href="#"`, placeholders de ação vazios ou botões sem handler implementado.

Os recursos descritos acima são persistidos no Supabase. A interface não usa mais LocalStorage como banco de dados principal; o navegador mantém apenas dados auxiliares de sessão e interface.

## Telas

### Login e cadastro

![Tela de login do HabitUs](docs/images/tela-login.jpg)

![Tela de cadastro do HabitUs](docs/images/tela-cadastro.png)

### Hábitos

![Tela de hábitos do HabitUs](docs/images/tela-habitos.jpg)

### Feed

![Tela do feed do HabitUs](docs/images/tela-feed.jpg)

### Grupos

![Tela de grupos do HabitUs](docs/images/tela-grupos.png)

### Perfil

![Tela de perfil do HabitUs](docs/images/tela-perfil.png)

## Tecnologias

| Tecnologia | Uso |
| --- | --- |
| Next.js 16 | Aplicação com App Router e exportação estática. |
| React 19 | Interface e componentes interativos. |
| TypeScript | Tipagem e verificação do código. |
| Tailwind CSS 4 | Estilização responsiva. |
| React Hook Form + Zod | Formulários e validação. |
| Supabase | Autenticação, PostgreSQL e dados compartilhados. |
| GitHub Actions | Verificação e publicação. |
| GitHub Pages | Hospedagem estática. |

## Instalação

### Pré-requisitos

- Git.
- Node.js 24.
- npm.
- Projeto Supabase com autenticação por e-mail e senha.

### Executar localmente

1. Clone o repositório e entre na pasta:

   ```bash
   git clone https://github.com/MiguelAraujo3/HabitUs.git
   cd HabitUs
   ```

2. Instale as dependências:

   ```bash
   npm install
   ```

3. Configure o arquivo `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-publica-anonima
   NEXT_PUBLIC_BASE_PATH=
   ```

4. Aplique as migrações em `supabase/migrations/` no projeto Supabase.

5. Inicie o servidor:

   ```bash
   npm run dev
   ```

6. Acesse `http://localhost:3000`.

### Build e testes

```bash
npm run typecheck
npm test
npm run build
```

O Next.js gera os arquivos estáticos em `out/`. Para reproduzir a publicação com o caminho do GitHub Pages:

```bash
NEXT_PUBLIC_BASE_PATH=/HabitUs npm run build
```

## Arquitetura

```text
src/
├── app/             Páginas e rotas
├── components/      Interface reutilizável
├── contexts/        Estado de autenticação
├── data/            Consultas e persistência no Supabase
├── hooks/           Estado e carregamento das telas
├── rules/           Regras de negócio puras
├── schemas/         Validação Zod
├── services/        Operações de grupos e convites
└── utils/           Datas, caminhos e utilidades

supabase/
└── migrations/      Estrutura e regras do banco

tests/
└── unit/            Regras e serviços testados
```

## Publicação

O workflow [deploy.yml](.github/workflows/deploy.yml) publica a branch `master` no GitHub Pages.

O workflow usa Node.js 24, executa `npm ci`, `npm run typecheck`, `npm run build` e publica o diretório `out/` com a base `/HabitUs`.

## Equipe

- Miguel Araújo de Oliveira
- Marcos Antônio de Araújo Moura Neto
- Jose Manoel Ferreira Silva
- Gustavo Morais Bastos de Nazare
- Kauan Machado dos Santos

## Contato

- [@MiguelAraujo3](https://github.com/MiguelAraujo3)
- [Repositório do projeto](https://github.com/MiguelAraujo3/HabitUs)
