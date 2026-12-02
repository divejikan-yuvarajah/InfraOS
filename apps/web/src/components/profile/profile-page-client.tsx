"use client";

import { AlertTriangleIcon, ArrowRightIcon, CheckCircle2Icon, CheckIcon, LockIcon, LogOutIcon, PencilIcon, RefreshCwIcon, RotateCcwIcon, SaveIcon, SettingsIcon, ShieldCheckIcon, ShieldIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { ThemeSwitch } from "@/components/shell/theme-switch";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { ROLE_LABELS, initialsOf } from "@/components/auth/workspace-nav";
import { logoutWithAuthClient } from "@/lib/auth/client";
import {
  getAuthEpoch,
  getMemoryAccessToken,
  getMemorySession,
  setAuthenticated,
  subscribeAuth,
} from "@/lib/auth/state";
import type { AuthLocale } from "@/lib/auth/types";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";
import {
  useWorkspaceDensity,
  useWorkspaceReducedMotion,
} from "@/lib/i18n/workspace-preferences";
import { fetchSelfProfile, updateSelfProfile } from "@/lib/profile/api";
import {
  getProfileCopy,
  getSettingsCopy,
  type ProfileCopy,
  type SettingsCopy,
} from "@/lib/profile/messages";
import type { SelfProfile } from "@/lib/profile/types";
import { classifyEditError } from "@/lib/projects/edit-outcome";

type NameFormValues = { firstName: string; lastName: string };

const nameFormSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
});

function formatLastLogin(iso: string | null, locale: AuthLocale): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat(
      locale === "si" ? "si-LK" : locale === "ta" ? "ta-LK" : "en-LK",
      {
        dateStyle: "medium",
        timeStyle: "short",
      },
    ).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ProfilePageClient({
  mode = "profile",
}: {
  mode?: "profile" | "settings";
}) {
  const router = useRouter();
  const [locale, setLocale] = useWorkspaceLocale();
  const [density, setDensity] = useWorkspaceDensity();
  const [reducedMotion, setReducedMotion] = useWorkspaceReducedMotion();
  const copy = getProfileCopy(locale);
  const settingsCopy = getSettingsCopy(locale);

  const epoch = useSyncExternalStore(subscribeAuth, getAuthEpoch, () => 0);
  const hasToken = useSyncExternalStore(
    subscribeAuth,
    () => Boolean(getMemoryAccessToken()),
    () => false,
  );
  const queryClient = useQueryClient();

  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const profileQuery = useQuery({
    queryKey: ["profile", "me", epoch],
    queryFn: fetchSelfProfile,
    enabled: hasToken,
    retry: false,
  });

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logoutWithAuthClient();
    } finally {
      router.replace("/login");
    }
  };

  const pageTitle = mode === "settings" ? settingsCopy.title : copy.title;
  const pageSubtitle =
    mode === "settings" ? settingsCopy.subtitle : copy.subtitle;

  return (
    <StaffWorkspaceShell
      title={pageTitle}
      subtitle={pageSubtitle}
      section="Personal Workspace"
      breadcrumbs={[{ label: pageTitle }]}
      scopeLabel={profileQuery.data?.agencyName ?? undefined}
      actions={
        mode === "profile" ? (
          <Link
            href="/settings"
            className="type-label inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted"
          >
            <SettingsIcon className="size-4" aria-hidden="true" />
            <span>{settingsCopy.title}</span>
          </Link>
        ) : (
          <Link
            href="/profile"
            className="type-label inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted"
          >
            <UserIcon className="size-4" aria-hidden="true" />
            <span>{settingsCopy.profileLink}</span>
          </Link>
        )
      }
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-gutter-desktop py-6 space-y-6 pb-12">
        {!hasToken || profileQuery.isPending ? (
          <LoadingState variant="section" label="Loading profile" />
        ) : profileQuery.isError ? (
          <ErrorState title={copy.loadError} onRetry={() => void profileQuery.refetch()} />
        ) : (
          <ProfileWorkspaceGrid
            profile={profileQuery.data}
            copy={copy}
            settingsCopy={settingsCopy}
            locale={locale}
            onLocaleChange={setLocale}
            density={density}
            onDensityChange={setDensity}
            reducedMotion={reducedMotion}
            onReducedMotionChange={setReducedMotion}
            epoch={epoch}
            confirmSignOut={confirmSignOut}
            onConfirmSignOutChange={setConfirmSignOut}
            signingOut={signingOut}
            onSignOut={() => void handleSignOut()}
            onReload={() => void profileQuery.refetch()}
            onSaved={(next) => {
              queryClient.setQueryData(["profile", "me", epoch], next);
              const current = getMemorySession();
              if (current) {
                setAuthenticated({
                  ...current,
                  user: {
                    ...current.user,
                    firstName: next.firstName,
                    lastName: next.lastName,
                    displayName: next.displayName,
                  },
                });
              }
            }}
          />
        )}
      </div>
    </StaffWorkspaceShell>
  );
}

