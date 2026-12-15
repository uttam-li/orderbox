import type { Preview } from '@storybook/react-vite'
import '../src/renderer/src/styles/globals.css'

const preview: Preview = {
  parameters: {
    backgrounds: {
      options: {
        canvas: { name: 'Canvas', value: '#eeefe9' }
      }
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i
      }
    }
  },
  initialGlobals: {
    backgrounds: { value: 'canvas' }
  }
}

export default preview
