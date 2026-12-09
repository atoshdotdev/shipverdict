import { createTheme, type CSSVariablesResolver } from '@mantine/core';

const elevatedSurface = { backgroundColor: 'var(--app-color-elevated)' };

export const theme = createTheme({
  fontFamily: 'Geist, sans-serif',
  fontFamilyMonospace: 'Geist Mono, monospace',
  colors: {
    primary: [
      'oklch(0.97 0.0162 47.91)',
      'oklch(0.9088 0.038 46.57)',
      'oklch(0.8477 0.0594 45.24)',
      'oklch(0.7865 0.0807 43.91)',
      'oklch(0.7254 0.1021 42.57)',
      'oklch(0.6642 0.1235 41.24)',
      'oklch(0.6031 0.1448 39.91)',
      'oklch(0.5419 0.1662 38.57)',
      'oklch(0.471 0.1288 37.24)',
      'oklch(0.4 0.0914 35.91)',
    ],
  },
  primaryColor: 'primary',
  primaryShade: { light: 7, dark: 7 },
  autoContrast: true,
  defaultRadius: 'md',
  components: {
    AppShell: { styles: { navbar: elevatedSurface, aside: elevatedSurface } },
    Card: { styles: { root: elevatedSurface } },
    Drawer: { styles: { content: elevatedSurface } },
    Menu: { styles: { dropdown: elevatedSurface } },
    Modal: { styles: { content: elevatedSurface } },
    Paper: { styles: { root: elevatedSurface } },
    Popover: { styles: { dropdown: elevatedSurface } },
  },
});

export const cssVariablesResolver: CSSVariablesResolver = (theme) => ({
  variables: {},
  light: {
    '--mantine-color-body': 'oklch(0.9851 0 0)',
    '--mantine-color-text': 'oklch(0.1822 0 0)',
    '--app-color-elevated': theme.white,
  },
  dark: {
    '--mantine-color-body': 'oklch(0.1822 0 0)',
    '--mantine-color-text': 'oklch(0.9851 0 0)',
    '--app-color-elevated': 'oklch(0.235 0 0)',
  },
});
