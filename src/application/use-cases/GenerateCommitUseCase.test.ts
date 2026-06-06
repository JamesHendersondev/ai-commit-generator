import { GenerateCommitUseCase } from './GenerateCommitUseCase';
import { GitRepositoryPort } from '@/ports/outbound/GitRepositoryPort';
import { LLMProviderPort } from '@/ports/outbound/LLMProviderPort';
import { ConfigRepositoryPort } from '@/ports/outbound/ConfigRepositoryPort';
import { AppConfig, CommitMessageResponse } from '@/types';

describe('GenerateCommitUseCase', () => {
  let mockGitRepo: jest.Mocked<GitRepositoryPort>;
  let mockLLMProvider: jest.Mocked<LLMProviderPort>;
  let mockConfigRepo: jest.Mocked<ConfigRepositoryPort>;
  let useCase: GenerateCommitUseCase;

  const mockConfig: AppConfig = {
    llm: {
      provider: 'ollama',
      ollama: {
        model: 'llama3',
        baseUrl: 'http://localhost:11434',
        temperature: 0.3,
      },
    },
    commit: {
      convention: 'conventional',
    },
  };

  const mockLLMResponse: CommitMessageResponse = {
    title: 'feat(auth): add passwordless login',
    description:
      'Implement magic link email dispatching via standard SMTP helper.',
  };

  beforeEach(() => {
    mockGitRepo = {
      executeCommand: jest
        .fn()
        .mockResolvedValue('f3a2c1d - update configurations'),
      stageAllChanges: jest.fn().mockResolvedValue(undefined),
      getStatus: jest.fn().mockResolvedValue('modified:   src/auth/login.ts'), // Corrected to detailed status string
      getCurrentBranch: jest.fn().mockResolvedValue('feat/auth-login'),
      getDiff: jest
        .fn()
        .mockResolvedValue(
          'diff --git a/src/auth/login.ts b/src/auth/login.ts\n--- a/src/auth/login.ts\n+++ b/src/auth/login.ts'
        ),
      commit: jest.fn().mockResolvedValue(undefined),
      getProjectContext: jest.fn().mockResolvedValue(null),
    } as any;

    mockLLMProvider = {
      generateCommitMessage: jest.fn().mockResolvedValue(mockLLMResponse),
    };

    mockConfigRepo = {
      getConfig: jest.fn().mockReturnValue(mockConfig),
    };

    useCase = new GenerateCommitUseCase(
      mockGitRepo,
      mockLLMProvider,
      mockConfigRepo
    );
  });

  it('should stage changes, analyze files, and generate a commit message', async () => {
    const result = await useCase.execute({
      userMessage: null,
      projectOutline: { content: '', exists: false },
    });

    expect(mockGitRepo.stageAllChanges).toHaveBeenCalled();
    expect(mockGitRepo.getCurrentBranch).toHaveBeenCalled();
    expect(mockGitRepo.getStatus).toHaveBeenCalled();
    expect(mockGitRepo.getDiff).toHaveBeenCalledWith([
      '--cached',
      '--unified=0',
      'src/auth/login.ts',
    ]);

    expect(mockLLMProvider.generateCommitMessage).toHaveBeenCalled();

    expect(result.response).toEqual(mockLLMResponse);
    expect(result.changesContext.workingBranch).toBe('feat/auth-login');
  });
});
