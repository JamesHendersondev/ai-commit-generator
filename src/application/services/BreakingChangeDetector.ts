import { GitChangesContext } from '@/domain/types';

export class BreakingChangeDetector {
  detect(context: GitChangesContext): { isBreaking: boolean; reason?: string } {
    const entries = Object.entries(context.changesContent);

    for (const [fileName, change] of entries) {
      if (fileName.includes('package.json')) {
        if (
          change.diff.includes('"version":') ||
          change.diff.includes('dependencies')
        ) {
          // Trigger points monitored here for metadata
        }
      }

      if (fileName.match(/\.(ts|js|tsx|jsx)$/)) {
        const removedExports = change.diff.match(/^-.*export /gm);
        if (removedExports && removedExports.length > 0) {
          return {
            isBreaking: true,
            reason: `Removed exports in ${fileName}`,
          };
        }
      }

      if (fileName.includes('api/') || fileName.includes('controllers/')) {
        if (change.type === 'deleted') {
          return {
            isBreaking: true,
            reason: `Deleted API endpoint file: ${fileName}`,
          };
        }
      }
    }

    return { isBreaking: false };
  }
}

