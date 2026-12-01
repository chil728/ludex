import type { NextConfig } from "next";

const RFC1918_172_ORIGINS = Array.from(
  { length: 16 },
  (_, index) => `172.${16 + index}.*.*`
);

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "*.local",
    "192.168.*.*",
    "10.*.*.*",
    ...RFC1918_172_ORIGINS,
  ],
};

export default nextConfig;

