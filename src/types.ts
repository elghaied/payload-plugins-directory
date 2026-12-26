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
  /** When the package first appeared on npm (registry `time.created`), or null. */
  firstPublish: string | null;
  dependencyCount: number;
  /** `payload` range of a newer prerelease dist-tag (e.g. `next`), or null. */
  prereleasePayloadRange: string | null;
}


/** "recent" is the default. The Featured order is "popular" in the URL, because updateParams strips "featured". */
export type SortOption = "popular" | "stars" | "forks" | "recent" | "created" | "name" | "downloads" | "health";
export type VersionFilter = "all" | "unknown" | "1" | "2" | "3" | "4";
