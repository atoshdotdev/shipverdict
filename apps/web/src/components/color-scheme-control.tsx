import { SegmentedControl, useMantineColorScheme } from '@mantine/core';
import { useTranslation } from 'react-i18next';

export function ColorSchemeControl() {
  const { colorScheme, setColorScheme } = useMantineColorScheme();

  const { t } = useTranslation();
  const options = [
    { label: t(($) => $.colorScheme.light), value: 'light' },
    { label: t(($) => $.colorScheme.dark), value: 'dark' },
    { label: t(($) => $.colorScheme.system), value: 'auto' },
  ] as const;

  return (
    <SegmentedControl
      role="radiogroup"
      aria-label={t(($) => $.colorScheme.label)}
      size="xs"
      value={colorScheme}
      onChange={setColorScheme}
      data={options}
    />
  );
}
