import * as migration_20261206_080925_init from './20261206_080925_init';

export const migrations = [
  {
    up: migration_20261206_080925_init.up,
    down: migration_20261206_080925_init.down,
    name: '20261206_080925_init'
  },
];
