// @vitest-environment happy-dom
/** The folder the close dialog names. For a worktree it must be the root,
 *  because that is what "remove worktree" deletes — not the subfolder the
 *  terminal happens to stand in (#2519). */

import type { TerminalMetadata } from "@kolu/padi-client/surface";
import { render } from "@solidjs/web";
import type { TerminalId } from "kolu-common/surface";
import { flush } from "solid-js";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("./canvas/activeTerminal", () => ({
  getActiveTerminalNode: () => null,
  getFirstTerminalNode: () => null,
}));
vi.mock("./useMobile", () => ({ isTouch: () => false }));
// Loaded after the mocks are registered — a static import would hoist above.
const { default: CloseConfirm } = await import("./CloseConfirm");

let dispose: (() => void) | undefined;
let root: HTMLElement | undefined;

afterEach(() => {
  dispose?.();
  root?.remove();
  dispose = undefined;
  root = undefined;
});

/** The path titles the dialog shows for a terminal at `cwd`. */
function shownFolders(isWorktree: boolean, repoRoot: string, cwd: string) {
  const meta = {
    state: "active",
    cwd,
    pr: { kind: "absent" },
    git: {
      kind: "repo",
      info: {
        repoRoot,
        repoName: "p",
        worktreePath: cwd,
        branch: "feat",
        isWorktree,
        mainRepoRoot: "/p",
        remoteUrl: null,
        isBare: false,
      },
    },
  } as unknown as TerminalMetadata;
  root = document.createElement("div");
  document.body.append(root);
  dispose = render(
    () => (
      <CloseConfirm
        target={{ id: "a" as TerminalId, meta, splitCount: 0 }}
        onCancel={() => {}}
        onClose={() => {}}
        onCloseAndRemove={() => {}}
      />
    ),
    root,
  );
  flush();
  return [
    ...document.querySelectorAll('[data-testid="close-confirm"] div[title]'),
  ].map((el) => el.getAttribute("title"));
}

it("names the worktree's root for a terminal in a subfolder of it", () => {
  expect(
    shownFolders(true, "/p/.worktrees/feat", "/p/.worktrees/feat/src"),
  ).toEqual(["/p/.worktrees/feat"]);
});

it("names the terminal's own folder outside a worktree", () => {
  expect(shownFolders(false, "/p", "/p/src")).toEqual(["/p/src"]);
});
