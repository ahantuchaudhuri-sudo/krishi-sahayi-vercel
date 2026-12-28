// All API calls go to the same site (/api/...). The Clerk session token is attached when signed in.
let getToken = null;
export function setTokenGetter(fn) {
  getToken = fn;
}

async function request(method, path, { body, raw, contentType } = {}) {
  const headers = {};
  const token = getToken ? await getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (raw) {
    headers["Content-Type"] = contentType;
    payload = raw;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const response = await fetch(`/api${path}`, { method, headers, body: payload });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.detail || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, { body }),
  patch: (path, body) => request("PATCH", path, { body }),
  delete: (path) => request("DELETE", path),
  upload: (path, file) => request("POST", path, { raw: file, contentType: file.type }),
};
