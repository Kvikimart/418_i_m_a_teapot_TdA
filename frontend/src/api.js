const API_BASE = "/api/v1";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { signal } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!res.ok) throw new ApiError(`GET ${path} failed: ${res.status}`, res.status);
  return res.json();
}

export const getHealth = () => request("/health");
export const getTeam = () => request("/team");
export const getStops = () => request("/stops");
export const getStop = (id) => request(`/stops/${encodeURIComponent(id)}`);
export const getLines = () => request("/lines");
export const getLine = (id) => request(`/lines/${encodeURIComponent(id)}`);
export const getStopLines = (id, options = {}) =>
  request(`/stops/${encodeURIComponent(id)}/lines`, options);
export const searchStops = (
  { name = "", properties = [], limit = 24, offset = 0 },
  options = {},
) => {
  const params = new URLSearchParams({ name, limit: String(limit), offset: String(offset) });
  for (const property of properties) params.append("property", property);
  return request(`/stops/search?${params}`, options);
};
