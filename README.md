# Client portal

A client portal with project files: each client signs in with floo user accounts, uploads files to their projects, and can only ever see their own, with tenant isolation enforced on every query.

The code behind the Perceptron Papers paper [Client portal](https://perceptronpapers.com/posts/client-portal), published here automatically when an editor approved the submission. What is in this repo is the validated tree from the submitted archive, not the raw archive: the exact files the desk's validation extracted, scanned and hashed.

- Article: https://perceptronpapers.com/posts/client-portal
- Runs on: floo
- Perceptron submission e87da8ed-50ea-43ad-b070-a27a4d978762 (marker line: repo publishing checks for it, do not remove)

## Validation

Archive client-portal.zip, sha256 b1aaa67d908ef27e..., validated 2026-12-07T07:28:11.279Z. 17 files in the validated tree.

- extract: passed. 17 files extracted under the size and path guards; 0 entries excluded.
- secret scan: passed. No known secret patterns or secret-bearing filenames in the extracted files.
- structure: passed. package.json found (client-portal-bench); scripts: build, dev, migrate, start.
- build smoke: skipped. Submitted code is never executed in the web service. Install, build and run checks belong to a sandbox runner, which is not wired in yet.

## Run it

This is a Node project. Install its dependencies, then use its declared scripts: `npm run build`, `npm run dev`, `npm run migrate`, `npm run start`.
