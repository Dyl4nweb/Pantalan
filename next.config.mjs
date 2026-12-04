/** @type {import('next').NextConfig} */
const createNextConfig = (phase) => ({
  distDir: phase === "phase-development-server" ? ".next-dev" : ".next",
  reactStrictMode: false,
  transpilePackages: ["three"],
  webpack: (config, { dev }) => {
    if (dev) {
      // Disabling persistent packfile cache in dev eliminates stale chunk MODULE_NOT_FOUND on Windows
      config.cache = false;
    }
    return config;
  },
});

export default createNextConfig;

