export declare function requestedEnvironmentHostId(environment: unknown): string | null;
export declare function resolveExploratoryHost(args: {
  hosts: ReadonlyArray<{ id: string; name: string }>;
  requestedHostId: string | null;
  localHostId: string | null;
}): { id: string; name: string };
