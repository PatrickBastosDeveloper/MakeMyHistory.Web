import { registerHooks } from 'node:module';

// O runner nativo do Node não resolve imports relativos sem extensão
// (`./httpClient`) usados pelo Vite. Este hook mantém os testes alinhados ao
// código de produção sem alterar o bundling.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      const isRelative = specifier.startsWith('./') || specifier.startsWith('../');
      const hasExtension = /\.[a-z]+$/i.test(specifier);
      if (isRelative && !hasExtension) {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw error;
    }
  },
});
