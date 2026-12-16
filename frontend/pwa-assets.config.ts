import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

const BACKGROUND = '#0b0b0f'

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: {
      sizes: [512],
      padding: 0.3,
      resizeOptions: { fit: 'contain', background: BACKGROUND },
    },
    apple: {
      sizes: [180],
      padding: 0.3,
      resizeOptions: { fit: 'contain', background: BACKGROUND },
    },
  },
  images: ['public/icon.svg'],
})