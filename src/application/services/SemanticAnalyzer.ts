import { GitChangesContext, SemanticAnalysis } from '@/domain/types';
import { BreakingChangeDetector } from './BreakingChangeDetector';

export class SemanticAnalyzer {
  private breakingDetector = new BreakingChangeDetector();

  analyze(context: GitChangesContext): SemanticAnalysis {
    const breaking = this.breakingDetector.detect(context);
    const files = Object.keys(context.fileTree);

    return {
      detectedScopes: this.detectScopes(context),
      primaryType: this.detectPrimaryType(context),
      isBreaking: breaking.isBreaking,
      breakingReason: breaking.reason,
      confidence: 'high',
      changePattern:
        files.length > 3 ? 'Multiple file updates' : 'Focused modification',
      hasTests: files.some(
        f =>
          f.includes('.test.') || f.includes('.spec.') || f.startsWith('test/')
      ),
      hasDocs: files.some(f => f.endsWith('.md') || f.startsWith('docs/')),
      notes: `Analyzed ${files.length} files across ${context.workingBranch} branch.`,
    };
  }

  private detectScopes(context: GitChangesContext): string[] {
    const scopes = new Set<string>();
    const files = Object.keys(context.fileTree);

    for (const file of files) {
      const parts = file.split('/');

      if (parts.length > 1) {
        if (parts[0] === 'src') {
          if (parts.length > 2) {
            scopes.add(parts[1]);
          }
        } else if (parts[0] === 'packages') {
          if (parts.length > 2) {
            scopes.add(parts[1]);
          }
        } else {
          scopes.add(parts[0]);
        }
      }
    }

    return Array.from(scopes);
  }

  private detectPrimaryType(context: GitChangesContext): string {
    const files = Object.keys(context.fileTree);

    const hasTest = files.some(
      f => f.includes('.test.') || f.includes('.spec.') || f.startsWith('test/')
    );
    if (
      hasTest &&
      files.every(
        f =>
          f.includes('.test.') || f.includes('.spec.') || f.startsWith('test/')
      )
    ) {
      return 'test';
    }

    const hasDocs = files.some(f => f.endsWith('.md') || f.startsWith('docs/'));
    if (
      hasDocs &&
      files.every(f => f.endsWith('.md') || f.startsWith('docs/'))
    ) {
      return 'docs';
    }

    const hasConfig = files.some(
      f =>
        f.includes('config') ||
        f.startsWith('.') ||
        f.endsWith('.json') ||
        f.endsWith('.yaml')
    );
    if (
      hasConfig &&
      files.every(
        f =>
          f.includes('config') ||
          f.startsWith('.') ||
          f.endsWith('.json') ||
          f.endsWith('.yaml')
      )
    ) {
      return 'chore';
    }

    return 'feat';
  }
}

