// @ts-check
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = tseslint.config(
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...tseslint.configs.stylistic,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'np', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'np', style: 'kebab-case' },
      ],
      // Regla de oro 2 y D-17: el SDK de Firebase solo se importa en core/firebase.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['firebase/*'],
              message:
                'El SDK de Firebase solo se importa dentro de src/app/core/firebase. Usa los servicios de esa capa.',
            },
          ],
        },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // La cabecera ordenable es un componente con selector de ATRIBUTO sobre
    // <th>, y tiene que serlo: el patrón que recomienda ARIA pone `aria-sort`
    // en la propia celda de cabecera y el botón dentro. Un componente de
    // elemento no puede poner ese atributo en su padre sin trucos.
    files: ['src/app/design-system/components/table/**/*.ts'],
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: ['element', 'attribute'], prefix: 'np', style: 'camelCase' },
      ],
    },
  },
  {
    // Dos excepciones a la regla anterior:
    //  - core/firebase es la capa que envuelve el SDK.
    //  - los ficheros `*.firestore.ts` son adaptadores de datos. La regla
    //    original obligaba a meterlos todos en core/firebase, y eso no escala:
    //    cada módulo del panel va a necesitar sus consultas. El sufijo mantiene
    //    la promesa que importa —que el acoplamiento sea localizable de un
    //    grep— sin forzar una carpeta que acabaría siendo un cajón de sastre.
    //  - los tests de reglas necesitan el SDK crudo para ejercitarlas: su
    //    trabajo es precisamente atacar Firestore como lo haría un cliente.
    //  - la prueba de un adaptador es parte del adaptador: para comprobar que
    //    una fecha se lee bien hace falta construir un `Timestamp` de verdad,
    //    porque la comprobación es un `instanceof`.
    files: [
      'src/app/core/firebase/**/*.ts',
      // La capa equivalente de Veta (projects/veta/CLAUDE.md).
      'projects/veta/src/app/core/firebase/**/*.ts',
      '**/*.firestore.ts',
      '**/*.firestore.spec.ts',
      'tests/**/*.ts',
    ],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    // La app de Veta (docs/veta) usa su propio prefijo, para que en el árbol de
    // componentes se vea a simple vista qué es suyo y qué viene de Nupcialis.
    files: ['projects/veta/**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: ['veta', 'np'], style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'veta', style: 'kebab-case' },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {},
  },
);
