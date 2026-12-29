import type { TerminalMetadata } from "@kolu/padi-client/surface";
import { Effect } from "effect";
import type { TerminalId } from "kolu-common/surface";
import { beforeEach, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => [] as string[]);

vi.mock("../wire", () => ({
  activePadiRpc: {
    git: {
      worktreeRemove: (input: { worktreePath: string }) =>
        Effect.sync(() => {
          calls.push(`remove ${input.worktreePath}`);
        }),
    },
  },
}));
vi.mock("solid-sonner", () => ({
  toast: { loading: () => 0, success: () => {}, error: () => {} },
}));

import type { TerminalStore } from "./useTerminalStore";
import { useWorktreeOps } from "./useWorktreeOps";

const ID = "a" as TerminalId;

function killWorktree(isWorktree: boolean, repoRoot: string, cwd: string) {
  const meta = {
    state: "active",
    cwd,
    git: {
      kind: "repo",
      info: { repoRoot, worktreePath: cwd, isWorktree },
    },
  } as unknown as TerminalMetadata;
  const { handleKillWorktree } = useWorktreeOps({
    store: { getMetadata: () => meta } as unknown as TerminalStore,
    handleCreate: () => Effect.die("not under test"),
    handleKillWithSubs: () =>
      Effect.sync(() => {
        calls.push("kill");
      }),
    handleDiscard: () => Effect.die("not under test"),
  });
  return Effect.runPromise(handleKillWorktree(ID));
}

beforeEach(() => {
  calls.length = 0;
});

it("removes the worktree by its root for a terminal in a subfolder (#2519)", async () => {
  await killWorktree(true, "/p/.worktrees/feat", "/p/.worktrees/feat/src");
  expect(calls).toEqual(["kill", "remove /p/.worktrees/feat"]);
});

it("removes nothing for a terminal in the main checkout", async () => {
  await killWorktree(false, "/p", "/p/src");
  expect(calls).toEqual(["kill"]);
});
