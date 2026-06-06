import fs from 'fs';
import path from 'path';
import { ProjectOutline } from '@/domain/types';

export class ProjectContextManager {
  private static readonly FILENAME = 'projectOutlineGitCommit.md';
  private static readonly LOCAL_DIR = '.local';

  async loadProjectOutline(): Promise<ProjectOutline> {
    const localPath = path.join(
      process.cwd(),
      ProjectContextManager.LOCAL_DIR,
      ProjectContextManager.FILENAME
    );

    try {
      if (fs.existsSync(localPath)) {
        const content = await fs.promises.readFile(localPath, 'utf-8');
        return {
          content: content.trim(),
          exists: true,
        };
      }
    } catch (error) {
      // Ignore errors
    }

    return {
      content: '',
      exists: false,
    };
  }
}

