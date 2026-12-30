import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { calculatePreview, type BoxModelCalculationInput } from '@shared/box-model-calculation'
import { BoxModelCalculationPreview } from './box-model-calculation-preview'

const SAMPLE_MODEL: BoxModelCalculationInput = {
  lengthMm: 305,
  widthMm: 205,
  heightMm: 150,
  flapMm: 45,
  topPaper: 180,
  flutePaper: 120,
  bottomPaper: 180,
  ply: 5,
  ups: 4,
  paperRatePaise: '5250',
  linerRatePaise: '4800',
  boxRatePaise: '13500',
  conversionRate: 2.5,
  printing: 3.25,
  lamination: 1.25,
  calculationMode: 'auto',
  manualDecalInch: null,
  manualCuttingInch: null
}

const meta = {
  component: BoxModelCalculationPreview,
  args: { result: calculatePreview(SAMPLE_MODEL, 100) },
  decorators: [
    (Story) => (
      <div className="max-w-2xl bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof BoxModelCalculationPreview>

export default meta
type Story = StoryObj<typeof meta>

export const Calculated: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Calculated Values')).toBeVisible()
    await expect(canvas.getByText('10.00 in')).toBeVisible()
    await expect(canvas.getByText('23.00 in')).toBeVisible()
    await expect(canvas.getByText('₹6.68')).toBeVisible()
    await expect(canvas.getByText('₹2.79')).toBeVisible()
    await expect(canvas.getByText('₹135')).toBeVisible()
  }
}

export const Incomplete: Story = {
  args: { result: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Calculated Values')).toBeVisible()
    await expect(
      canvas.getByText('Complete the required fields to preview the calculation.')
    ).toBeVisible()
    await expect(canvas.queryByText('Cost per box')).toBeNull()
  }
}
