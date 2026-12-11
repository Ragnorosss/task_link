"use client";

import { useEffect, useRef } from "react";

import { useAuth } from "@/providers/auth.provider";

import { workspaceMemberService } from "@/lib/firebase/workspace-member.service";

export function useWorkspaceProfileSync(workspaceIds: string[], enabled: boolean): void {
  const { user, profile, isLoading, error } = useAuth();

  const uid = user?.uid;
  const isVerified = user?.emailVerified;

  const profileKey =
    profile && profile.uid === uid
      ? JSON.stringify([profile.uid, profile.displayName, profile.photoURL])
      : null;

  const workspaceKey = JSON.stringify([...new Set(workspaceIds)].sort());

  const operationsRef = useRef(new Map<string, Promise<void>>());

  const queuesRef = useRef(new Map<string, Promise<void>>());

  const canSync = Boolean(enabled && uid && isVerified && profileKey && !isLoading && !error);

  useEffect(() => {
    const operations = operationsRef.current;
    const queues = queuesRef.current;

    if (!canSync || !profileKey || !uid) {
      operations.clear();
      return;
    }

    const ids = JSON.parse(workspaceKey) as string[];

    const activeKeys = new Set(ids.map((workspaceId) => JSON.stringify([profileKey, workspaceId])));

    for (const key of operations.keys()) {
      if (!activeKeys.has(key)) {
        operations.delete(key);
      }
    }

    for (const workspaceId of ids) {
      const key = JSON.stringify([profileKey, workspaceId]);

      const queueKey = JSON.stringify([uid, workspaceId]);

      if (operations.has(key)) {
        continue;
      }

      const previous = queues.get(queueKey);

      const synchronize = async (): Promise<void> => {
        if (operations.get(key) !== operation) {
          return;
        }

        await workspaceMemberService.syncCurrentProfile(workspaceId);
      };

      const operation = previous
        ? previous.catch(() => undefined).then(synchronize)
        : workspaceMemberService.syncCurrentProfile(workspaceId);

      operations.set(key, operation);
      queues.set(queueKey, operation);

      void operation
        .catch((error: unknown) => {
          if (operations.get(key) === operation) {
            operations.delete(key);
          }

          console.warn("Unable to synchronize workspace profile:", workspaceId, error);
        })
        .finally(() => {
          if (queues.get(queueKey) === operation) {
            queues.delete(queueKey);
          }
        });
    }
  }, [canSync, uid, profileKey, workspaceKey]);
}
