import { build } from 'esbuild';
import { settings, dioramaEdition, root } from '../../pc/scripts/edition.mjs';

// Compile through the same content alias as the full 3D game, including all 48 maps.
export async function gameRules(test = false) {
  const { outputFiles } = await build({
    ...settings('odbrana', dioramaEdition),
    platform: 'node',
    target: 'node24',
    format: 'esm',
    stdin: {
      resolveDir: root,
      contents: `
      ${test ? "export { defend } from './mobile/tests/commander.ts';" : ''}
      export * from './pc/odbrana/competition.ts';
      export * from './pc/odbrana/highlands.ts';
      export * from './pc/odbrana/daily.ts';
      export * from './pc/odbrana/chart.ts';
      export {weekAt, maps} from './mobile/odbrana/campaign.ts';
      export {basic, trial, Front} from './mobile/odbrana/front.ts';`,
    },
  });
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
}
