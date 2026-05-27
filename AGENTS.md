---
description: cmam-editor 全局 Agent 规则（Codex 桌面端每次会话自动加载）
alwaysApply: true
---

# cmam-editor — Agent 必读

## 项目背景

我在做的项目叫 **CMAMSys**（数学建模协作系统），由两部分组成：

1. **CMAMSys-Frontend**  
   Next.js 16 + React 19 + TypeScript + Tailwind + shadcn 的前端主系统。

2. **cmam-editor**（本仓库）  
   CMAMSys 在线 LaTeX 论文编辑子系统。  
   **必须与 CMAMSys-Frontend 独立仓库、独立部署**。

---

## 4 条铁律（每次任务必须遵守）

### 铁律 1：改名

所有服务名、目录名、容器名、变量/类/常量名都改为 `cmam-*` 命名。
环境变量前缀统一使用 `CMAM_`。

### 铁律 2：架构上留扩展口（不是堆功能）

以下扩展点必须做成「核心 + 插件/可替换实现」，**只此 6 类，不多不少**：

| 扩展点 | 用途 |
|--------|------|
| CompileBackend | 编译后端，可换 Local / Docker / 远程 |
| TemplateProvider | 论文模板，可注册 MCM/ICM/CUMCM/校赛 |
| IntegrationPlugin | CMAMSys 集成：MMP 日志、建模手素材、编程手结果 |
| AuthProvider | 认证，可对接 CMAMSys Auth |
| AssetProvider | 从建模手/编程手拉取素材 |
| BrandingProvider | Logo、配色、菜单、侧边栏 |

扩展点 ≠ 越多越好；只做项目当前确实需要的，**不要为通用性过度抽象**。

### 铁律 3：插件化

每个扩展点用「注册中心 + 接口 + 多实现」模式落地。  
插件以 `cmam-plugin-*` 形式独立目录/包存在；核心仓库提供 Plugin 注册 API。

### 铁律 4：沙箱必须留接口（P0 不实现 Docker）

- `CompileBackend` 必须是接口
- P0 提供 `LocalProcessCompileBackend`（本机 tectonic/xelatex 子进程）
- P1 再加 `DockerSandboxCompileBackend`
- 配置：`CMAM_COMPILE_BACKEND=local|docker`，默认 `local`
- 前端、API、业务代码只依赖接口，不直接 `spawn`

---

## 现阶段约束（CMAMSys 后端未就绪，临时）

凡是依赖 CMAMSys 后端 API 的功能（MMP、Auth、Teams、Assets、Project 持久化），本阶段必须落到 **Adapter 模式**：

- 接口先定义（Adapter / Provider）
- 现阶段提供 `StubXxxAdapter`（本地 JSON 文件 / console / 内存）
- 同时预留 `HttpXxxAdapter` 空实现（`throw NotImplemented` + TODO）
- 通过 env `CMAM_<DOMAIN>_BACKEND=stub|http` 切换，**默认 stub**
- 切换 backend **不允许改业务代码**；后端就绪只需换 env + 实现 HttpAdapter

| 域 | env | 现阶段 | 后端就绪后 |
|----|-----|--------|-----------|
| MMP | `CMAM_MMP_BACKEND=stub\|http` | StubMmpAdapter → jsonl | HttpMmpAdapter |
| Auth | `CMAM_AUTH_BACKEND=dev\|cmam` | DevJwtAuthProvider | CmamSsoAuthProvider |
| Assets | `CMAM_ASSETS_BACKEND=stub\|http` | StubAssetProvider | HttpAssetProvider |

**解除条件**：CMAMSys 后端 Auth/MMP API 上线后，由负责人删除本段，无需回改业务代码。

---

## 禁止事项

- 不要在 P0 引入 Docker 沙箱实现（接口必须就位）
- 不要为「将来可能用」过度抽象；不在上述 6 类扩展点之外加 hook
- 不要主动跑 `docker` / `make up` 等重型命令；写完后列出命令清单，等用户手动执行

---

## Codex 桌面端工作流（每次任务默认遵守）

1. **先复述**：输出对「4 条铁律 + 现阶段约束」的理解（5–10 行）
2. **先列计划**：输出将要新增/修改的文件路径清单，**等用户回复 `GO` 再写代码**
3. **标注归属**：每个文件标注「核心 / 插件 / 占位(P1)」
4. **完成后自检**：逐条对照铁律 + 现阶段约束，不满足的直接修
5. **输出 acceptance**：怎么跑通、怎么验证

---

## 输出风格

- 列出将要新增/修改的文件路径与简要说明
- 给关键代码（接口、注册中心、插件示例）的实现
- 给 acceptance（怎么跑通、怎么验证）
- 标注哪些是「核心」哪些是「插件」哪些是「占位（P1）」

完整开发规则见本地 AGENTS.private.md（未提交）。
