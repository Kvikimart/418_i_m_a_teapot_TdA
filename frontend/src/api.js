const API_BASE = "/api/v1";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new ApiError(`GET ${path} failed: ${res.status}`, res.status);
  return res.json();
}

export const getHealth = () => request("/health");
export const getTeam = () => request("/team");
export const getStops = () => request("/stops");
export const getStop = (id) => request(`/stops/${encodeURIComponent(id)}`);
