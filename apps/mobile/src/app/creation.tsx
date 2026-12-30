/**
 * Premier lancement, téléphone du boss : création du compte (étape 1), puis de l'entreprise
 * (étape 2). Le premier exercice (étape 3) est proposé ensuite, sur son propre écran.
 */
import { PASSWORD_MIN_LENGTH, setupCompany } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, View, type TextInputInstance } from 'react-native';

import { queryKeys } from '../data/queries';
import { fill, texts } from '../i18n';
import { toDisplayError } from '../lib/errors';
import { collectErrors, confirmError, loginError, maxLength, passwordError, required, suggestLogin, type FieldErrors } from '../lib/validation';
import { useCore } from '../providers/CoreProvider';
import { useSession } from '../providers/SessionProvider';
import { DEFAULT_ACCENT } from '../theme/presets';
import { useTheme } from '../theme/ThemeProvider';
import { SPACE } from '../theme/tokens';
import { AccentPresetPicker } from '../ui/AccentPicker';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge, Chip } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { ListRow, showComingSoon } from '../ui/layout';
import { Page, StepProgress } from '../ui/Page';
import { TextField } from '../ui/TextField';

type AccountField = 'firstName' | 'lastName' | 'phone' | 'login' | 'password' | 'confirm';
type CompanyField = 'name' | 'activityType' | 'companyPhone' | 'address';

/** Libellés des champs dans les messages du cœur métier. */
const CORE_LABELS: Record<string, string> = {
  firstName: texts.setup.firstName,
  lastName: texts.setup.lastName,
  login: texts.setup.login,
  password: texts.setup.password,
  name: texts.setup.companyName,
  activityType: texts.setup.activityType,
  address: texts.setup.address,
};
const ACCOUNT_FIELDS: readonly string[] = ['firstName', 'lastName', 'login', 'password'];

