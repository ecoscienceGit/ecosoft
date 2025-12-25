# 快速切换 GitHub 用户

## 当前状态
- ✅ 已清除旧的 GitHub 凭证
- ⚠️ 项目尚未初始化 Git 仓库

## 快速操作步骤

### 第一步：切换 Git 用户配置

请将下面的命令中的信息替换为你的新 GitHub 账户信息：

```bash
# 全局切换（推荐，适用于所有项目）
git config --global user.name "你的新GitHub用户名"
git config --global user.email "你的新GitHub邮箱"

# 或者仅当前项目切换
cd D:\WeChatDev\EcoTemp
git config user.name "你的新GitHub用户名"
git config user.email "你的新GitHub邮箱"
```

### 第二步：初始化 Git 仓库（如果尚未初始化）

```bash
cd D:\WeChatDev\EcoTemp
git init
```

### 第三步：添加远程仓库

```bash
# 替换为你的 GitHub 仓库地址
git remote add origin https://github.com/你的用户名/你的仓库名.git

# 或者如果已经存在，更新地址
git remote set-url origin https://github.com/你的用户名/你的仓库名.git
```

### 第四步：在微信开发者工具中使用

1. **重新打开微信开发者工具**
2. **在代码管理面板中**：
   - 如果看到 Git 相关选项，确认用户信息已更新
   - 进行第一次 commit 和 push 时，会提示输入 GitHub 用户名和密码/Token

### 第五步：使用 Personal Access Token（推荐）

GitHub 已不再支持密码认证，需要使用 Token：

1. 访问：https://github.com/settings/tokens
2. 点击 "Generate new token (classic)"
3. 勾选 `repo` 权限
4. 生成并复制 Token
5. 在 push 时：
   - 用户名：你的 GitHub 用户名
   - 密码：粘贴 Token（不是你的 GitHub 密码）

## 验证配置

```bash
# 查看当前用户配置
git config user.name
git config user.email

# 查看远程仓库
git remote -v
```

## 如果仍然无法 push

1. **检查微信开发者工具版本**：确保是最新版本，支持 Git 功能
2. **手动在命令行测试**：
   ```bash
   cd D:\WeChatDev\EcoTemp
   git add .
   git commit -m "测试提交"
   git push origin main
   ```
3. **检查仓库权限**：确保新账户对仓库有 push 权限

