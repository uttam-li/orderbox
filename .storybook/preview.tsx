import type { Decorator, Preview } from '@storybook/react-vite'
import '../src/renderer/src/styles/globals.css'
import { ColorSchemeFrame } from './color-scheme-frame'

const withColorScheme: Decorator = (Story, context) => (
  <ColorSchemeFrame scheme={context.globals['colorScheme'] === 'dark' ? 'dark' : 'light'}>
    <Story />
  </ColorSchemeFrame>
)

const preview: Preview = {
  globalTypes: {
    colorScheme: {
      description: 'Preview color scheme',
      toolbar: {
        title: 'Color scheme',
        icon: 'contrast',
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' }
        ],
        dynamicTitle: true
      }
    }
  },
  initialGlobals: {
    colorScheme: 'light'
  },
  decorators: [withColorScheme],
  parameters: {
    // Let the themed page tokens paint the canvas; the addon's fixed swatches
    // would otherwise stay light while the preview turns dark.
    backgrounds: { disable: true },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i
      }
    }
  }
}

export default preview
