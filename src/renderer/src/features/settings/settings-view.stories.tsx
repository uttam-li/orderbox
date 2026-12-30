import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { SettingsView } from './settings-view'

const READY_SYSTEM = { status: 'ready', settings: { theme: 'system' } } as const

const meta = {
  component: SettingsView,
  args: {
    state: READY_SYSTEM,
    isSaving: false,
    saveError: null,
    onThemeChange: fn(),
    onRetry: fn()
  },
  parameters: { layout: 'fullscreen' }
} satisfies Meta<typeof SettingsView>

export default meta
type Story = StoryObj<typeof meta>

export const SystemSelected: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('radio', { name: 'System' })).toBeChecked()
    await userEvent.click(canvas.getByText('Dark'))
    await expect(args.onThemeChange).toHaveBeenCalledWith('dark')
  }
}

export const LightSelected: Story = {
  args: { state: { status: 'ready', settings: { theme: 'light' } } }
}

export const DarkSelected: Story = {
  args: { state: { status: 'ready', settings: { theme: 'dark' } } }
}

export const Saving: Story = {
  args: {
    state: { status: 'ready', settings: { theme: 'dark' } },
    isSaving: true
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Saving…')
    for (const name of ['Light', 'Dark', 'System']) {
      await expect(canvas.getByRole('radio', { name })).toBeDisabled()
    }
  }
}

export const SaveFailed: Story = {
  args: {
    state: { status: 'ready', settings: { theme: 'light' } },
    saveError: 'The settings request could not be completed. Try again.'
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'The settings request could not be completed. Try again.'
    )
    await expect(canvas.getByRole('radio', { name: 'Light' })).toBeChecked()
    await userEvent.click(canvas.getByText('Dark'))
    await expect(args.onThemeChange).toHaveBeenCalledWith('dark')
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading settings…')
  }
}

export const LoadErrorState: Story = {
  name: 'Load error',
  args: {
    state: {
      status: 'error',
      message: 'The desktop service did not respond. Restart the app and try again.'
    }
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'The desktop service did not respond. Restart the app and try again.'
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalledOnce()
  }
}
