import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // Os testes ficam fora de src/, espelhando as pastas (ex.: tests/regras/).
    include: ['tests/**/*.test.{js,jsx}'],
  },
})
