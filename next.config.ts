import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Todas as páginas aqui dependem de sessão/cookies (login, perfis) —
   * desligamos o pré-cache experimental para evitar erros de prerender em
   * páginas que são, por natureza, sempre dinâmicas. */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
