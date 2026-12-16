import { onRequestPost as login } from "../functions/login.js";
import { onRequestPost as logout } from "../functions/logout.js";
import { onRequestGet as session } from "../functions/session.js";
import { onRequestPost as signup } from "../functions/signup.js";

const routes = {
  "POST /login": login,
  "POST /logout": logout,
  "GET /session": session,
  "POST /signup": signup,
};

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const handler = routes[`${request.method} ${pathname}`];
    return handler ? handler({ request, env }) : env.ASSETS.fetch(request);
  },
};
