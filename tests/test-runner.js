// Runner dos testes unitários — console, com resumo no final e código de saída.
import { registerHooks } from 'node:module';

// Permite que o Node resolva imports relativos sem extensão ou com '.js' para '.ts'.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (erro) {
      if (erro?.code === 'ERR_MODULE_NOT_FOUND') {
        if (specifier.endsWith('.js')) {
          return nextResolve(specifier.replace(/\.js$/, '.ts'), context);
        }
        if (specifier.startsWith('./') || specifier.startsWith('../')) {
          return nextResolve(`${specifier}.ts`, context);
        }
      }
      throw erro;
    }
  },
});

const { executarRegras } = await import('./unit/regras.test.js');
const { executarHabito } = await import('./unit/habito.test.js');
const { executarGrupo } = await import('./unit/grupo.test.js');
const { executarServicosGrupos } = await import('./unit/servicos-grupos.test.js');
const { executarSincronizacao } = await import('./unit/sincronizacao.test.js');
const { executarConvite } = await import('./unit/convite.test.js');
const { executarServicosConvites } = await import('./unit/servicos-convites.test.js');
const { executarDonoGrupo } = await import('./unit/donoGrupo.test.js');
const { executarServicosGruposDono } = await import('./unit/servicos-gruposDono.test.js');

console.log('========================================');
console.log('TESTES DE REGRAS: SEQUÊNCIA E PONTOS');
console.log('========================================');
console.log();

let erros = await executarRegras();

console.log();
console.log('========================================');
console.log('TESTES DE REGRAS: HÁBITO (CAMPOS, CATEGORIAS E EDIÇÃO)');
console.log('========================================');
console.log();

erros += await executarHabito();

console.log();
console.log('========================================');
console.log('TESTES DE GRUPO: SCHEMA E CÓDIGO DE CONVITE');
console.log('========================================');
console.log();

erros += await executarGrupo();

console.log();
console.log('========================================');
console.log('TESTES DE SERVIÇOS: CRIAR NOVO GRUPO');
console.log('========================================');
console.log();

erros += await executarServicosGrupos();
console.log('TESTES: SINCRONIZAÇÃO ENTRE ABAS');
console.log('========================================');
console.log();

erros += await executarSincronizacao();

console.log();
console.log('========================================');
console.log('TESTES DE CONVITE: ESTADO DO CONVITE');
console.log('========================================');
console.log();

erros += await executarConvite();

console.log();
console.log('========================================');
console.log('TESTES DE SERVIÇOS: CONVITES');
console.log('========================================');
console.log();

erros += await executarServicosConvites();

console.log();
console.log('========================================');

console.log('TESTES DE DONO DO GRUPO E EDIÇÃO');
console.log('========================================');
console.log();

erros += await executarDonoGrupo();

console.log();
console.log('========================================');
console.log('TESTES DE SERVIÇOS: DONO DO GRUPO');
console.log('========================================');
console.log();

erros += await executarServicosGruposDono();

console.log();
console.log('========================================');
console.log('TESTES DE GRUPO: POSTAR CONCLUS�O (#77-79)');
console.log('========================================');
console.log();

const { executarConclusaoGrupo } = await import('./unit/conclusaoGrupo.test.js');
erros += await executarConclusaoGrupo();

// US21 #81
console.log();
console.log('========================================');
console.log('TESTES DE RANKING (#81)');
console.log('========================================');
console.log();

const { executarRanking } = await import('./unit/ranking.test.js');
const { executarEncerramento } = await import('./unit/encerramento.test.js');
erros += await executarRanking();

// US22 #83
console.log();
console.log('========================================');
console.log('TESTES DE ENCERRAMENTO (#83)');
console.log('========================================');
console.log();

erros += await executarEncerramento();

console.log();
console.log('========================================');
console.log('TESTES DE BASEPATH (EXPORT ESTÁTICO)');
console.log('========================================');
console.log();

const { executarBasePath } = await import('./unit/basePath.test.js');
erros += await executarBasePath();

console.log();
console.log('========================================');
console.log(erros === 0 ? 'TESTES CONCLUÍDOS COM SUCESSO' : `${erros} teste(s) falharam`);
console.log('========================================');
process.exit(erros > 0 ? 1 : 0);
