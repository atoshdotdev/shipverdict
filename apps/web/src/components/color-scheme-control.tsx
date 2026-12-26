import { SegmentedControl, useMantineColorScheme } from '@mantine/core';

const options = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System', value: 'auto' },
] as const;

export function ColorSchemeControl() {
  const { colorScheme, setColorScheme } = useMantineColorScheme();

  return (
    <SegmentedControl
      role="radiogroup"
      aria-label="Color scheme"
      size="xs"
      value={colorScheme}
      onChange={setColorScheme}
      data={options}
    />
  );
}
