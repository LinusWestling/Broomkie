# Working on Broomkie

- Never edit code, commit, or push directly on `main`. Check the current branch before editing.
- Start each batch on a new, descriptively named branch from the latest `origin/main`. Fetch first and preserve any unrelated local work.
- Keep each batch small and focused. Review the diff, run relevant checks, and stage only the intended files.
- Write commit messages that describe what changed. Split unrelated changes into separate commits.
- When the batch is ready, push the branch and open a pull request targeting `main`. Summarize the changes and verification. Leave merging to the reviewer unless explicitly asked to merge.
- After merge, fetch the updated `origin/main` and start the next batch on a fresh branch.
