export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'https://api.example.com';

const demoFallbackFlag = import.meta.env.VITE_ENABLE_DEMO_FALLBACK;

export const ENABLE_DEMO_FALLBACK =
  demoFallbackFlag === undefined ? import.meta.env.DEV === true : demoFallbackFlag === 'true';
