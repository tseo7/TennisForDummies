# GitHub: TennisForDummies

Repo: **[github.com/tseo7/TennisForDummies](https://github.com/tseo7/TennisForDummies)**

---

## For **tseo7** (repo owner) — push from your own machine

Only the **tseo7** GitHub account can push to `tseo7/TennisForDummies` (unless you add collaborators). Friends helping you must not rely on *their* GitHub login to push to your repo.

### Option A — Fresh clone (simplest)

1. Install [Git](https://git-scm.com/) (and optionally [GitHub CLI](https://cli.github.com/)).
2. Sign in to GitHub as **tseo7**:
   - **HTTPS:** use a [Personal Access Token](https://github.com/settings/tokens) (classic) with `repo` scope when Git asks for a password, or use **Git Credential Manager**.
   - **SSH (recommended):** [add an SSH key](https://docs.github.com/en/authentication/connecting-to-github-with-ssh) to the **tseo7** account, then use the SSH remote below.
3. Get the code from your friend (zip, AirDrop, shared folder), then:

```bash
git clone https://github.com/tseo7/TennisForDummies.git
cd TennisForDummies
# copy your friend's project files into this folder (replace contents)
git add -A
git status
git commit -m "Import Tennis For Dummies app"
git push -u origin main
```

**SSH remote (if you use keys):**

```bash
git remote set-url origin git@github.com:tseo7/TennisForDummies.git
git push -u origin main
```

### Option B — Friend already set up `git` + `origin` for you

If the project folder has a `.git` file pointing at a **bare** repo on disk (see below), **tseo7** should still run `git push` **from that folder** while logged in as **tseo7** (same HTTPS/SSH setup). If push says “permission denied”, Git is using someone else’s credentials — fix credential helper or switch to SSH with tseo7’s key.

---

## For the **helper** (you) — how to hand off cleanly

1. **Send the code** — zip `ai_tennis_coach` or use a shared drive; don’t rely on your GitHub identity to push to **their** repo.
2. **Optional: let you push too** — In GitHub: repo **Settings → Collaborators** → add your GitHub user with **Write** role. Then you can push with *your* account; **tseo7** can still push as owner.
3. **Avoid “wrong account” on one Mac** — If multiple GitHub accounts use the same computer, use **SSH** with different keys per account, or `gh auth switch` before pushing.

---

## Weird setup on disk (if you see this)

The project may use a **`.git` file** (one line: `gitdir: /path/to/TennisForDummies.git`) instead of a `.git` folder. That’s valid: the real objects live in the bare repo at that path. **tseo7** should keep that path on their machine if they copy the whole layout, **or** use **Option A** and ignore the bare repo.

---

## Repo name note

The GitHub repo is **`TennisForDummies`** (no spaces). The app display name can still be “Tennis For Dummies” in `app.json`.
