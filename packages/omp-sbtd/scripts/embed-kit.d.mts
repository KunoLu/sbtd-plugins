interface EmbedKitPaths {
  source: string;
  destination: string;
  pluginLicense: string;
  pluginNotices: string;
}

export function reviewedOmpPayloadDigest(
  path: string,
  transformVersion?: string,
): string | undefined;

export function pluginNoticesFor(kitNotices: string): string;

export function validateEmbeddedKit(paths: EmbedKitPaths): Promise<void>;

export function embedKit(
  options: EmbedKitPaths & {
    renameOperation?: (from: string, to: string) => Promise<void>;
  },
): Promise<void>;