export default function Creation() {
  const s = texts.setup;
  const ctx = useCore();
  const queryClient = useQueryClient();
  const { signIn } = useSession();
  const { theme, setAccent } = useTheme();

  const [step, setStep] = useState<1 | 2>(1);
  const [account, setAccount] = useState<Record<AccountField, string>>({ firstName: '', lastName: '', phone: '', login: '', password: '', confirm: '' });
  const [loginEdited, setLoginEdited] = useState(false);
  const [company, setCompany] = useState<Record<CompanyField, string>>({ name: '', activityType: '', companyPhone: '', address: '' });
  const [accent, setAccentChoice] = useState(theme.accentHex);
  const [accountErrors, setAccountErrors] = useState<FieldErrors<AccountField>>({});
  const [companyErrors, setCompanyErrors] = useState<FieldErrors<CompanyField>>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Sans création, on revient à la couleur par défaut en quittant l'écran.
  const created = useRef(false);
  useEffect(
    () => () => {
      if (!created.current) setAccent(DEFAULT_ACCENT);
    },
    [setAccent],
  );

  // Bouton retour d'Android : de l'étape 2, revenir à l'étape 1.
  useEffect(() => {
    if (step !== 2) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep(1);
      return true;
    });
    return () => sub.remove();
  }, [step]);

  const setAccountField = (field: AccountField, value: string) => {
    setAccount((a) => {
      const next = { ...a, [field]: value };
      if (field === 'firstName' && !loginEdited) next.login = suggestLogin(value);
      return next;
    });
    if (field === 'login') setLoginEdited(true);
    if (accountErrors[field]) setAccountErrors((e) => ({ ...e, [field]: undefined }));
  };

  const setCompanyField = (field: CompanyField, value: string) => {
    setCompany((c) => ({ ...c, [field]: value }));
    if (companyErrors[field]) setCompanyErrors((e) => ({ ...e, [field]: undefined }));
  };

  const chooseAccent = (hex: string) => {
    setAccentChoice(hex);
    setAccent(hex);
  };

  const goToCompany = () => {
    const errors = collectErrors<AccountField>({
      firstName: required(account.firstName, s.requiredFirstName) ?? maxLength(account.firstName, 100),
      lastName: required(account.lastName, s.requiredLastName) ?? maxLength(account.lastName, 100),
      phone: maxLength(account.phone, 30),
      login: loginError(account.login),
      password: passwordError(account.password),
      confirm: confirmError(account.password, account.confirm),
    });
    setAccountErrors(errors ?? {});
    if (!errors) setStep(2);
  };

  const create = useMutation({
    mutationFn: () =>
      setupCompany(ctx, {
        boss: { firstName: account.firstName, lastName: account.lastName, login: account.login, password: account.password, phone: account.phone },
        company: { name: company.name, activityType: company.activityType, phone: company.companyPhone, address: company.address, primaryColor: accent },
        device: { platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID', label: Platform.OS === 'android' ? Platform.constants.Model : null },
      }),
    onSuccess: ({ company: saved, boss, actor }) => {
      created.current = true;
      queryClient.setQueryData(queryKeys.company, saved);
      queryClient.setQueryData(queryKeys.deviceOwner, boss);
      signIn({ actor, user: boss, mustChangePassword: false });
      // L'accueil ne doit plus être accessible avec le bouton retour : on vide la pile avant d'avancer.
      if (router.canDismiss()) router.dismissAll();
      router.replace({ pathname: '/nouvel-exercice', params: { premier: '1' } });
    },
    onError: (error) => {
      const { message, field } = toDisplayError(error, CORE_LABELS);
      if (field && ACCOUNT_FIELDS.includes(field)) {
        setStep(1);
        setAccountErrors({ [field]: message });
      } else if (field === 'name' || field === 'activityType' || field === 'address') {
        setCompanyErrors({ [field]: message });
      } else {
        setFormError(message);
      }
    },
  });

  const submit = () => {
    setFormError(null);
    const errors = collectErrors<CompanyField>({
      name: required(company.name, s.requiredCompanyName) ?? maxLength(company.name, 100),
      activityType: maxLength(company.activityType, 200),
      companyPhone: maxLength(company.companyPhone, 30),
      address: maxLength(company.address, 200),
    });
    setCompanyErrors(errors ?? {});
    if (!errors) create.mutate();
  };

  // Enchaînement des champs avec la touche « Suivant » du clavier.
  const refs = {
    lastName: useRef<TextInputInstance>(null),
    phone: useRef<TextInputInstance>(null),
    login: useRef<TextInputInstance>(null),
    password: useRef<TextInputInstance>(null),
    confirm: useRef<TextInputInstance>(null),
  };

  if (step === 1) {
    return (
      <Page title={s.title} onBack={() => router.back()} footer={<Button label={s.continue} icon="arrow-forward" onPress={goToCompany} block size="lg" />}>
        <StepProgress step={1} total={3} />
        <View style={{ gap: SPACE.xs }}>
          <AppText variant="headlineMd" accessibilityRole="header">
            {s.accountTitle}
          </AppText>
          <AppText variant="bodyMd" color="onSurfaceVariant">
            {s.accountIntro}
          </AppText>
        </View>
        <TextField
          label={s.firstName}
          value={account.firstName}
          onChangeText={(v) => setAccountField('firstName', v)}
          error={accountErrors.firstName}
          autoCapitalize="words"
          autoComplete="given-name"
          returnKeyType="next"
          onSubmitEditing={() => refs.lastName.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={refs.lastName}
          label={s.lastName}
          value={account.lastName}
          onChangeText={(v) => setAccountField('lastName', v)}
          error={accountErrors.lastName}
          autoCapitalize="words"
          autoComplete="family-name"
          returnKeyType="next"
          onSubmitEditing={() => refs.phone.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={refs.phone}
          label={s.phone}
          value={account.phone}
          onChangeText={(v) => setAccountField('phone', v)}
          error={accountErrors.phone}
          keyboardType="phone-pad"
          autoComplete="tel"
          returnKeyType="next"
          onSubmitEditing={() => refs.login.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={refs.login}
          label={s.login}
          value={account.login}
          onChangeText={(v) => setAccountField('login', v.toLowerCase())}
          error={accountErrors.login}
          helper={s.loginHelper}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          returnKeyType="next"
          onSubmitEditing={() => refs.password.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={refs.password}
          password
          label={s.password}
          value={account.password}
          onChangeText={(v) => setAccountField('password', v)}
          error={accountErrors.password}
          helper={fill(s.passwordHelper, { min: PASSWORD_MIN_LENGTH })}
          autoComplete="new-password"
          returnKeyType="next"
          onSubmitEditing={() => refs.confirm.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={refs.confirm}
          password
          label={s.confirmPassword}
          value={account.confirm}
          onChangeText={(v) => setAccountField('confirm', v)}
          error={accountErrors.confirm}
          autoComplete="new-password"
          returnKeyType="done"
          onSubmitEditing={goToCompany}
        />
      </Page>
    );
  }

  return (
    <Page
      title={s.title}
      onBack={() => setStep(1)}
      footer={
        <>
          {formError ? (
            <View style={{ flexDirection: 'row', gap: SPACE.xs, alignItems: 'center' }} accessibilityRole="alert">
              <Icon name="error-outline" size={18} color="danger" />
              <AppText variant="bodySm" color="danger" style={{ flex: 1 }}>
                {formError}
              </AppText>
            </View>
          ) : null}
          <Button label={s.create} icon="check" onPress={submit} loading={create.isPending} block size="lg" />
        </>
      }
    >
      <StepProgress step={2} total={3} />
      <View style={{ gap: SPACE.xs }}>
        <AppText variant="headlineMd" accessibilityRole="header">
          {s.companyTitle}
        </AppText>
        <AppText variant="bodyMd" color="onSurfaceVariant">
          {s.companyIntro}
        </AppText>
      </View>
      <TextField label={s.companyName} value={company.name} onChangeText={(v) => setCompanyField('name', v)} error={companyErrors.name} autoCapitalize="words" />
      <View style={{ gap: SPACE.xs }}>
        <TextField label={s.activityType} value={company.activityType} onChangeText={(v) => setCompanyField('activityType', v)} error={companyErrors.activityType} autoCapitalize="sentences" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs }}>
          {s.activitySuggestions.map((label) => (
            <Chip key={label} label={label} selected={company.activityType === label} onPress={() => setCompanyField('activityType', company.activityType === label ? '' : label)} />
          ))}
        </View>
      </View>
      <TextField label={s.companyPhone} value={company.companyPhone} onChangeText={(v) => setCompanyField('companyPhone', v)} error={companyErrors.companyPhone} keyboardType="phone-pad" />
      <TextField label={s.address} value={company.address} onChangeText={(v) => setCompanyField('address', v)} error={companyErrors.address} autoCapitalize="sentences" />

      <View style={{ gap: SPACE.sm }}>
        <AppText variant="labelMd" color="onSurfaceVariant">
          {s.color}
        </AppText>
        <AccentPresetPicker value={accent} onChange={chooseAccent} />
      </View>

      <Card>
        <ListRow icon="photo-camera" title={s.logo} right={<Badge label={texts.common.comingSoon} icon="schedule" />} onPress={showComingSoon} />
      </Card>

      <View style={{ flexDirection: 'row', gap: SPACE.xs }}>
        <Icon name="info-outline" size={18} color="onSurfaceVariant" />
        <AppText variant="bodySm" color="onSurfaceVariant" style={{ flex: 1 }}>
          {s.currency}
        </AppText>
      </View>
    </Page>
  );
}
