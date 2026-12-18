export declare type PlaybookEntry = { label: string; path: string; missing: boolean };

export declare function playbookEntries(
  input: {
    kind: string;
    stateDir: string | null;
    statePath: string;
    workspaceRoot: string;
    skillsDir: string;
    strategySkill: string | null;
    exploreSkill: string | null;
    researchIndexPath: string | null;
    exploreArtifactPath: string | null;
  },
  exists: (path: string) => boolean,
): PlaybookEntry[];

export declare function renderPlaybook(entries: PlaybookEntry[]): string;
