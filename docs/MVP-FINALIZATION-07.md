# MVP-FINALIZATION-07 · ztrust 主线交付与受管代理

2026-12-28 · 审查准备，未合并或部署。依据谭侧 review 6526771306 和共享合同 MVP-FINALIZATION-06-IG04-20261228.md（Policy #19 ab4d8272、#20 33fdb315）。合同是候选约定，尚无正式升级回执。

## 基线和范围

| 对比（本说明提交前） | 领先提交 | 净变化文件 | 交付含义 |
|---|---:|---:|---|
| main 4e7157444d91e145921ebf240f481cfdff301d91 → hz1-front b975a236b67cd6d23e63c2e872e42566de77c2c3 | 57 | 247 | 前置功能，须单独审查 |
| hz1-front → feat/user-terminal-01 4b5801c8b80d72d1a5076ebc6ad60a5cbcdfc389 | 10 | 34 | #2 的业务代码范围，管理端 16、Tauri 18 |
| main → 4b5801c | 67 | 263 | 包含前置功能，不能用 #2 审查覆盖 |

数量按 git rev-list --left-right --count 和 git diff --name-only 两端快照统计。三组反向提交均为 0。重叠路径按净差异计。本说明另增一份文档，不改变业务代码范围。

- main 是默认集成基线，尚未确定正式发布 SHA。实际前端研发基线是 hz1-front。#2 保留当前目标，直接改投 main 会把前置历史带入审查。
- 历史 247 文件包括 controller/client 34（管理登录、人员、角色、资源、策略图）、gateway/client 17、userAgent/client 82（旧客户端及 Electron）、userAgent/test 108（Tauri、设备、SPA、上下文与行为采集），根目录 4、旧 monitor 和 proxy 各 1。
- main 缺少现用管理端与 Tauri 工程。管理端 src/controller/client/package.json 追溯至 1bf111c，Tauri src/userAgent/test/src-tauri/tauri.conf.json 追溯至 cb53ff8，原标识 com.ztrust.client。易混淆的 src/userAgent/client 是另一套客户端。源码来源不能证明线上安装版本。80 默认站点和 9000 反代均不能证明正式 Vue 制品来源，39674 只用于隔离。正式静态站点、安装包、签名及构建 SHA 需发布负责人提供。
- 历史 client 与 test 目录各跟踪一个 localhost+2-key.pem，应按已暴露的开发材料处理。禁止带入正式交付、打包或复用。维护者核实使用范围，必要时轮换并移除信任。不要重写历史。

## 建议的交付步骤

1. #2 仅对 hz1-front 复审，明确记录批准版本。本轮不合并。
2. 从确认的 main 基线开独立集成分支，先按管理端、桌面端分别列出必需的前置文件、依赖锁及构建配置，用白名单移植并单独评审。排除旧 Electron、无关网关、历史开发证书、生成文件和隔离配置。禁止整枝合入或直接把增量套在缺少工程的 main 上。
3. 在前置工程通过构建后，按模块移入 #2 已审查的有效变更。按源提交和路径记录映射，复核与批准快照的差异。拆分混合提交，独立审核正式入口、证书和原生权限。由维护者通过集成 PR 确认最终 SHA、构建摘要和回退版本。
4. 正式切换需单独批准。异常时停止放量，恢复成套静态资源、桌面制品、代理与接入服务配置，保留审计和已撤销状态。

## 代理映射与字段复核

正式受管代理在同源请求路径以 /api/policy/ 开头时仅前置一次 /policy，保留原路径、查询串和方法。9000 TLS 原样交给 Gateway 8002，Gateway 去掉第一段后经 HTTPS 到 9013。Identity 路径到 9011 不改写。不要改 Vite 开发代理或为隔离 39602 添加前缀。

| 客户端路径 | 正式 Gateway 入站 | 核验点 |
|---|---|---|
| /api/policy/auth/login、check、logout | /policy/api/policy/auth/... | 保留 Cookie、Set-Cookie 和请求编号，切换前核验 Path、Secure、SameSite、HttpOnly 和 401 处理 |
| /api/policy/admin/users/list | /policy/api/policy/admin/users/list | 权威人员 id，校验业务码 |
| /identity/admin/spa/users/{id}/status | 原样 | 仅 -1 未发放、0 禁用、1 已启用；未知或失败禁止管理 |
| /api/policy/admin/role-group/business-identities | /policy/api/policy/admin/role-group/business-identities | 名称至多 64、标识 [A-Z][A-Z0-9_]{0,31}、初始分为 0 至 100 数值且至多两位小数；返回 roleGroupId、permissions |
| /api/policy/admin/api-clients/save、software-tools/save、users/{id}/business-identity | /policy/api/policy/admin/... | 三类主体只选择后端身份。机器仅附加普通角色，人员分配仅传 businessIdentity。不得推断租户或把动态分当初始分 |
| /api/policy/admin/resource/user/{userId}/accessible | /policy/api/policy/admin/resource/user/{userId}/accessible | 终端本人查询 |
| /api/policy/access/grant、revalidate | /policy/api/policy/access/... | 保留人员 Authorization、请求编号。Grant 传 resourceId、action，复验无请求体，保留 X-Grant-Id。204 不续期 |

Identity 的 /identity/internal/device/session-bind 和 session-revoke 仅供服务间 mTLS 使用，不向浏览器开放。RGW 按专用证书和资源票据访问，禁止跨服务转发资源 Cookie。

## 制品隔离门槛

现有 Tauri 标识 com.ztrust.client.campus39611、capabilities/campus.json、回环 18903 和 RES_018 仅供隔离。当前渲染层只接受已批准的回环清单。正式须核实受管入口、独立包标识、精确原生能力清单、应用数据与凭据域、CA、Identity/RGW 各自证书和上游指纹来源。未核准前不改为任意地址，不使用隔离制品替代正式安装包。zTest 默认入口恢复原业务，不因此具备正式持续认证链路。正式适配须在受管入口和身份映射确定后单独验收。
