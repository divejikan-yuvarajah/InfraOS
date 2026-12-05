import type { ApiFailure } from "@infraos/shared-types";

import { ApiError } from "./errors";

export type FeedbackErrorKind =
  | "network"
  | "unauthenticated"
  | "forbidden"
  | "not-found"
  | "conflict"
  | "rate-limit"
  | "server"
  | "validation-delegate"
  | "unknown";

export type FeedbackPresentation = {
  kind: FeedbackErrorKind;
  title: string;
  description?: string;
  showRetry: boolean;
  requestId?: string;
};

function safeRequestId(meta: { requestId?: string } | undefined): string | undefined {
  const id = meta?.requestId?.trim();
  if (!id || id.length > 64) return undefined;
  if (/[\s<>]/.test(id)) return undefined;
  return id;
}

function fromErrorCode(code: string): Omit<FeedbackPresentation, "requestId"> {
  switch (code) {
    case "AUTH_REQUIRED":
    case "SESSION_EXPIRED":
      return {
        kind: "unauthenticated",
        title: "Your session has ended",
        description: "Please sign in again to continue viewing this page.",
        showRetry: false,
      };
    case "FORBIDDEN":
    case "INSUFFICIENT_PERMISSION":
    case "RESOURCE_SCOPE_DENIED":
    case "RESOURCE_NOT_ASSIGNED":
      return {
        kind: "forbidden",
        title: "Access not available",
        description:
          "Your account does not have permission to open this item. Contact your agency administrator if you need access.",
        showRetry: false,
      };
    case "RESOURCE_NOT_FOUND":
      return {
        kind: "not-found",
        title: "Record not found",
        description:
          "We could not find the item you asked for—it may have been moved or removed. Check the link or go back to the list.",
        showRetry: false,
      };
    case "CONFLICT_DETECTED":
    case "DUPLICATE_RESOURCE":
    case "INVALID_STATE_TRANSITION":
      return {
        kind: "conflict",
        title: "Someone else updated this record",
        description:
          "This item changed while you were editing it, or it overlaps with another scheduled job. Refresh the page, review the latest details, and try again.",
        showRetry: true,
      };
    case "RATE_LIMITED":
      return {
        kind: "rate-limit",
        title: "Too many requests right now",
        description:
          "You have sent several requests in a short time. Please wait a few seconds and try again.",
        showRetry: true,
      };
    case "VALIDATION_ERROR":
      return {
        kind: "validation-delegate",
        title: "Please check the highlighted fields",
        description:
          "Some required details are missing or need fixing. Review the messages under the highlighted boxes and submit again.",
        showRetry: false,
      };
    case "INTERNAL_ERROR":
    case "SERVICE_UNAVAILABLE":
    case "NOT_READY":
      return {
        kind: "server",
        title: "Service temporarily unavailable",
        description:
          "Our servers could not finish your request right now. Wait a moment and click Retry, or contact the helpdesk if this keeps happening.",
        showRetry: true,
      };
    default:
      return {
        kind: "unknown",
        title: "We could not complete your request",
        description:
          "An unexpected problem stopped this action. Try again in a moment, or refresh the page.",
        showRetry: true,
      };
  }
}

/** Map Step 16 `ApiFailure` to safe UI copy. Never surfaces raw server messages. */
export function presentApiFailure(failure: ApiFailure): FeedbackPresentation {
  const base = fromErrorCode(failure.error.code);
  return { ...base, requestId: safeRequestId(failure.meta) };
}

/** Map transport-level `ApiError` (fetch client) to safe UI copy. */
export function presentApiError(error: ApiError): FeedbackPresentation {
  if (error.status === 401) {
    return fromErrorCode("AUTH_REQUIRED");
  }
  if (error.status === 403) {
    return fromErrorCode("FORBIDDEN");
  }
  if (error.status === 404) {
    return fromErrorCode("RESOURCE_NOT_FOUND");
  }
  if (error.status === 409) {
    return fromErrorCode("CONFLICT_DETECTED");
  }
  if (error.status === 429) {
    return fromErrorCode("RATE_LIMITED");
  }
  if (error.status >= 500) {
    return fromErrorCode("INTERNAL_ERROR");
  }
  if (error.status === 400 || error.status === 422) {
    return fromErrorCode(error.code === "VALIDATION_ERROR" ? "VALIDATION_ERROR" : "unknown");
  }
  if (error.code) {
    return fromErrorCode(error.code);
  }
  return fromErrorCode("unknown");
}

/** Map unknown thrown values (network/offline) to safe UI copy. */
export function presentUnknownError(error: unknown): FeedbackPresentation {
  if (error instanceof ApiError) {
    return presentApiError(error);
  }
  if (error instanceof TypeError) {
    return {
      kind: "network",
      title: "Connection problem",
      description: "Check your network connection and try again.",
      showRetry: true,
    };
  }
  return fromErrorCode("unknown");
}
