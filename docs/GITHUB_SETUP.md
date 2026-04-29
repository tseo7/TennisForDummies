# Push “Tennis For Dummies” to GitHub

GitHub **repository names cannot contain spaces**. Use this slug:

**`tennis-for-dummies`**

You can set the repo **Description** on GitHub to: `Tennis For Dummies`.

## 1. Fix GitHub CLI login (token was invalid)

```bash
gh auth login -h github.com
```

## 2. From the project folder

```bash
cd ~/Documents/ai_tennis_coach
git init
git add -A
git commit -m "Initial commit: Tennis For Dummies (Expo on-device swing analysis)"
```

## 3. Create the repo and push (one command)

```bash
gh repo create tennis-for-dummies \
  --description "Tennis For Dummies" \
  --public \
  --source=. \
  --remote=origin \
  --push
```

Use `--private` instead of `--public` if you want a private repo.

## Without `gh` (web UI)

1. On GitHub: **New repository** → name **`tennis-for-dummies`** → create (no README).
2. Then:

```bash
cd ~/Documents/ai_tennis_coach
git init
git add -A
git commit -m "Initial commit: Tennis For Dummies (Expo on-device swing analysis)"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/tennis-for-dummies.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username or org.
