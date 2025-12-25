# GitHub 用户切换指南

## 问题说明
当需要在微信开发者工具中切换 GitHub 用户时，可能会遇到无法 push 代码的问题。这是因为 Git 配置和凭证管理器中保存的是旧用户的身份信息。

## 解决方案

### 方法一：通过命令行切换（推荐）

#### 1. 切换 Git 用户配置

**全局切换（所有项目）：**
```bash
git config --global user.name "你的新GitHub用户名"
git config --global user.email "你的新GitHub邮箱"
```

**仅当前项目切换：**
```bash
git config user.name "你的新GitHub用户名"
git config user.email "你的新GitHub邮箱"
```

#### 2. 清除已保存的凭证

**Windows 系统：**
```bash
# 查看保存的 GitHub 凭证
cmdkey /list | findstr github

# 删除 GitHub 凭证（如果存在）
cmdkey /delete:LegacyGeneric:target=git:https://github.com

# 或者删除 Windows 凭据管理器中的 GitHub 凭证
# 打开：控制面板 > 凭据管理器 > Windows 凭据
# 找到 git:https://github.com 并删除
```

#### 3. 验证配置

```bash
# 查看当前 Git 配置
git config --list | findstr user

# 查看当前用户信息
git config user.name
git config user.email
```

### 方法二：在微信开发者工具中切换

1. **打开微信开发者工具**
   - 菜单栏：`设置` > `通用设置` > `代码管理`

2. **配置 Git 用户信息**
   - 在代码管理设置中，输入新的用户名和邮箱

3. **重新认证 GitHub**
   - 如果使用 HTTPS 方式，下次 push 时会提示输入新的用户名和密码/Token
   - 如果使用 SSH 方式，需要配置新的 SSH 密钥

### 方法三：使用 GitHub Personal Access Token

如果使用 HTTPS 方式，建议使用 Personal Access Token 而不是密码：

1. **生成 Token**
   - 访问：https://github.com/settings/tokens
   - 点击 "Generate new token (classic)"
   - 选择权限：至少勾选 `repo` 权限
   - 生成并复制 Token

2. **使用 Token**
   - 用户名：你的 GitHub 用户名
   - 密码：粘贴刚才生成的 Token

### 方法四：使用 SSH 密钥（推荐用于多账户）

1. **生成新的 SSH 密钥**
```bash
ssh-keygen -t ed25519 -C "你的新邮箱" -f ~/.ssh/id_ed25519_新账户名
```

2. **添加到 SSH agent**
```bash
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519_新账户名
```

3. **配置 SSH config**
编辑 `~/.ssh/config` 文件：
```
Host github.com-新账户名
    HostName github.com
    User git
    IdentityFile ~/.ssh/id_ed25519_新账户名
```

4. **修改远程仓库地址**
```bash
git remote set-url origin git@github.com-新账户名:用户名/仓库名.git
```

## 验证切换是否成功

```bash
# 测试 GitHub 连接
ssh -T git@github.com

# 或者测试 HTTPS
git ls-remote https://github.com/用户名/仓库名.git
```

## 常见问题

### Q: 切换后仍然无法 push？
A: 
1. 确认已清除所有旧凭证
2. 检查远程仓库地址是否正确
3. 确认新账户有该仓库的 push 权限

### Q: 微信开发者工具中找不到 push 按钮？
A:
1. 确保项目已初始化 Git 仓库（`git init`）
2. 确保已配置远程仓库（`git remote add origin ...`）
3. 确保有未提交的更改或已提交的更改需要推送
4. 检查工具版本，确保支持 Git 功能

### Q: 如何查看当前使用的是哪个 GitHub 账户？
A:
```bash
# 查看 Git 配置
git config user.name
git config user.email

# 查看远程仓库配置
git remote -v
```

## 注意事项

1. **凭证安全**：不要将 Personal Access Token 提交到代码仓库
2. **多账户管理**：如果经常切换账户，建议使用 SSH 方式并配置多个密钥
3. **权限检查**：确保新账户对目标仓库有 push 权限

## 当前项目配置

如果需要为当前项目单独配置用户信息（不影响全局配置）：

```bash
cd D:\WeChatDev\EcoTemp
git config user.name "项目专用用户名"
git config user.email "项目专用邮箱"
```

这样配置后，只有当前项目使用这个用户信息，其他项目仍使用全局配置。

