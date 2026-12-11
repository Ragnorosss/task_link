import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { WorkspacesProvider, useWorkspacesContext } from "./workspaces.provider";

const { useWorkspacesMock } = vi.hoisted(() => ({
  useWorkspacesMock: vi.fn(),
}));

vi.mock("@/hooks/workspaces/use-workspaces", () => ({
  useWorkspaces: useWorkspacesMock,
}));

vi.mock("@/hooks/workspaces/use-workspace-profile-sync", () => ({
  useWorkspaceProfileSync: vi.fn(),
}));
function TestConsumer() {
  const { workspaces, isLoading, error } = useWorkspacesContext();

  if (isLoading) {
    return <p>Loading workspaces</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  return <p>Workspaces: {workspaces.length}</p>;
}

describe("WorkspacesProvider", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    useWorkspacesMock.mockReturnValue({
      workspaces: [],
      isLoading: false,
      error: null,
    });
  });

  it("provides workspace data to consumers", () => {
    useWorkspacesMock.mockReturnValue({
      workspaces: [{ id: "workspace-1" }],
      isLoading: false,
      error: null,
    });

    render(
      <WorkspacesProvider>
        <TestConsumer />
      </WorkspacesProvider>,
    );

    expect(screen.getByText("Workspaces: 1")).toBeInTheDocument();
  });

  it("provides a shared hook result to multiple consumers", () => {
    render(
      <WorkspacesProvider>
        <TestConsumer />
        <TestConsumer />
      </WorkspacesProvider>,
      { reactStrictMode: false },
    );

    expect(screen.getAllByText("Workspaces: 0")).toHaveLength(2);

    expect(useWorkspacesMock).toHaveBeenCalledOnce();
  });

  it("provides the loading state", () => {
    useWorkspacesMock.mockReturnValue({
      workspaces: [],
      isLoading: true,
      error: null,
    });

    render(
      <WorkspacesProvider>
        <TestConsumer />
      </WorkspacesProvider>,
    );

    expect(screen.getByText("Loading workspaces")).toBeInTheDocument();
  });

  it("provides the error state", () => {
    useWorkspacesMock.mockReturnValue({
      workspaces: [],
      isLoading: false,
      error: "Permission denied",
    });

    render(
      <WorkspacesProvider>
        <TestConsumer />
      </WorkspacesProvider>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Permission denied");
  });
});
