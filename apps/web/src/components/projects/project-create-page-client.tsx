"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { RecordHeader } from "@/components/projects/record-ui";
import { fetchAgencies } from "@/lib/admin-agencies/api";
import { createProject } from "@/lib/projects/api";
import { classifyCreateError, type CreateFailure } from "@/lib/projects/create-outcome";
import { projectCreateCachePlan, type ProjectCreateRequest } from "@/lib/projects/create-transform";
import { getProjectCopy } from "@/lib/projects/messages";
import { getAuthEpoch, getMemoryAccessToken, getMemorySession } from "@/lib/auth/state";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";

import { ProjectCreateForm } from "./project-create-form";

export function ProjectCreatePageClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [locale] = useWorkspaceLocale();
  const [failure, setFailure] = useState<CreateFailure | null>(null);
  const copy = getProjectCopy(locale);
  const roleKey = getMemorySession()?.user.roleKey ?? "";
  const platformAdmin = roleKey === "SUPER_ADMIN";
  // Only the platform administrator picks an owning agency; the server re-validates it.
  const agencies = useQuery({
    queryKey: ["project-create-agencies", String(getAuthEpoch()), getMemorySession()?.user.id ?? "", roleKey],
    queryFn: () => fetchAgencies({ status: "ACTIVE" }),
    enabled: platformAdmin,
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: (body: ProjectCreateRequest) => createProject(body),
    retry: false,
    onSuccess: (result) => {
      const plan = projectCreateCachePlan({
        startedEpoch: result.epoch,
        startedToken: result.token,
        currentEpoch: getAuthEpoch(),
        currentToken: getMemoryAccessToken(),
        userId: getMemorySession()?.user.id ?? "",
        roleKey: getMemorySession()?.user.roleKey ?? "",
        projectId: result.project.id,
      });
      if (!plan.invalidate || !plan.href || !plan.queryKey) {
        setFailure("stale");
        return;
      }
      queryClient.setQueryData(plan.queryKey, result.project);
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success(`${result.project.projectCode} — ${copy.saveDraft}`);
      router.push(plan.href);
    },
    onError: (error) => {
      const kind = classifyCreateError(error);
      setFailure(kind);
      toast.error(copy.errors[kind]);
    },
  });

  return (
    <StaffWorkspaceShell title={copy.createTitle} description={copy.createSubtitle} wide hidePageHeader><div className="max-w-[1600px] mx-auto px-4 sm:px-gutter-desktop py-4 pb-10">
      <RecordHeader
        eyebrow="ProjectTrace · New Record"
        title={copy.createTitle}
        subtitle={copy.createSubtitle}
        secondaryActions={
          <Link href="/projects" className="type-label inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-text-secondary hover:bg-surface-muted">
            {copy.cancel}
          </Link>
        }
      />
      {locale !== "en" ? <p className="spp-small mb-3">{copy.nativeReview}</p> : null}
      <ProjectCreateForm
        copy={copy}
        failure={failure}
        pending={mutation.isPending}
        agencyChoice={
          platformAdmin
            ? {
                options: (agencies.data?.agencies ?? []).map((agency) => ({ id: agency.id, label: `${agency.name} (${agency.code})` })),
                unavailable: agencies.isError,
              }
            : null
        }
        onCancel={() => router.push("/projects")}
        onSubmitBody={async (body) => {
          setFailure(null);
          await mutation.mutateAsync(body);
        }}
      />
    </div></StaffWorkspaceShell>
  );
}
