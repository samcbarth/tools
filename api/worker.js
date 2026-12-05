import { handle } from './src/handler.js';

export default {
  fetch(request, env) {
    return handle(request, env);
  },
};
