import * as migration_20261206_080925_init from './20261206_080925_init'
import * as migration_20261206_165505_seed_product_catalogue from './20261206_165505_seed_product_catalogue'

export const migrations = [
  {
    up: migration_20261206_080925_init.up,
    down: migration_20261206_080925_init.down,
    name: '20261206_080925_init',
  },
  {
    up: migration_20261206_165505_seed_product_catalogue.up,
    down: migration_20261206_165505_seed_product_catalogue.down,
    name: '20261206_165505_seed_product_catalogue',
  },
]
