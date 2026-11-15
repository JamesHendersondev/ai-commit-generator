import { z } from 'zod';

export const CommitOutputSchema = z.object({
  title: z.string().optional(),
  type: z
    .enum([
      'feat',
      'fix',
      'docs',
      'style',
      'refactor',
      'perf',
      'test',
      'build',
      'ci',
      'chore',
      'revert',
    ])
    .optional(),
  scope: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  subject: z.string().optional(),
  description: z.string().optional(),
  body: z.string().optional(),
  breaking: z.string().optional(),
});

export type CommitOutput = z.infer<typeof CommitOutputSchema>;

export const SummaryOutputSchema = z.object({
  title: z.string().max(80),
  overview: z.string(),
  keyChanges: z.array(z.string()).min(1).max(8),
  testing: z.string().optional(),
  reviewerNotes: z.string().optional(),
  type: z.enum([
    'feat',
    'fix',
    'docs',
    'style',
    'refactor',
    'perf',
    'test',
    'build',
    'ci',
    'chore',
    'revert',
  ]),
  breaking: z.boolean(),
  scopes: z.array(z.string()).max(5),
  ticketRefs: z.array(z.string()),
});

export type SummaryOutput = z.infer<typeof SummaryOutputSchema>;

export const ReleaseNotesOutputSchema = z.object({
  title: z.string(),
  executiveSummary: z.string(),
  features: z.array(z.string()).default([]),
  improvements: z.array(z.string()).default([]),
  fixes: z.array(z.string()).default([]),
  technicalUpdates: z.array(z.string()).default([]),
  upgradeInstructions: z.string().optional(),
});

export type ReleaseNotesOutput = z.infer<typeof ReleaseNotesOutputSchema>;
