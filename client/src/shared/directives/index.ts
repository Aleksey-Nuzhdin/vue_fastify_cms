import type { App } from 'vue'
import { vCan } from './vCan'

export { vCan }

export default {
  install(app: App) {
    app.directive('can', vCan)
  },
}
