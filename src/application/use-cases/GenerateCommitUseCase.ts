import { GitChangesContext, CommitMessageResponse, SemanticAnalysis, ProjectOutline } from '@/types';
import { GitRepositoryPort } from '@/ports/outbound/GitRepositoryPort';
import { LLMProviderPort } from '@/ports/outbound/LLMProviderPort';
import { ConfigRepositoryPort } from '@/ports/outbound/ConfigRepositoryPort';
import { GitDiffService } from '@/services/git/git-diff.service';
import { SemanticAnalyzer } from '@/analysis/analyzer';
import { PromptBuilderService } from '@/services/prompt/prompt-builder.service';

export class GenerateCommitUseCase {
  private gitDiffService: GitDiffService;
  private semanticAnalyzer = new SemanticAnalyzer();
  private promptBuilder = new PromptBuilderService();

  constructor(
    private gitRepo: GitRepositoryPort,
    private llmProvider: LLMProviderPort,
    private configRepo: ConfigRepositoryPort
  ) {
    this.gitDiffService = new GitDiffService(this.gitRepo);
  }

  async execute(options: {
    userMessage?: string | null;
    projectOutline: ProjectOutline;
  }): Promise<{
    changesContext: GitChangesContext;
    analysis: SemanticAnalysis;
    response: CommitMessageResponse;
  }> {
    const changesContext = await this.gitDiffService.getChangesContext();
    const analysis = this.semanticAnalyzer.analyze(changesContext);

    let recentCommits = '';
    try {
      recentCommits = await this.gitRepo.executeCommand('git', [
        'log',
        '-n',
        '5',
        '--pretty=format:%h - %s',
      ]);
    } catch {
      recentCommits = '';
    }

    const promptContext = this.promptBuilder.buildPromptContext(
      changesContext,
      options.userMessage || null,
      options.projectOutline,
      analysis,
      recentCommits
    );

    const response = await this.llmProvider.generateCommitMessage({
      systemPrompt: promptContext.system,
      userPrompt: promptContext.user,
    });

    return {
      changesContext,
      analysis,
      response,
    };
  }
}
