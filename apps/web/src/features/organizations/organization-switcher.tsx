import {
  Alert,
  Button,
  Modal,
  NavLink,
  Skeleton,
  ScrollArea,
  Stack,
  TextInput,
} from '@mantine/core';
import {
  ArrowRightIcon,
  ArrowsLeftRightIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Organization } from '@shipverdict/contracts';
import { useActivateOrganization } from './mutations';
import { OrganizationForm } from './organization-form';
import { useOrganizations } from './queries';

export function OrganizationSwitcher({ userId, currentId }: { userId: string; currentId: string }) {
  const { t } = useTranslation('organizations');
  const [opened, setOpened] = useState(false);

  return (
    <>
      <Button
        variant="default"
        leftSection={<ArrowsLeftRightIcon aria-hidden />}
        onClick={() => setOpened(true)}
      >
        {t(($) => $.switcher.open)}
      </Button>
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={t(($) => $.choose)}
        closeButtonProps={{ 'aria-label': t(($) => $.switcher.close) }}
      >
        <SwitcherContent
          userId={userId}
          currentId={currentId}
          onSelected={() => setOpened(false)}
        />
      </Modal>
    </>
  );
}

function SwitcherContent({
  userId,
  currentId,
  onSelected,
}: {
  userId: string;
  currentId: string;
  onSelected: () => void;
}) {
  const { data } = useOrganizations(userId);

  if (!data) return <Skeleton height={80} />;

  return <OrganizationChoices data={data} currentId={currentId} onSelected={onSelected} />;
}

export function OrganizationChoices({
  data,
  currentId,
  onSelected,
}: {
  data: { organizations: Organization[]; canCreate: boolean };
  currentId?: string;
  onSelected?: () => void;
}) {
  const { t } = useTranslation('organizations');
  const navigate = useNavigate();
  const activate = useActivateOrganization();
  const [filter, setFilter] = useState('');
  const [creating, setCreating] = useState(false);

  if (creating && data.canCreate) {
    return (
      <Stack>
        <OrganizationForm />
        <Button variant="subtle" onClick={() => setCreating(false)}>
          {t(($) => $.switcher.back)}
        </Button>
      </Stack>
    );
  }

  const search = filter.trim().toLowerCase();
  const choices = data.organizations.filter(
    ({ name, slug }) => name.toLowerCase().includes(search) || slug.includes(search),
  );

  return (
    <Stack>
      {(data.organizations.length > 5 || filter) && (
        <TextInput
          aria-label={t(($) => $.switcher.search)}
          placeholder={t(($) => $.switcher.search)}
          leftSection={<MagnifyingGlassIcon aria-hidden />}
          value={filter}
          onChange={(event) => setFilter(event.currentTarget.value)}
        />
      )}
      <ScrollArea.Autosize mah="40vh">
        {choices.map(({ id, name, slug }) => (
          <NavLink
            component="button"
            key={id}
            label={name}
            description={slug}
            active={id === currentId}
            aria-current={id === currentId ? 'true' : undefined}
            style={{ overflowWrap: 'anywhere' }}
            disabled={activate.isPending}
            rightSection={<ArrowRightIcon aria-hidden />}
            onClick={() =>
              activate.mutate(id, {
                onSuccess: (selected) => {
                  onSelected?.();
                  void navigate({ to: '/$slug', params: { slug: selected.slug } });
                },
              })
            }
          />
        ))}
        {choices.length === 0 && <Alert color="gray">{t(($) => $.switcher.empty)}</Alert>}
      </ScrollArea.Autosize>

      {activate.isError && (
        <Alert role="alert" color="red">
          {t(($) => $.switcher.failed)}
        </Alert>
      )}

      {data.canCreate && (
        <Button
          variant="light"
          disabled={activate.isPending}
          leftSection={<PlusIcon aria-hidden />}
          onClick={() => setCreating(true)}
        >
          {t(($) => $.create.submit)}
        </Button>
      )}
    </Stack>
  );
}
