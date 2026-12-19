import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname, "../.."),
  ...(process.env.DOCKER_BUILD === "true" ? { output: "standalone" as const } : {}),
  // Next/Image usa imágenes locales; el catálogo muestra sus fotos con <img>.
  // No permitir que el optimizador descargue URLs arbitrarias.
  images: { remotePatterns: [] },
};

export default nextConfig;
