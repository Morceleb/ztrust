# MVP-FINALIZATION-11 · 管理端与受管桌面端集成记录

本分支基于 main 4e7157444d91e145921ebf240f481cfdff301d91。仅导入下列路径，未合并前端研发分支历史。需独立审批，禁止直接部署。

## 来源

- 前置工程取自 hz1-front b975a236b67cd6d23e63c2e872e42566de77c2c3。管理端工程最初来自 1bf111c，Tauri 工程来自 cb53ff8。
- 业务增量为 #2 获批提交 957ed24b38b7842427a9598ae326eb0ea841fcfa 相对上述基线的差异。源快照为 hz1-front 合并提交 a5242b69e02e008e88d551355c2521af5eeadd37，与获批树完全一致。
- b4e4bcb00faad537f511539145bfa3dadf763b14 对应 src/controller/client 同路径。保留管理登录、人员、SPA、防误发、角色组与资源权限、三类主体通用身份和信任分展示。排除模拟决策图及不在已确认路由合同内的登录页设置（/api/config/login-items）。不带开发代理、示例登录参数、构建产物或环境文件。
- 79d7068e93d945b172e9a76b3519cc4bf6e58661 对应 src/userAgent/test 同路径。保留登录与可信设备、会话、本人资源列表、受管访问与授权错误反馈。原 campusScope.mjs 映射到 utils/managedScope.mjs，能力配置换为默认空的 managed.json。排除旧资源窗口与含认证参数的跳转页、旧 UDP 路径和隔离配置。SPA 校验仍经受管服务处理。两个 npm 锁与 Cargo.lock 未变。
- 不引入 Electron、Gateway 前端、开发证书、旧环境、用户记录、生成的 schema、缓存及依赖目录。默认 main 原有文件不在本次改动范围。

## 构建与验证

在两个工程根目录分别执行 npm ci --ignore-scripts --no-audit --no-fund 和 npm run build。管理端发布对象为 dist/。在管理端完成构建后执行 node --test tests/managedBuild.test.mjs。通过 2 项，覆盖静态入口、路由、租户和普通角色过滤。
桌面端执行 node --test tests/managedScope.test.mjs 及 node --test --test-name-pattern="no managed entry|REVALIDATE_403|RGW_403" terminalVisit.test.mjs continuityFeedback.test.mjs。通过 5 项。进入 src-tauri 后执行 cargo check --locked --offline，Windows 本地依赖缓存已就绪，编译通过，activity.rs 有两项未使用代码警告。未打包、签名、启动或联调。离线证据不代表真实认证、授权或撤销通过。

## 接入前置条件

1. 管理端同源 HTTPS 站点加载 dist/。按同目录 managed-proxy.conf.example 替换占位符和审查代理配置，验证服务器名及 CA。请求 /api/policy/... 经受管代理只增加一次 /policy，9000 TLS 原样交给 8002，Gateway 去第一段后送 9013。/identity/admin/spa/users/... 保持原路径到 9011。验证 Cookie/Set-Cookie、Path、Secure、SameSite、Authorization、X-Grant-Id 和请求编号。内部设备路径禁止经浏览器管理代理开放。模板未在正式环境加载。
2. 桌面标识 com.ztrust.client.managed 是待批准的独立构建标识。应用数据、SQLite 和系统凭据服务均与旧环境分开。桌面可构建，默认禁止业务访问。正式路径、签名及发行配置未批准，禁止使用旧受测包或服务器回环替代。
3. 经审批后由发布方按同一份能力清单提供受管入口。限定主窗口、受管回环、同一精确来源、无通配、无重定向。若最终批准其他通道，先独立修改并审查。Casdoor 身份参数由受管接入服务保管。zTest #1 恢复的是旧默认服务及独立隔离入口，正式受管 USER 上游仍须适配和验收。
4. 服务端按共享 MF06、MF10 合同，Identity 9011 的 /identity/internal/device/session-bind、session-revoke 和 RGW 9527 的 /res/{resourceId} 仅在同机受管后端访问。公开 CA 由证书管理员按 MF10 摘要核验交付，Identity 和 RGW 分开持有客户端密钥、证书、TLS 连接池及目标清单。内部凭据只送 Identity。维护前核对两端叶证有效期、轮换窗口和指纹。不得向浏览器、源码或静态包分发私钥。
5. 核准后才进行真实登录与三人验收。异常时暂停新授权，保留审计与撤销链，配套恢复上版站点、反代、受管服务和签名终端，核对拒绝状态。不得通过恢复旧票据或回滚业务数据恢复权限。
