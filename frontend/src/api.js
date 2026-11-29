const DEFAULT_API_BASE = "http://localhost:8001";

export function resolveApiBaseUrl(configuredApiUrl, isProduction = false) {
  const apiUrl = configuredApiUrl?.trim();
  if (isProduction && !apiUrl) {
    throw new Error("VITE_API_URL must be configured for production.");
  }
  return (apiUrl || DEFAULT_API_BASE).replace(/\/+$/, "");
}

export const API_BASE = resolveApiBaseUrl(
  import.meta.env?.VITE_API_URL,
  import.meta.env?.PROD
);
