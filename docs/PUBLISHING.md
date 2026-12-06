# Publishing PanEuropa Youth Diplomatic AI (PEYDAI)

The repository already has a project overview and an MIT license. Work on a branch so the existing default branch, Git history, settings and topics are retained.

1. Extract `PEYDAI-OpenSource.zip` to a new folder. In the example below, set `release_dir` to the extracted folder containing `package.json`.
2. Clone the existing repository. If you already have a clone, bring your local `main` up to date and create the branch from it.
3. Copy the release files, keeping the existing README and license until you compare them.

```sh
release_dir="/absolute/path/to/extracted/PEYDAI-OpenSource"
git clone https://github.com/lucanovchristian-droid/peydai.git
cd peydai
git switch -c open-source/initial-interface
diff -u README.md "$release_dir/README.md"
cmp LICENSE "$release_dir/LICENSE"
rsync -av --dry-run --exclude='/README.md' --exclude='/LICENSE' "$release_dir/" ./
rsync -av --exclude='/README.md' --exclude='/LICENSE' "$release_dir/" ./
```

The packaged README carries forward the existing mission and early-stage context. Merge it with any edits made since the ZIP was prepared. If `cmp` shows a license difference, keep the current repository copy and review the copyright line before any change.

4. Verify the resulting branch on a clean checkout. Use `npm start` to open the preview.

```sh
npm run check
git status --short
git diff
git add -A
git diff --cached --stat
git diff --cached --check
git commit -m "Add the standalone open-source PEYDAI interface"
git push -u origin open-source/initial-interface
```

5. Open a pull request into `main`. Review the diff and GitHub Actions results before merging. You can then create a release for the version you actually publish. Enable private vulnerability reporting in the repository settings if you want to use that channel.
6. If publishing a web demo, deploy only `public/` to a static host. Use the local preview by default or configure a provider deliberately. Verify the deployment URL, language selector and launcher from a fresh browser session.

The website on peydn.org is deployed separately. Publishing the repository or a demo does not update that site.
