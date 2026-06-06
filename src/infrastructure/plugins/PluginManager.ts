import { Plugin, GitChangesContext, CommitResult } from '@/domain/types';

export class PluginManager {
  private plugins: Plugin[] = [];

  register(plugin: Plugin) {
    this.plugins.push(plugin);
  }

  async runPreAnalyze(context: GitChangesContext): Promise<void> {
    for (const plugin of this.plugins) {
      if (plugin.onPreAnalyze) {
        await plugin.onPreAnalyze(context);
      }
    }
  }

  async runPostGenerate(result: CommitResult): Promise<CommitResult> {
    let currentResult = result;
    for (const plugin of this.plugins) {
      if (plugin.onPostGenerate) {
        currentResult = await plugin.onPostGenerate(currentResult);
      }
    }
    return currentResult;
  }
}

