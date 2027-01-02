import { Alert, Button, Stack, TextInput } from '@mantine/core';
import { schemaResolver, useForm } from '@mantine/form';
import {
  createOrganization,
  type CreateOrganization,
  type Organization,
} from '@shipverdict/contracts';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isSlugConflict, useSaveOrganization } from './mutations';
import { suggestSlug } from './navigation';
import { organizationChanges } from './settings';

const resolveOrganization = schemaResolver(createOrganization.body, { sync: true });

export function OrganizationForm({ organization: initial }: { organization?: Organization }) {
  const [organization] = useState(initial);
  const { t } = useTranslation('organizations');
  const navigate = useNavigate();
  const save = useSaveOrganization(organization);
  const form = useForm<CreateOrganization>({
    mode: 'controlled',
    initialValues: { name: organization?.name ?? '', slug: organization?.slug ?? '' },
    validate: (values) => {
      const errors = resolveOrganization(values);

      if (errors.name) errors.name = t(($) => $.create.invalidName);

      if (errors.slug) errors.slug = t(($) => $.create.invalidSlug);

      return errors;
    },
  });

  const nameProps = form.getInputProps('name');
  const slugProps = form.getInputProps('slug', { withFocus: false });
  const preview = `${window.location.origin}/${form.values.slug}`;

  const unchanged =
    organization && Object.keys(organizationChanges(organization, form.values)).length === 0;

  const submit = form.onSubmit((values) => {
    if (save.isPending || unchanged) return;

    save.mutate(values, {
      onSuccess: ({ slug }) => {
        void navigate({ to: '/$slug', params: { slug }, replace: true });
      },
      onError: (error) => {
        if (isSlugConflict(error)) {
          form.setFieldError(
            'slug',
            t(($) => $.create.conflict),
          );
        }
      },
    });
  });

  return (
    <form noValidate onSubmit={submit}>
      <Stack gap="md">
        <TextInput
          required
          label={t(($) => $.create.name)}
          placeholder={t(($) => $.create.example)}
          autoComplete="organization"
          maxLength={100}
          disabled={save.isPending}
          {...nameProps}
          onChange={(event) => {
            const name = event.currentTarget.value;

            if (organization || form.isTouched('slug')) nameProps.onChange(event);
            else form.setValues({ name, slug: suggestSlug(name) });
          }}
        />

        <TextInput
          required
          label={t(($) => $.create.slug)}
          autoCapitalize="none"
          spellCheck={false}
          description={form.values.slug ? preview : t(($) => $.create.hint)}
          styles={{ description: { overflowWrap: 'anywhere' } }}
          disabled={save.isPending}
          {...slugProps}
        />

        {organization && organization.slug !== form.values.slug && (
          <Alert color="yellow" role="status">
            {t(($) => $.settings.linkWarning)}
          </Alert>
        )}

        {save.isError && !isSlugConflict(save.error) && (
          <Alert role="alert" color="red">
            {organization ? t(($) => $.settings.failed) : t(($) => $.create.failed)}
          </Alert>
        )}

        <Button type="submit" disabled={unchanged} loading={save.isPending}>
          {organization ? t(($) => $.settings.save) : t(($) => $.create.submit)}
        </Button>
      </Stack>
    </form>
  );
}
