export interface PackageJson {
  name?: string;
  version?: string;
  description?: string;
  keywords?: string[];
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  workspaces?: string[] | { packages: string[] };
  private?: boolean;
}

export interface NpmData {
  weeklyDownloads: number;
  monthlyDownloads: number;
  latestVersion: string;
  unpackedSize: number | null;
  lastPublish: string;
  dependencyCount: number;
  /** `payload` range of a newer prerelease dist-tag (e.g. `next`), or null. */
  prereleasePayloadRange: string | null;
}


export type SortOption = "featured" | "stars" | "forks" | "recent" | "created" | "name" | "downloads" | "health";
export type VersionFilter = "all" | "unknown" | "1" | "2" | "3" | "4";
