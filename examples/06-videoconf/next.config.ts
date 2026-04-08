import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "*.ngrok-free.app",
    "*.grok-free.dev",
    "http://localhost:3999",
  ],
};

export default nextConfig;
