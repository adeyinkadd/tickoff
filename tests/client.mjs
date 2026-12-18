// A tiny HTTP client that keeps one session cookie, like a single browser.
export const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

export function browser() {
  let cookie = "";
  return {
    get cookie() {
      return cookie;
    },
    async request(path, { method = "GET", body, headers = {}, redirect = "manual" } = {}) {
      const response = await fetch(BASE_URL + path, {
        method,
        redirect,
        headers: {
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...(cookie ? { Cookie: cookie } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const setCookie = response.headers.get("set-cookie");
      if (setCookie) {
        const pair = setCookie.split(";")[0];
        cookie = pair.endsWith("=") ? "" : pair;
      }
      const type = response.headers.get("content-type") || "";
      const data = type.includes("application/json") ? await response.json() : await response.text();
      return { status: response.status, data, headers: response.headers };
    },
  };
}

export function uniqueEmail(label) {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;
}