function ProfileWorkspaceGrid({
  profile,
  copy,
  settingsCopy,
  locale,
  onLocaleChange,
  density,
  onDensityChange,
  reducedMotion,
  onReducedMotionChange,
  epoch,
  confirmSignOut,
  onConfirmSignOutChange,
  signingOut,
  onSignOut,
  onReload,
  onSaved,
}: {
  profile: SelfProfile;
  copy: ProfileCopy;
  settingsCopy: SettingsCopy;
  locale: AuthLocale;
  onLocaleChange: (l: AuthLocale) => void;
  density: "standard" | "dense";
  onDensityChange: (d: "standard" | "dense") => void;
  reducedMotion: boolean;
  onReducedMotionChange: (r: boolean) => void;
  epoch: number;
  confirmSignOut: boolean;
  onConfirmSignOutChange: (v: boolean) => void;
  signingOut: boolean;
  onSignOut: () => void;
  onReload: () => void;
  onSaved: (next: SelfProfile) => void;
}) {
  const [banner, setBanner] = useState<
    | { kind: "saved" | "unchanged" }
    | { kind: "conflict" | "forbidden" | "other" }
    | null
  >(null);

  const form = useForm<NameFormValues>({
    resolver: zodResolver(nameFormSchema),
    defaultValues: {
      firstName: profile.firstName,
      lastName: profile.lastName,
    },
  });

  useEffect(() => {
    form.reset({
      firstName: profile.firstName,
      lastName: profile.lastName,
    });
  }, [profile.revision, profile.firstName, profile.lastName, form]);

  const mutation = useMutation({
    mutationFn: (values: NameFormValues) =>
      updateSelfProfile({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        revision: profile.revision,
      }),
    onSuccess: (next) => {
      onSaved(next);
      setBanner({ kind: "saved" });
    },
    onError: (err) => {
      const failure = classifyEditError(err);
      if (failure === "conflict") {
        setBanner({ kind: "conflict" });
      } else if (failure === "denied") {
        setBanner({ kind: "forbidden" });
      } else {
        setBanner({ kind: "other" });
      }
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    setBanner(null);
    if (
      values.firstName.trim() === profile.firstName &&
      values.lastName.trim() === profile.lastName
    ) {
      setBanner({ kind: "unchanged" });
      return;
    }
    mutation.mutate(values);
  });

  const displayName =
    profile.displayName ||
    `${profile.firstName} ${profile.lastName}`.trim() ||
    profile.email;
  const roleLabel = ROLE_LABELS[profile.roleKey] ?? profile.roleKey;
  const agencyDisplay =
    profile.agencyName ?? profile.agencyId ?? "All Agencies (National)";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN (4 Cols): Identity Summary & Security/Session Actions */}
      <div className="lg:col-span-4 space-y-6">
        {/* 1. Profile Identity Card */}
        <section
          aria-label="Officer Identity Summary"
          className="bg-surface-container-lowest rounded border border-outline-variant/30 shadow-2xs overflow-hidden relative"
        >
          {/* Top Accent Thread */}
          <div className="h-[3px] w-full bg-secondary" />

          <div className="p-6">
            <div className="flex items-start gap-4">
              <div className="relative shrink-0">
                <div className="w-16 h-16 rounded bg-primary text-primary-foreground flex items-center justify-center font-headline-md text-xl font-bold border-2 border-outline-variant/40 shadow-sm">
                  {initialsOf(displayName)}
                </div>
                <span
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-status-success-fg text-background flex items-center justify-center ring-2 ring-surface"
                  title={copy.verified}
                >
                  <CheckIcon className="size-3" aria-hidden="true" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="font-title-lg text-title-lg text-on-surface truncate">
                  {displayName}
                </h2>
                <p className="text-body-md text-on-surface-variant font-medium truncate">
                  {profile.email}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary text-primary-foreground text-xs font-bold font-mono">
                    <span className="text-secondary-container">●</span>{" "}
                    {profile.roleKey}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-container text-on-surface text-xs font-semibold">
                    {roleLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Institutional Lineage Details */}
            <div className="mt-6 pt-4 border-t border-outline-variant/25 space-y-3 text-body-md">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs text-on-surface-variant font-medium">
                  {copy.agency}
                </span>
                <div className="text-right">
                  <div className="text-xs font-semibold text-on-surface">
                    {agencyDisplay}
                  </div>
                  <div className="text-xs text-on-surface-variant font-mono">
                    {profile.agencyId ? `ID: ${profile.agencyId}` : "National Scope"}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-on-surface-variant font-medium">
                  {copy.verified}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-status-success-border bg-status-success-bg px-2.5 py-0.5 text-xs font-semibold text-status-success-fg">
                  <span>✓</span> {profile.status} · Email Verified
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-on-surface-variant font-medium">
                  {copy.lastLogin}
                </span>
                <span className="text-xs font-mono text-on-surface tabular-nums">
                  {formatLastLogin(profile.lastLoginAt, locale)}
                </span>
              </div>
            </div>
          </div>

          {/* Subtle Bottom Bar */}
          <div className="px-6 py-3 bg-surface-container-low/60 border-t border-outline-variant/25 flex items-center justify-between text-xs text-on-surface-variant">
            <span className="flex items-center gap-1.5">
              <ShieldIcon className="size-5 text-secondary" aria-hidden="true" />
              <span>RBAC Policy Enforced</span>
            </span>
            <span className="font-mono font-semibold text-on-surface tabular-nums">
              rev #{profile.revision}
            </span>
          </div>
        </section>

        {/* 2. Security & Session Actions Card */}
        <section
          aria-label="Security and Session Controls"
          className="bg-surface-container-lowest rounded border border-outline-variant/30 shadow-2xs overflow-hidden"
        >
          <div className="p-5 border-b border-outline-variant/25 flex items-center justify-between">
            <div>
              <h2 className="font-title-md text-title-md text-on-surface flex items-center gap-2">
                <ShieldIcon className="size-4.5 text-on-surface-variant" aria-hidden="true" />
                <span>Security &amp; Authentication</span>
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {settingsCopy.subtitle}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {/* Password Reset Link Action */}
            <div className="p-3.5 rounded bg-surface-container-low/50 border border-outline-variant/30 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                  <span>{settingsCopy.passwordReset}</span>
                </div>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {settingsCopy.passwordResetBody}
                </p>
              </div>
              <Link
                href="/forgot-password"
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-lowest border border-outline-variant/60 text-xs font-semibold text-on-surface hover:bg-surface-container hover:border-outline transition-colors shadow-2xs"
              >
                <RotateCcwIcon className="size-5 text-secondary" aria-hidden="true" />
                <span>Request Reset</span>
              </Link>
            </div>

            {/* Active Session Telemetry */}
            <div className="p-3.5 rounded bg-surface-container-low/50 border border-outline-variant/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-status-success-fg" />
                  <span>Active Command Session</span>
                </span>
                <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-status-success-bg text-status-success-fg border border-status-success-border font-semibold">
                  ACTIVE (EPOCH #{epoch})
                </span>
              </div>
              <div className="text-xs text-on-surface-variant leading-relaxed">
                {settingsCopy.demoEmail}
              </div>
            </div>

            {/* Sign Out Flow with Inline Confirmation */}
            <div className="pt-2 border-t border-outline-variant/25 space-y-3">
              {!confirmSignOut ? (
                <button
                  type="button"
                  onClick={() => onConfirmSignOutChange(true)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded border border-error/30 bg-error-container/25 hover:bg-error-container/50 text-on-error-container text-xs font-bold transition-colors group"
                >
                  <span className="flex items-center gap-2">
                    <LogOutIcon className="size-4 text-error" aria-hidden="true" />
                    <span>{settingsCopy.signOut}</span>
                  </span>
                  <ArrowRightIcon className="size-4 text-error group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </button>
              ) : (
                <div
                  id="signoutConfirmation"
                  className="p-3.5 rounded bg-error-container/40 border border-error/40 space-y-2.5"
                  role="region"
                  aria-label="Confirm session termination"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangleIcon className="size-4 text-error mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="text-xs font-bold text-on-error-container">
                        Confirm Session Termination?
                      </div>
                      <p className="text-xs text-on-error-container/90 mt-0.5 leading-snug">
                        This will revoke your active bearer token and return you to the sovereign sign-in gateway.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={() => onConfirmSignOutChange(false)}
                      className="px-2.5 py-1 rounded bg-surface-container-lowest border border-outline-variant/60 text-xs font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
                    >
                      {copy.cancel}
                    </button>
                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={onSignOut}
                      className="px-3 py-1 rounded bg-destructive text-destructive-foreground text-xs font-bold hover:brightness-110 transition-all shadow-2xs"
                    >
                      {signingOut ? "Signing out…" : "Terminate Now"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* RIGHT COLUMN (8 Cols): Editable Profile Form & Workspace Preferences */}
      <div className="lg:col-span-8 space-y-6">
        <nav
          aria-label="Personal workspace sections"
          data-slot="personal-workspace-nav"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-1">
            <a
              href="#account-identity"
              className="rounded-md px-3 py-1.5 font-semibold text-text hover:bg-surface-muted"
            >
              Account Identity
            </a>
            <a
              href="#preference-studio"
              className="rounded-md px-3 py-1.5 font-semibold text-text-secondary hover:bg-surface-muted hover:text-text"
            >
              Preference Studio
            </a>
          </div>
          <Link
            href="/settings/ai"
            className="rounded-md border border-border bg-surface-muted px-2.5 py-1 font-semibold text-text-secondary hover:bg-surface-hover hover:text-text"
          >
            AI Assistant Settings →
          </Link>
        </nav>

        {/* SECTION 1: Account Identity Form */}
        <section
          id="account-identity"
          aria-label="Account Identity Form"
          className="bg-surface rounded-lg border border-border shadow-2xs overflow-hidden"
        >
          {/* Section Header */}
          <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-text">
                  Account Identity
                </h2>
                <span className="px-2 py-0.5 text-xs font-mono font-semibold bg-surface-muted text-text-secondary rounded border border-border tabular-nums">
                  rev: {profile.revision}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                {copy.subtitle}
              </p>
            </div>
            <span
              data-slot="storage-scope-account"
              className="inline-flex items-center gap-1 rounded-full border border-status-info-border bg-status-info-bg px-2.5 py-0.5 text-xs font-semibold text-status-info-fg self-start sm:self-center"
            >
              Synced to Account
            </span>
          </div>

          {/* Form Body */}
          <form className="p-6 space-y-6" onSubmit={onSubmit} noValidate>
            {/* Optimistic Concurrency / Revision Banner */}
            {banner?.kind === "conflict" ? (
              <div
                className="p-3.5 rounded bg-error-container/35 border border-error/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                role="alert"
              >
                <div className="flex items-start gap-2.5">
                  <RefreshCwIcon className="size-4.5 text-error mt-0.5" aria-hidden="true" />
                  <div className="text-xs text-on-error-container leading-relaxed">
                    <strong className="font-bold block">
                      Concurrent Modification Detected (409)
                    </strong>
                    <span>{copy.conflict}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBanner(null);
                    onReload();
                  }}
                  className="px-3 py-1.5 rounded bg-destructive text-destructive-foreground text-xs font-bold shrink-0"
                >
                  {copy.reload}
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded bg-surface-container-low/70 border border-outline-variant/40 flex items-start gap-3">
                <CheckCircle2Icon className="size-4.5 text-secondary mt-0.5" aria-hidden="true" />
                <div className="text-xs text-on-surface-variant leading-relaxed">
                  <strong className="text-on-surface font-semibold">
                    Concurrency Protection Active:
                  </strong>{" "}
                  Updates to your profile require revision token{" "}
                  <code className="px-1 py-0.5 bg-surface-container-lowest rounded border border-outline-variant/40 font-mono text-xs text-on-surface">
                    rev:{profile.revision}
                  </code>
                  . If another administrator updates your record simultaneously, you will be prompted to reconcile before overwriting.
                </div>
              </div>
            )}

            {/* Editable Fields Grid (First Name / Last Name) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-firstName"
                  className="block text-label-md font-label-md text-on-surface mb-1.5"
                >
                  {copy.firstName} <span className="text-secondary">*</span>
                </label>
                <div className="relative">
                  <input
                    id="profile-firstName"
                    type="text"
                    autoComplete="given-name"
                    aria-invalid={Boolean(form.formState.errors.firstName)}
                    disabled={mutation.isPending}
                    {...form.register("firstName")}
                    className="w-full px-3.5 py-2 rounded bg-surface-container-low/50 border border-outline-variant/80 text-on-surface text-body-md font-medium focus:bg-surface-container-lowest focus:border-secondary focus:outline-none transition-colors"
                  />
                  <PencilIcon className="size-4 text-outline absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                </div>
                {form.formState.errors.firstName && (
                  <p className="text-xs text-error font-semibold mt-1" role="alert">
                    {form.formState.errors.firstName.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-lastName"
                  className="block text-label-md font-label-md text-on-surface mb-1.5"
                >
                  {copy.lastName} <span className="text-secondary">*</span>
                </label>
                <div className="relative">
                  <input
                    id="profile-lastName"
                    type="text"
                    autoComplete="family-name"
                    aria-invalid={Boolean(form.formState.errors.lastName)}
                    disabled={mutation.isPending}
                    {...form.register("lastName")}
                    className="w-full px-3.5 py-2 rounded bg-surface-container-low/50 border border-outline-variant/80 text-on-surface text-body-md font-medium focus:bg-surface-container-lowest focus:border-secondary focus:outline-none transition-colors"
                  />
                  <PencilIcon className="size-4 text-outline absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                </div>
                {form.formState.errors.lastName && (
                  <p className="text-xs text-error font-semibold mt-1" role="alert">
                    {form.formState.errors.lastName.message}
                  </p>
                )}
              </div>
            </div>

            {/* Read-Only Governance Credentials Divider */}
            <div className="pt-2 border-t border-outline-variant/25">
              <div className="flex items-center justify-between mb-3">
                <span className="text-label-sm font-label-sm text-on-surface-variant">
                  Immutable Institutional Credentials
                </span>
                <span className="text-xs text-outline flex items-center gap-1">
                  <LockIcon className="size-3.5" aria-hidden="true" />
                  Managed by National Directory
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Read-Only Email */}
                <div className="p-3 rounded bg-surface-container-low/60 border border-outline-variant/40">
                  <div className="flex items-center justify-between text-xs text-on-surface-variant font-medium mb-1">
                    <span>{copy.email}</span>
                    <span className="font-mono text-xs text-outline">
                      [ READ-ONLY ]
                    </span>
                  </div>
                  <div className="text-xs font-mono font-semibold text-on-surface truncate">
                    {profile.email}
                  </div>
                </div>

                {/* Read-Only Agency */}
                <div className="p-3 rounded bg-surface-container-low/60 border border-outline-variant/40">
                  <div className="flex items-center justify-between text-xs text-on-surface-variant font-medium mb-1">
                    <span>{copy.agency}</span>
                    <span className="font-mono text-xs text-outline">
                      [ READ-ONLY ]
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-on-surface truncate">
                    {agencyDisplay}
                  </div>
                </div>

                {/* Read-Only Role Key */}
                <div className="p-3 rounded bg-surface-container-low/60 border border-outline-variant/40">
                  <div className="flex items-center justify-between text-xs text-on-surface-variant font-medium mb-1">
                    <span>{copy.role}</span>
                    <span className="font-mono text-xs text-outline">
                      [ READ-ONLY ]
                    </span>
                  </div>
                  <div className="text-xs font-mono font-semibold text-secondary truncate">
                    {profile.roleKey} ({roleLabel})
                  </div>
                </div>
              </div>
            </div>

            {/* Form Footer with Save Feedback & Buttons */}
            <div className="pt-4 border-t border-outline-variant/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs" role="status">
                {banner?.kind === "saved" ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-status-success-bg border border-status-success-border text-status-success-fg font-semibold">
                    <CheckCircle2Icon className="size-4 text-status-success-fg" aria-hidden="true" />
                    <span>
                      {copy.saved} (rev #{profile.revision})
                    </span>
                  </span>
                ) : banner?.kind === "unchanged" ? (
                  <span className="text-on-surface-variant font-medium">
                    No changes to save.
                  </span>
                ) : banner?.kind === "forbidden" ? (
                  <span className="text-error font-semibold">
                    {copy.forbidden}
                  </span>
                ) : banner?.kind === "other" ? (
                  <span className="text-error font-semibold">
                    {copy.unavailable}
                  </span>
                ) : (
                  <span className="text-on-surface-variant">
                    {copy.nativeReview}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 self-end sm:self-auto">
                <button
                  type="button"
                  disabled={mutation.isPending || !form.formState.isDirty}
                  onClick={() => {
                    setBanner(null);
                    form.reset({
                      firstName: profile.firstName,
                      lastName: profile.lastName,
                    });
                  }}
                  className="px-3.5 py-2 rounded bg-surface-container-lowest border border-outline-variant/60 text-on-surface text-xs font-semibold hover:bg-surface-container-low transition-colors disabled:opacity-50"
                >
                  {copy.cancel}
                </button>
                <button
                  type="submit"
                  disabled={mutation.isPending}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
                >
                  <SaveIcon className="size-4" aria-hidden="true" />
                  <span>{mutation.isPending ? copy.saving : copy.save}</span>
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* SECTION 2: Preference Studio */}
        <section
          id="preference-studio"
          aria-label="Preference Studio"
          className="bg-surface rounded-lg border border-border shadow-2xs overflow-hidden"
        >
          <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-text">
                Preference Studio
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Appearance, display language, density, and reduced-motion settings stored locally in this browser.
              </p>
            </div>
            <span
              data-slot="storage-scope-device"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-semibold text-text-secondary self-start sm:self-center"
              title="Stored locally in this browser; does not alter public landing or sign-in pages"
            >
              Saved on This Device
            </span>
          </div>

          <div className="p-6 space-y-6">
            {/* Trilingual Interface Language Selector Cards */}
            <div>
              <label className="block text-label-md font-label-md text-on-surface mb-1">
                Workspace Language Selection
              </label>
              <p className="text-xs text-on-surface-variant mb-3">
                Select your preferred constitutional language for navigation rails, status chips, and statutory headers.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      code: "en" as const,
                      badge: "EN • DEFAULT",
                      title: "English",
                      sub: "International / Technical Cadastral Standard",
                    },
                    {
                      code: "si" as const,
                      badge: "SI • සිංහල",
                      title: "සිංහල",
                      sub: "ජාතික යටිතල පහසුකම් විධාන අතුරුමුහුණත",
                    },
                    {
                      code: "ta" as const,
                      badge: "TA • தமிழ்",
                      title: "தமிழ்",
                      sub: "தேசிய உள்கட்டமைப்பு கட்டளை இடைமுகம்",
                    },
                  ] as const
                ).map((lang) => {
                  const active = locale === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      lang={lang.code}
                      aria-pressed={active}
                      onClick={() => onLocaleChange(lang.code)}
                      className={
                        active
                          ? "text-left p-3.5 rounded border-2 border-secondary bg-secondary-fixed/25 relative transition-all shadow-2xs"
                          : "text-left p-3.5 rounded border border-outline-variant/60 bg-surface-container-lowest hover:bg-surface-container-low hover:border-outline transition-all"
                      }
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={
                            active
                              ? "text-xs font-bold font-mono text-secondary"
                              : "text-xs font-bold font-mono text-on-surface-variant"
                          }
                        >
                          {lang.badge}
                        </span>
                        {active ? (
                          <span className="w-4 h-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                            <CheckIcon className="size-5" aria-hidden="true" />
                          </span>
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-outline-variant" />
                        )}
                      </div>
                      <div className="font-title-md text-title-md text-on-surface mt-1.5">
                        {lang.title}
                      </div>
                      <div className="text-xs text-on-surface-variant mt-0.5">
                        {lang.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Operational Display & Telemetry Preferences */}
            <div className="pt-4 border-t border-outline-variant/25 space-y-3">
              <span className="block text-label-sm font-label-sm text-on-surface-variant">
                Display Density &amp; Telemetry Options
              </span>

              {/* Row 0: Appearance Theme */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded bg-surface-container-low/50 border border-outline-variant/30">
                <div>
                  <div className="text-xs font-semibold text-on-surface flex items-center gap-2">
                    <span>Appearance Theme</span>
                    <span className="px-1.5 py-0.5 text-xs font-mono bg-surface-container text-on-surface-variant rounded">
                      Local Browser
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Switch the authenticated workspace between Light, Dark, or your operating system theme.
                  </p>
                </div>
                <ThemeSwitch locale={locale} className="shrink-0 self-start sm:self-center" />
              </div>

              {/* Row 1: Table & Ledger Density */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded bg-surface-container-low/50 border border-outline-variant/30">
                <div>
                  <div className="text-xs font-semibold text-on-surface flex items-center gap-2">
                    <span>Display Density Configuration</span>
                    <span className="px-1.5 py-0.5 text-xs font-mono bg-surface-container text-on-surface-variant rounded">
                      Local Browser
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Adjust row padding across Project Operations tables and RoadSync conflict queues.
                  </p>
                </div>
                <div className="flex items-center bg-surface-container-lowest p-0.5 rounded border border-outline-variant/50 shrink-0 self-start sm:self-center">
                  <button
                    type="button"
                    aria-pressed={density === "standard"}
                    onClick={() => onDensityChange("standard")}
                    className={
                      density === "standard"
                        ? "px-2.5 py-1 text-xs font-bold rounded-xs bg-primary text-primary-foreground"
                        : "px-2.5 py-1 text-xs font-medium text-on-surface-variant hover:text-on-surface"
                    }
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    aria-pressed={density === "dense"}
                    onClick={() => onDensityChange("dense")}
                    className={
                      density === "dense"
                        ? "px-2.5 py-1 text-xs font-bold rounded-xs bg-primary text-primary-foreground"
                        : "px-2.5 py-1 text-xs font-medium text-on-surface-variant hover:text-on-surface"
                    }
                  >
                    Dense Map
                  </button>
                </div>
              </div>

              {/* Row 2: Reduced Motion / Telemetry Pulse */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded bg-surface-container-low/50 border border-outline-variant/30">
                <div>
                  <div className="text-xs font-semibold text-on-surface flex items-center gap-2">
                    <span>Reduced Motion Telemetry</span>
                    <span className="px-1.5 py-0.5 text-xs font-mono border border-dashed border-outline-variant text-on-surface-variant rounded-xs">
                      [ ACCESSIBILITY ]
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Minimize pulsing radar rings and transition animations across GIS and dashboard surfaces.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reducedMotion}
                  onClick={() => onReducedMotionChange(!reducedMotion)}
                  className={`px-3 py-1 rounded text-xs font-bold border transition-colors shrink-0 self-start sm:self-center ${
                    reducedMotion
                      ? "bg-primary text-primary-foreground border-secondary"
                      : "bg-surface-container-lowest text-on-surface border-outline-variant/60 hover:bg-surface-container"
                  }`}
                >
                  {reducedMotion ? "Reduced Motion: ON" : "Standard Motion"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Institutional Governance & Audit Footnote Card */}
        <div className="bg-primary text-primary-foreground rounded border border-white/10 p-5 shadow-ambient relative overflow-hidden">
          <div className="absolute inset-0 cad-grid-dark opacity-20 pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded bg-surface flex items-center justify-center text-secondary-container shrink-0 mt-0.5">
                <ShieldCheckIcon className="size-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-title-md text-title-md text-white">
                    Need Elevated Corridor Jurisdiction?
                  </h3>
                  <span className="px-1.5 py-0.5 text-xs font-mono bg-surface text-primary-fixed rounded-xs">
                    National Registry
                  </span>
                </div>
                <p className="text-xs text-primary-fixed-dim mt-1 max-w-xl leading-relaxed">
                  Agency scope assignments and statutory sign-off authority are governed by{" "}
                  <strong className="text-white">SUPER_ADMIN</strong> and{" "}
                  <strong className="text-white">GOV_ADMIN</strong> directory controllers.
                </p>
              </div>
            </div>
            <Link
              href="/admin/agencies"
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface hover:bg-surface-muted border border-border text-xs font-semibold text-text transition-colors self-start sm:self-center"
            >
              <span>View Agency Directory</span>
              <ArrowRightIcon className="size-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
