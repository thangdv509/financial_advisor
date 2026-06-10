import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0d1117',
        surface: '#161b22',
        border: '#21262d',
        muted: '#8b949e',
        accent: '#58a6ff',
        green: { DEFAULT: '#3fb950', dim: '#1a3626' },
        red: { DEFAULT: '#f85149', dim: '#3d1a1a' },
      },
      fontFamily: { mono: ['JetBrains Mono', 'monospace'] },
    },
  },
  plugins: [],
};

export default config;
