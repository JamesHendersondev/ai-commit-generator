import { GitChangesContext, CommitMessageResponse, SemanticAnalysis, ProjectOutline } from '@/domain/types';
import { GitRepositoryPort } from '@/ports/GitRepositoryPort';
import { LLMProviderPort } from '@/ports/LLMProviderPort';
import { ConfigRepositoryPort } from '@/ports/ConfigRepositoryPort';
import { GitDiffService } from '@/application/services/GitDiffService';
import { SemanticAnalyzer } from '@/application/services/SemanticAnalyzer';
import { PromptBuilderService } from '@/application/services/PromptBuilderService';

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

