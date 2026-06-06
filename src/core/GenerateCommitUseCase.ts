import { GitChangesContext, CommitMessageResponse, SemanticAnalysis, ProjectOutline } from '@/types';
import { GitService } from '@/services/git/GitService';
import { BaseAIService } from '@/services/ai/BaseAIService';
import { ConfigManager } from '@/services/config/ConfigManager';
import { GitDiffService } from '@/services/git/GitDiffService';
import { SemanticAnalyzer } from '@/services/analysis/SemanticAnalyzer';
import { PromptBuilderService } from '@/services/ai/PromptBuilderService';

export class GenerateCommitUseCase {
  private gitDiffService: GitDiffService;
  private semanticAnalyzer = new SemanticAnalyzer();
  private promptBuilder = new PromptBuilderService();

  constructor(
    private gitRepo: GitService,
    private llmProvider: BaseAIService,
    private configRepo: ConfigManager
  ) {
    this.gitDiffService = new GitDiffService(this.gitRepo);
  }

  async execute(options: { userMessage?: string | null; projectOutline: ProjectOutline; }): Promise<{ changesContext: GitChangesContext; analysis: SemanticAnalysis; response: CommitMessageResponse; }> {
    const changesContext = await this.gitDiffService.getChangesContext();
    const analysis = this.semanticAnalyzer.analyze(changesContext);

    let recentCommits = '';
    try { recentCommits = await this.gitRepo.executeCommand('git', ['log', '-n', '5', '--pretty=format:%h - %s']); } catch { }

    const promptContext = this.promptBuilder.buildPromptContext(changesContext, options.userMessage || null, options.projectOutline, analysis, recentCommits);
    const response = await this.llmProvider.generateCommitMessage({ systemPrompt: promptContext.system, userPrompt: promptContext.user });

    return { changesContext, analysis, response };
  }
}
