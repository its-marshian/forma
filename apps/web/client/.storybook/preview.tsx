import type { Preview } from '@storybook/nextjs-vite'
import '@onlook/ui/globals.css'
import { TooltipProvider } from '@onlook/ui/tooltip'
import { Archivo, JetBrains_Mono } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { ThemeProvider } from 'next-themes'
import messages from '../messages/en.json'
import { TRPCReactProvider } from './mocks/trpc-react'

// Same fonts as the app (see src/app/layout.tsx); globals.css maps them to font-sans/display/mono.
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
})

// The theme reads --font-archivo / --font-jetbrains at the root, so set them on <html> like the app does.
if (typeof document !== 'undefined') {
  document.documentElement.classList.add(archivo.variable, jetbrainsMono.variable)
}

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Light or dark theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'dark', title: 'Dark' },
          { value: 'light', title: 'Light' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'dark',
  },
  decorators: [
    (Story, context) => (
      <ThemeProvider
        attribute="class"
        forcedTheme={context.globals.theme === 'light' ? 'light' : 'dark'}
        disableTransitionOnChange
      >
        <TRPCReactProvider>
          <NextIntlClientProvider locale="en" messages={messages}>
            <TooltipProvider>
              <div className="font-sans text-foreground">
                <Story />
              </div>
            </TooltipProvider>
          </NextIntlClientProvider>
        </TRPCReactProvider>
      </ThemeProvider>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo'
    }
  },
};

export default preview;
