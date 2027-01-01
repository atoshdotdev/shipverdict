import { Alert, Button, Stack, TextInput } from '@mantine/core';
import { schemaResolver, useForm } from '@mantine/form';
import { createOrganization, type CreateOrganization } from '@shipverdict/contracts';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { isSlugConflict, useCreateOrganization } from './mutations';
import { suggestSlug } from './navigation';

const resolveOrganization = schemaResolver(createOrganization.body, { sync: true });

export function CreateOrganizationForm() {
  const { t } = useTranslation('organizations');
  const navigate = useNavigate();
  const create = useCreateOrganization();
  const form = useForm<CreateOrganization>({
    mode: 'controlled',
    initialValues: { name: '', slug: '' },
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

  const submit = form.onSubmit((values) => {
    if (create.isPending) return;

    create.mutate(values, {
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
          disabled={create.isPending}
          {...nameProps}
          onChange={(event) => {
            const name = event.currentTarget.value;

            if (form.isTouched('slug')) nameProps.onChange(event);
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
          disabled={create.isPending}
          {...slugProps}
        />

        {create.isError && !isSlugConflict(create.error) && (
          <Alert role="alert" color="red">
            {t(($) => $.create.failed)}
          </Alert>
        )}

        <Button type="submit" loading={create.isPending}>
          {t(($) => $.create.submit)}
        </Button>
      </Stack>
    </form>
  );
}
