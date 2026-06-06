export interface GitRepositoryPort {
  executeCommand(command: string, args: string[]): Promise<string>;
  stageAllChanges(): Promise<void>;
  getStatus(): Promise<string>;
  getCurrentBranch(): Promise<string>;
  getDiff(args: string[]): Promise<string>;
  commit(message: string): Promise<void>;
  getProjectContext(): Promise<string | null>;
}

