'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAutenticacao } from '../../contexts/AuthContext';
import { comBasePath } from '../../lib/basePath';
import { entrar, createUser } from '../../services/index';
import {
  schemaLogin,
  schemaCadastro,
  type DadosLogin,
  type DadosCadastro,
} from '../../schemas/auth';

const classeRotulo = 'block text-sm text-brand-ice mb-1';
const classeInput =
  'w-full px-4 py-2 bg-brand-blue text-white border border-brand-gray rounded-md focus:outline-none focus:ring-2 focus:ring-brand-light-gray placeholder-brand-light-gray transition-colors';
const classeBotao =
  'w-full py-3 mt-4 bg-brand-gray hover:bg-brand-light-gray text-brand-dark font-bold rounded-md transition-colors duration-300 disabled:opacity-60';
const classeLink = 'text-brand-light-gray underline hover:text-brand-ice transition-colors';
const classeErro = 'mt-1 text-sm text-red-300';

function mensagemDeErro(erro: unknown, codigosEsperados: string[], padrao: string): string {
  const e = erro as { code?: string; message?: string };
  return e.code && codigosEsperados.includes(e.code) ? (e.message ?? padrao) : padrao;
}

interface PropsForm {
  onSucesso: () => Promise<void>;
  onTrocar: () => void;
}

function FormLogin({ onSucesso, onTrocar }: PropsForm) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DadosLogin>({ resolver: zodResolver(schemaLogin) });
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(dados: DadosLogin) {
    setErro(null);
    try {
      await entrar(dados.email, dados.senha);
      await onSucesso();
    } catch (e) {
      setErro(
        mensagemDeErro(e, ['VALIDATION_ERROR', 'UNAUTHORIZED'], 'Não foi possível entrar. Tente novamente.'),
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} className="space-y-5" noValidate>
      <div>
        <label htmlFor="identificador" className={classeRotulo}>E-mail</label>
        <input
          id="identificador"
          type="text"
          placeholder="seu@email.com"
          className={classeInput}
          {...register('email')}
        />
        {errors.email && <p className={classeErro}>{errors.email.message}</p>}
      </div>
      <div>
        <label htmlFor="senha" className={classeRotulo}>Senha:</label>
        <input
          id="senha"
          type="password"
          placeholder="Sua senha"
          className={classeInput}
          {...register('senha')}
        />
        {errors.senha && <p className={classeErro}>{errors.senha.message}</p>}
      </div>
      {erro && <p role="alert" className="text-sm text-red-300">{erro}</p>}
      <button type="submit" disabled={isSubmitting} className={classeBotao}>
        {isSubmitting ? 'ENTRANDO...' : 'ENTRAR'}
      </button>
      <div className="flex items-center justify-between mt-6 text-sm">
        <a href="#" className={classeLink}>Esqueceu a senha?</a>
        <button type="button" onClick={onTrocar} className={classeLink}>
          Faça o seu registo
        </button>
      </div>
    </form>
  );
}

function FormCadastro({ onSucesso, onTrocar }: PropsForm) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DadosCadastro>({ resolver: zodResolver(schemaCadastro) });
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(dados: DadosCadastro) {
    setErro(null);
    let contaCriada = false;
    try {
      const usuario = await createUser({
        name: dados.name,
        username: dados.username,
        email: dados.email,
        password: dados.password,
      });
      contaCriada = true;
      await entrar(usuario.email, dados.password);
      await onSucesso();
    } catch (e) {
      setErro(
        contaCriada
          ? 'Conta criada, mas não foi possível entrar. Acesse pelo formulário de login.'
          : mensagemDeErro(e, ['VALIDATION_ERROR', 'ALREADY_EXISTS'], 'Não foi possível cadastrar. Tente novamente.'),
      );
    }
  }

  const campos = [
    { id: 'name', rotulo: 'Nome:', tipo: 'text', placeholder: 'O seu nome completo' },
    { id: 'email', rotulo: 'E-mail:', tipo: 'email', placeholder: 'seu@email.com' },
    { id: 'username', rotulo: 'Usuário:', tipo: 'text', placeholder: 'letras, números ou _' },
    { id: 'password', rotulo: 'Senha:', tipo: 'password', placeholder: 'A sua senha' },
    { id: 'confirmacao', rotulo: 'Confirmar Senha:', tipo: 'password', placeholder: 'Confirme a sua senha' },
  ] as const;

  return (
    <form onSubmit={handleSubmit(enviar)} className="space-y-4" noValidate>
      {campos.map((c) => (
        <div key={c.id}>
          <label htmlFor={c.id} className={classeRotulo}>{c.rotulo}</label>
          <input
            id={c.id}
            type={c.tipo}
            placeholder={c.placeholder}
            className={classeInput}
            {...register(c.id)}
          />
          {errors[c.id] && <p className={classeErro}>{errors[c.id]?.message}</p>}
        </div>
      ))}
      {erro && <p role="alert" className="text-sm text-red-300">{erro}</p>}
      <button type="submit" disabled={isSubmitting} className={classeBotao}>
        {isSubmitting ? 'REGISTANDO...' : 'REGISTAR'}
      </button>
      <div className="flex justify-center mt-1 text-sm">
        <button type="button" onClick={onTrocar} className={classeLink}>
          Já tem uma conta?
        </button>
      </div>
    </form>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { usuario, carregando, recarregar } = useAutenticacao();
  const [modo, setModo] = useState<'login' | 'cadastro'>('login');
  const concluindo = useRef(false);

  // Já está logado? Vai direto para os hábitos.
  useEffect(() => {
    if (!carregando && usuario && !concluindo.current) {
      router.replace('/habitos');
    }
  }, [carregando, usuario, router]);

  async function concluir() {
    concluindo.current = true;
    await recarregar(); // atualiza o AuthContext antes de navegar
    const destino = localStorage.getItem('destinoLogin');
    localStorage.removeItem('destinoLogin');
    router.replace(destino || '/habitos');
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="auth-card p-8 rounded-xl shadow-2xl w-full max-w-md border border-brand-blue">
        <h1 className="mb-8 mx-auto w-full max-w-64">
          <img src={comBasePath('/images/logo.png')} alt="HabitUs" className="block h-auto w-full" />
        </h1>
        {modo === 'login' ? (
          <FormLogin onSucesso={concluir} onTrocar={() => setModo('cadastro')} />
        ) : (
          <FormCadastro onSucesso={concluir} onTrocar={() => setModo('login')} />
        )}
      </div>
    </main>
  );
}