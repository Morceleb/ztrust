# 受管终端构建模板

本工程仅为待审查的正式候选。src-tauri/capabilities/managed.json 是唯一的受管 HTTP 路由来源。当前 permissions 为空，登录入口会提示尚未配置。禁止将模板中的占位符直接作为配置或把隔离端口移入构建。

待正式受管回环服务及资源路径核准后，按下列结构提供经过复审的构建输入。每个批准访问路径单独列出，禁止通配、混用来源、用户自选上游、重定向或仅在渲染层放行。没有本地回环受管服务的场合不得使用此模板。

```json
{
  "identifier": "managed",
  "windows": ["main"],
  "permissions": [{
    "identifier": "http:allow-fetch",
    "allow": [
      {"url": "<approved-loopback-origin>/auth/login"},
      {"url": "<approved-loopback-origin>/auth/logout"},
      {"url": "<approved-loopback-origin>/auth/terminal/resources"},
      {"url": "<approved-loopback-origin>/auth/terminal/visit/<approved-resource-id>"}
    ]
  }]
}
```

按 POST、POST、GET、POST 使用。实际资源授权由服务端裁决。受管服务负责人员登录证明、设备验证、授权、持续复验与原票据访问。不得从桌面直连服务端回环或把内部凭据装入应用。打包前核验应用标识、数据目录和凭据服务名一致，更新对应能力测试再审查。构建、依赖与回退见 ../../controller/client/deploy/MVP-FINALIZATION-11.md。
