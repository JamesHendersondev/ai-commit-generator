import fs from 'fs';
import path from 'path';
import { ProjectOutline } from '@/types';

export class ProjectContextManager {
  async loadProjectOutline(): Promise<ProjectOutline> {
    const localPath = path.join(process.cwd(), '.local', 'projectOutlineGitCommit.md');
    try {
      if (fs.existsSync(localPath)) {
        const content = await fs.promises.readFile(localPath, 'utf-8');
        return { content: content.trim(), exists: true };
      }
    } catch (error) { }
    return { content: '', exists: false };
  }
}
