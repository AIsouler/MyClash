# FlClash（Concord 内核）兼容性说明

[FlClash](https://github.com/chen08209/FlClash) 的新内核是 [Concord](https://github.com/concord-net/concord)——一个用 Rust 重写、读取 mihomo 配置的代理内核。绝大多数 mihomo 配置可以直接运行，但**并非所有参数都会被读取**，部分写法还会让整份配置被拒绝。旧版 FlClash 仍使用 mihomo，两套文件按内核选用，不要混用。

本仓库为 Concord 单独维护了一套文件（`concord` 版）：

| 版本   | 覆写脚本                                               | 配置文件                                                   |
| ------ | ------------------------------------------------------ | ---------------------------------------------------------- |
| 全量版 | [concordScript.js](../Script/concordScript.js)         | [concordConfig.yaml](../Config/concordConfig.yaml)         |
| 精简版 | [concordScriptLite.js](../Script/concordScriptLite.js) | [concordConfigLite.yaml](../Config/concordConfigLite.yaml) |

导入方式见 [README](../README.md) 的「使用方法」；本文只记录 Concord 内核的兼容性差异、告警含义与行为区别，内容依据 Concord 原文档 **[Compatibility With mihomo](https://github.com/concord-net/concord/blob/main/docs/compatibility.md)** 与源码整理，内核升级后以原文档为准。

---

## 与 mihomo 版的区别

`concord` 版不是另写的配置，而是从 mihomo 版裁剪而来：去掉 Concord 不读或会忽略的参数，把不支持的取值改为等效值，规则集与 DNS 方案基本一致；策略组方面移除了所有自动选择（`url-test`）策略组，改由地区手动组内嵌套的 `地区-智能选择`（`smart`）组承担原本的自动选路。

| 被移除 / 改写的参数                                         | 原因                                                                                                                                           |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 规则集的 `path-in-bundle`                                   | Concord 不读 `BundleMRS.7z`，该键被忽略并记一条 `info`；本仓库所有规则集都带 `url`，用不上它                                                   |
| `external-ui`、`external-ui-url`                            | Concord 没有内置面板；`external-ui-url` 不被支持（会报 `unsupported_key`）；FlClash 内嵌内核时不提供 `external-ui`，配置里的值被忽略（`info`） |
| `tun.auto-redirect`                                         | 仅桌面 Linux 会应用该重定向，其他平台接受但不生效（mihomo 在这些平台同样关闭重定向）；`concord` 版未启用                                       |
| `external-controller`、`secret`、`external-controller-cors` | FlClash 内嵌内核时由宿主自行接管监听，配置值被忽略（`info`）；独立 `concord run` 时这些键仍从配置读取，需要面板时可自行加回                    |
| `tun.stack`                                                 | Concord 固定使用 sing-box 的 Go 栈（sing-tun），该键被接受但无效果，也不提示（静默忽略）                                                       |
| `tun.congestion-controller`                                 | mihomo 版用 `bbr3`，Concord 不支持 BBR v3，会回退到 Cubic 并记一条 `info`（`not_applied`）；`concord` 版改用 `bbr`                             |

### 地区智能选择组（`smart`）

`concord` 版已移除所有自动选择（`url-test`）策略组，各节点手动选择组默认选中并嵌套 `地区-智能选择` 组（如 `香港-智能选择`，类型为 `smart`）：

- 脚本：由 `ruleOptionsEnable.生成地区智能选择组` 开关控制（默认开启）；关闭后不生成任何 `-智能选择` 组，地区组直接以节点列表开头。
- 配置文件：使用 `group_common_smart` 锚点定义，各地区 / 低倍率 / 高倍率 / 家宽 / 其他节点组通过 `proxies` 指向对应的 `-智能选择` 组。
- 参数：只写入了 Concord 支持的 `url`、`interval`、`timeout`、`max-failed-times`、`empty-fallback`、`tolerance`、`lazy`、`exclude-type` 等；mihomo 的模型参数（`uselightgbm`、`collectdata`、`sample-rate`、`prefer-asn` 等）Concord 不读取，只会记 `info`，写入没有意义。
- 行为：结合探测延迟与真实流量的失败情况评分，比 `url-test` 更能避免“测速好但实际超时”；TCP 会为同一站点在一小时内沿用已选成员，失败或连续慢速时才会换节点。

### 全局 `智能选择` 组

`concord` 版脚本在基础策略组中提供隐藏的 `智能选择` 组（`type: smart`，通过 `proxies` 显式包含全部节点；静态配置文件则使用 `include-all: true` 锚点），由 `ruleOptionsEnable.智能选择` 开关控制（默认开启），取代 mihomo 版的 `自动选择` 基础组：

- 正常模式：与 `手动选择` 等基础组一起生成，并出现在 `默认代理` 与各分流组的成员列表中。
- 极简分流模式：生成隐藏的 `智能选择` 组，嵌套进 `默认代理` 与 `GLOBAL`；关闭开关时不再生成。
- 静态配置：`concordConfig.yaml` 与 `concordConfigLite.yaml` 用 `group_common_smart` 锚点定义该组，并列入 `proxies_default`、`proxies_direct` 的成员列表。
- mihomo 版没有这个组。

另外，只用于定义 YAML 锚点的模板键（自身带 `&anchor`，被 `<<: *anchor` 引用）会被 Concord 与 mihomo 一样静默忽略；但多包一层不带锚点的容器键会各报一条 `unknown_key`（`info`），所以本仓库 `concord` 版去掉了多余的容器层，锚点直接挂在会被读取的键上。

---

## 用起来会不太一样的地方

这些是 Concord 与 mihomo 的固有差异，和本仓库的配置无关，遇到时不必当成故障：

- **不支持的节点会被单独搁置**，而不是让整份配置失败。zerotier、sudoku、kcp 系传输、restls / tlsmirror / kcptun 等插件、部分仅 sing-shadowsocks2 支持的 SS 加密（`aes-192-gcm`、`aegis-*`、`lea-*-gcm`、`2022-blake3-aes-*-ccm` 等）、Hysteria 的 `faketcp`、`proxies` 里的 `type: tailscale`（改用 `mesh.tailscale`）都属此类；`ws-path` / `ws-headers`、`global-client-fingerprint` 等已移除的老键也不再认。节点被搁置会让引用它的组记录 `group_members_dropped` 并剔除该成员；若组因此为空或选中的节点被搁置，该组会直接拒绝连接（`group_refused`），不会自动改选别的节点（除非配置了 `empty-fallback`，本仓库设为 `REJECT`）。本仓库 `concord` 脚本与配置也会主动过滤 `tailscale` 类型节点。
- **OpenVPN、MASQUE（WARP）、WireGuard、SSH、NaiveProxy、SSR 是支持的**，只是各有取舍：OpenVPN 只按 `ca` 校验服务端证书、不应用服务端推送的路由 / `redirect-gateway` / DNS；MASQUE 的 `remote-dns-resolve` 只接受字面 UDP/TCP 名字服务器；SSH 不支持 RSA 主机密钥（客户端 RSA 密钥可用）。机场用这些协议时不必担心整份配置失效。
- **拨号不重试（智能选择组除外）**。mihomo 会在 5 秒内重试最多 10 次；Concord 单节点一条连接只拨一次，失败即失败。只有未手动固定的 `smart` 组在节点级失败时，可在同一 5 秒窗口内再试最多 4 个成员（共 5 次）。
- **`GEOIP` 只认 mmdb**。`geodata-mode`、`geox-url.geoip` 会被忽略；只存在于自定义 `GeoIP.dat` 里的代码不会匹配。本仓库不使用 `GEOIP` 规则，不受影响。
- **TUN 行为更直接**：开启 `auto-route` 后 Concord 会让 TUN 接管系统 DNS（`dns-mode: disabled` 会被忽略并告警，macOS 也一样）；TUN 固定使用 sing-box 的 Go 栈，桌面 Linux 上只要设备支持就启用 offload（`gso: false` 只记 `info`）；按包名 / UID / 端口 / MAC / 路由集缩小抓流范围的键大多不被支持——包名类始终忽略（由宿主 App 决定抓哪些应用），其余仅在桌面 Linux 且开启 `auto-route`（MAC 还需 `auto-redirect`）时部分生效，其他情况忽略并提示。本仓库未写这些键。
- **`tfo`（节点 TCP Fast Open）**：Windows 上完全无效；macOS 行为与 mihomo 一致，也继承了它的缺陷（带 Fast Open 数据的 SYN 被路径丢弃时会原样重发，而不是退回普通握手）。
- **`MATCH` 之后的规则不会被静默忽略**：mihomo 不吭声，Concord 会记一条 `rule_unreachable`（`info` 级，不影响路由）。本仓库在 `MATCH` 后保留了 `NETWORK,UDP,REJECT`（兜底拒绝 UDP），日志里看到它属正常。
- **文件型 provider（规则集 / 订阅缓存）每 2 秒轮询重载**，不再依赖文件系统事件。
- **UDP 按目标逐一匹配规则**，同一个源的不同目标可能走不同出口（纯 VMess 除外）。
- **`profile.store-fake-ip` 有上限**：每个池最多 65,536 条，且在首个未保存变更后 5 分钟才整份重写；进程被强杀或掉电时，这段时间新分配的 fake-ip 映射会丢失，域名会拿到新的 fake-ip（应用侧 DNS 缓存过期后自行恢复）。
- **规则集 / 订阅有体积上限**：provider、规则集与 `compile_rule_set` 默认 64 MiB，Geo 库与 `.mrs` 解压默认 128 MiB；超限的更新会失败并保留旧数据（可在 provider 上写 `size-limit` 调大）。
- **provider 的 `path` 必须落在内核 home 目录内、且不能经过符号链接**，否则整次 apply 失败并指出是哪个 provider、哪个路径。
- **过滤器 / 规则里的正则**：mihomo 用 .NET（regexp2）语义；Concord 先用 Rust `regex` 编译，编译失败时回退 `fancy-regex`。本仓库地区过滤器里的前后瞻（`(?<![A-Za-z])`、`(?!...)`）因此仍能生效，只是走回溯引擎、略慢；`.NET` 独有语法（如 `(?n)` 选项、`\cA` 控制转义）会让**整份配置被拒绝**。
- **控制面板差异**：mihomo 的 REST API 大部分可用，但 `/restart`、`/upgrade`、`/debug`、`/storage` 与 `/ui`（未提供 `external-ui` 时）返回 501；`PATCH /configs` 只接受 `mode`、`log-level`、`ipv6`、`allow-lan`、`bind-address`、`lan-allowed-ips`、`lan-disallowed-ips`、`mixed-port`、`tcp-concurrent`、`find-process-mode`（以及独立运行时的 `tun`），点名其他设置会整个请求 400 且什么都不改；连接 `id` 是十进制数（不是 UUID）；`/rules` 的 `size` 恒为 `-1`、`hitAt` / `missAt` 是整秒时间戳；空列表返回 `[]` 而不是 `null`。
- **`GET /group/:name/delay` 每请求最多并发探测 10 个成员**，`timeout` 按每个探测计（成员配有同 `url` 的健康检查时改用该检查的 `timeout`）。大组里超时成员很多时，面板「测全部」的总耗时会接近 `超时数 / 10 × timeout`（例如 100 个超时成员、2 秒超时 ≈ 20 秒），这是内核限流，不是卡死。

---

## 兼容性自检

Concord 自带配置校验，有 `concord` 可执行文件时可以直接在命令行使用：

```sh
concord -t -c config.yaml
```

只加载不运行，以 JSON 输出结果：`{"warnings": [{"level": "warning" | "info", "code": "...", "path": "...", "message": "..."}]}`；加载失败时输出 `{"error": "..."}` 且退出码为 1。`warning` 表示行为与 mihomo 不同或配置被改动，`info` 只写入日志；FlClash 的「配置警告」只列出 `warning` 级条目。常见 `code`：

| code                    | 含义                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------- |
| `unknown_key`           | mihomo 也没有的键，被忽略（`info`）                                                 |
| `unsupported_key`       | 键存在但 Concord 不实现，被忽略                                                     |
| `not_applied`           | 值或键未被采用而忽略（如未知的 `congestion-controller`、`gso: false`），多为 `info` |
| `out_of_range`          | 数值超范围，被忽略或取默认值（端口越界会关闭对应监听）                              |
| `proxy_quarantined`     | 节点被搁置（类型或参数不支持、证书无法读取等）                                      |
| `group_members_dropped` | 策略组中被搁置的成员被剔除                                                          |
| `group_refused`         | 策略组成员全部不可用，连接会被拒绝                                                  |
| `listener_skipped`      | 入站监听器未支持的类型或选项，保持关闭                                              |
| `rule_unreachable`      | `MATCH` 之后还有规则，永远不会命中（`info`）                                        |
| `rule_never_matches`    | 规则永远不会命中（如 `DOMAIN` / `DOMAIN-SUFFIX` 里写了通配符，`info`）              |

---

## 常见兼容性问题

- **策略组是空的 / 选中后连不上**：多半是节点被搁置或过滤了。看 FlClash 的内核日志：节点被搁置是 `proxy_quarantined`，组内成员被剔除是 `group_members_dropped`，整组不可用是 `group_refused`，参数被忽略是 `unsupported_key` / `not_applied`；按提示换节点或换机场订阅。
- **日志里有 `info` 提示，需要处理吗**：不需要。`info` 级条目（如 `MATCH` 后的 `rule_unreachable`、被忽略的 `path-in-bundle`、`congestion-controller` 回退等）只写入日志，不影响路由；只有 `warning` 级条目需要关注。

---

参考：[Concord 兼容性说明](https://github.com/concord-net/concord/blob/main/docs/compatibility.md) · [Concord 使用说明](https://github.com/concord-net/concord/blob/main/docs/usage.md)（本文依据 2026-12 的文档与源码整理，内核升级后以官方文档为准）
