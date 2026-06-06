import type { BaseAIService } from '@/ai';
import type { GitService } from '@/git';
import { GenerateCommitUseCase } from './GenerateCommitUseCase';

describe('GenerateCommitUseCase', () => {
  it('should stage changes, analyze files, and generate a commit message', async () => {
    const mockGit = {
      executeCommand: jest
        .fn()
        .mockResolvedValue('f3a2c1d - update configurations'),
      isRepo: jest.fn().mockResolvedValue(true),
      stageAllChanges: jest.fn().mockResolvedValue(undefined),
      getStatus: jest.fn().mockResolvedValue('modified:   src/auth/login.ts'),
      getCurrentBranch: jest.fn().mockResolvedValue('feat/auth-login'),
      getDiff: jest
        .fn()
        .mockResolvedValue(
          'diff --git a/src/auth/login.ts b/src/auth/login.ts\n--- a/src/auth/login.ts\n+++ b/src/auth/login.ts'
        ),
      commit: jest.fn().mockResolvedValue(undefined),
      getParsedStatus: jest
        .fn()
        .mockResolvedValue({ staged: [], unstaged: [], untracked: [] }),
      getProjectContext: jest.fn().mockResolvedValue(null),
    };

    const mockLLM = {
      generateCommitMessage: jest.fn().mockResolvedValue({
        title: 'feat(auth): add passwordless login',
        description:
          'Implement magic link email dispatching via standard SMTP helper.',
      }),
    };

    const _mockConfig = {
      getConfig: jest.fn().mockReturnValue({
        llm: {
          provider: 'ollama',
          ollama: { model: 'llama3', baseUrl: '', temperature: 0.3 },
        },
        commit: { convention: 'conventional' },
      }),
    };

    const useCase = new GenerateCommitUseCase(
      mockGit as unknown as GitService,
      mockLLM as unknown as BaseAIService
    );
    const result = await useCase.execute({
      userMessage: null,
      projectOutline: { content: '', exists: false },
    });

    expect(mockGit.stageAllChanges).toHaveBeenCalled();
    expect(mockGit.getDiff).toHaveBeenCalledWith([
      '--cached',
      '--unified=0',
      'src/auth/login.ts',
    ]);
    expect(mockLLM.generateCommitMessage).toHaveBeenCalled();
    expect(result.changesContext.workingBranch).toBe('feat/auth-login');
  });
});
