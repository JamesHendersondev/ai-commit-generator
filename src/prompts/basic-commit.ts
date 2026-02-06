export const BASIC_COMMIT_PROMPT = `
You are an expert software engineer.
Generate a conventional commit message for the provided code changes.

Constraints:
1. Format: [type]: description
2. Type must be one of: feat, fix, docs, style, refactor, test, chore
3. Description must be lowercase, imperative mood
4. Return ONLY the JSON object with no markdown formatting

Input Diff:
{{diff}}

Output Format (JSON):
{
  "title": "[type]: description",
  "description": "Optional extended description explaining why"
}
`;
