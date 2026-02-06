import { GitChangesContext } from '@/types';

export class BreakingChangeDetector {
  detect(context: GitChangesContext): { isBreaking: boolean; reason?: string } {
    const changes = Object.values(context.changesContent);

    for (const change of changes) {
      if (change.fileName.includes('package.json')) {
        if (
          change.diff.includes('"version":') ||
          change.diff.includes('dependencies')
        ) {
        }
      }

      if (change.fileName.match(/\.(ts|js|tsx|jsx)$/)) {
        const removedExports = change.diff.match(/^-.*export /gm);
        if (removedExports && removedExports.length > 0) {
          return {
            isBreaking: true,
            reason: `Removed exports in ${change.fileName}`,
          };
        }
      }

      if (
        change.fileName.includes('api/') ||
        change.fileName.includes('controllers/')
      ) {
        if (change.type === 'deleted') {
          return {
            isBreaking: true,
            reason: `Deleted API endpoint file: ${change.fileName}`,
          };
        }
      }
    }

    return { isBreaking: false };
  }
}
