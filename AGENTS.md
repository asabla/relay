# Working on Relay

## Code readability

Follow [Code with intent](https://code-intent-evidence.emilsoderling.chatgpt.site/) when you change TypeScript or JavaScript.

- Group the statements for one operation or decision. Keep input checks and error handling with the operation. Use one blank line between groups.
- Use braces for control flow. Put each statement on its own line.
- Give each function one purpose. Extract a helper when its name explains a step, such as `validateSpans`. Keep the order of effects, asynchronous work and cleanup clear.
- Use names that describe the data or action. Explain a constraint in a comment when the code cannot show why it matters.
- When you refactor, preserve public types, error behavior, input checks, keyboard access and output. Test the behavior at the public interface.

Run `npm run check` before you open a pull request. CI runs the same command. Use `npm run lint -- --fix` for automatic lint fixes and `npm run format` for formatting. Review the diff after each command. Edit the source of generated files.

Prettier checks formatting. ESLint checks braces, statement spacing and function size. Relay sets a limit of 40 statements per function and a modified cyclomatic complexity of 15. A switch counts as one decision. Browser tests allow 60 statements so each user action can stay with its assertions. These limits are project choices. Review the names and boundaries of each operation even when the checks pass.

## Documentation and examples

Keep the first diagram in the README runnable from a clean checkout. Document each public command with a working example and command-specific help. When changing a workflow, update the corresponding guide and exercise the documented steps in a test. Keep planned features separate from available commands.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for every commit. Keep the subject short and readable in a terminal.

A body is optional. Use it to explain why the change was necessary. Omit section headings, file lists, validation results and summaries.

## Pull requests

Check previous pull requests in this repository. Follow their naming and structure when an established pattern exists. Otherwise, use a Conventional Commits title.

Explain why the change is needed in the description. Start with the reason directly. Omit headings, lists of changed files and validation details.

Always put supporting material in pull request comments. This includes screenshots, detailed explanations, research findings and other context beyond the reason for the change.

For every change that affects visual output, upload **Before** and **After** screenshots directly as GitHub attachments to a pull request comment. Capture the same view at the same size with the same input data on the base branch and the proposed branch. Label each screenshot so reviewers can compare the two states.

Never commit review screenshots or other review images to any branch. Never create a branch to store or host them. Do not substitute links to repository files or external image hosts for direct attachments.

If direct upload is unavailable, tell the user which attachments are missing and why. Leave the images out of Git and do not claim that the comparison was posted.
