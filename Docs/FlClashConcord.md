# 在 FlClash（Concord 内核）中使用

[FlClash](https://github.com/chen08209/FlClash) 的新内核是 [Concord](https://github.com/concord-net/concord)——一个用 Rust 重写、读取 mihomo 配置的代理内核。绝大多数 mihomo 配置可以直接跑，但**不是全部参数都被读取**，有些写法会让整份配置被拒绝。旧版 FlClash 仍使用 mihomo，两套文件并存，按内核选一套用即可。

因此本仓库为 Concord 单独维护了一套文件：

| 版本   | 覆写脚本                                               | 配置文件                                                   |
| ------ | ------------------------------------------------------ | ---------------------------------------------------------- |
| 全量版 | [concordScript.js](../Script/concordScript.js)         | [concordConfig.yaml](../Config/concordConfig.yaml)         |
| 精简版 | [concordScriptLite.js](../Script/concordScriptLite.js) | [concordConfigLite.yaml](../Config/concordConfigLite.yaml) |

> [!IMPORTANT]
>
> 使用前先确认内核：在 FlClash 的「设置 → 关于」或「核心状态」处看内核信息。显示 `concord` 用本文的 concord 版本；仍显示 `mihomo` 请继续用 [mihomoScript.js](../Script/mihomoScript.js) / [mihomoScriptLite.js](../Script/mihomoScriptLite.js)，两套文件不要混用。

---

## 用法一：覆写脚本（推荐）

脚本会读取机场订阅的原始配置，再整体改写为带策略组、规则集和 DNS 方案的完整配置，所以它只适用于**覆写机场订阅**，不要拿去覆写自己手写的配置。

- 全量版

```text
https://raw.githubusercontent.com/AIsouler/MyClash/main/Script/concordScript.js
```

- 精简版

```text
https://raw.githubusercontent.com/AIsouler/MyClash/main/Script/concordScriptLite.js
```

**导入步骤**

1. 打开 FlClash 的「配置」页，添加并选中你的机场订阅；
2. 进入该配置的编辑页，把「扩展模式」切换为**脚本模式**（标准模式只附加规则，脚本模式才会改写整份配置）；
3. 点「前往配置脚本」，再选择**通过URL导入**，粘贴上面的链接；
4. 保存，然后重启内核（或在配置页重新应用）让脚本生效。

> [!TIP]
>
> 界面措辞可能随版本微调，按关键字「脚本」「扩展模式」「通过URL导入」找即可；也可以先把脚本下载到本地，改用「通过文件导入」。

**配套设置（很重要）**

- 「网络 → 覆写项」里的 **DNS 覆写项请留空**。那里的项会覆写所有 URL 和文件配置的 DNS，而本仓库的 DNS 分流与规则集是配套设计的，被覆写后会出现解析异常或流量误判；TUN 覆写项同理，未确认用途前不要添加。
- 不要开启代理软件自带的 DNS 覆写开关，保持脚本对 DNS 的控制权。
- Windows 上如要彻底避免 DNS 泄露，关闭系统「智能多宿主名称解析」，或在 TUN 设置里开启严格路由（`strict-route`）。

---

## 用法二：直接用配置文件

YAML 是静态配置，无法像脚本那样按订阅节点动态生成策略组，因此限制与 mihomo 版一致：

- 没有可开关的自定义配置项；
- 地区策略组是固定的，没匹配到节点的地区会回退到 `REJECT`；
- 使用私有 DNS 或 hosts 映射节点域名的机场，需要手动补写。

- 全量版

```text
https://raw.githubusercontent.com/AIsouler/MyClash/main/Config/concordConfig.yaml
```

- 精简版

```text
https://raw.githubusercontent.com/AIsouler/MyClash/main/Config/concordConfigLite.yaml
```

导入方式：配置页 → 导入 → 通过URL导入，粘贴上面的链接。导入后记得编辑配置，把 `proxy-providers` 里 `provider1` 的 `url` 换成你的订阅链接（订阅需要解密时再填 `age-secret-key`）。

---

## 与 mihomo 版的区别

concord 版本不是新写的配置，而是从 mihomo 版逐项裁剪而来，只删掉了 Concord 不读、或留着只会白报一条告警的参数，其余策略组、规则集、DNS 方案基本一致；另外地区手动选择组内额外嵌套了 `地区-智能选择` 组（如 `香港-智能选择`，见下文「地区智能选择组」）。

| 被移除 / 改写的参数              | 原因                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| 所有规则集的 `path-in-bundle`    | Concord 不读 `BundleMRS.7z`，该键被忽略并告警；本仓库所有规则集都有 `url`，用不上它  |
| `external-ui`、`external-ui-url` | Concord 没有内置面板，永不打开，写了会多一条 `unsupported_key` 告警                  |
| `tun.auto-redirect`              | Concord 的 TUN 没有自动重定向开关，写了会多一条 `unsupported_key` 告警               |
| `external-controller`            | FlClash 内嵌内核时自己接管监听地址，写了只会多一条告警                               |
| `tun.stack`                      | Concord 只有一套自研用户态栈，该键被**静默**忽略                                     |
| `tun.congestion-controller`      | mihomo 版用 `bbr3`，Concord 没有 BBR v3（会退回 CUBIC 并告警）；concord 版改用 `bbr` |

### 地区智能选择组（Concord 版新增）

concord 版各地区手动选择组内默认选中 `地区-智能选择` 组（如 `香港-智能选择`，类型为 `smart`），其后嵌套 `地区-自动选择` 组：

- 脚本：由 `ruleOptionsEnable.生成地区智能选择组` 开关控制（默认开启）；关闭后不生成任何 `-智能选择` 组，地区组默认选中回退为 `地区-自动选择`；仅关闭自动选择时智能选择组仍会嵌套。
- 配置文件：使用 `group_common_smart` 锚点，各手动选择组的 `proxies` 将对应的 `-智能选择` 组置于 `-自动选择` 组之前。
- 图标：统一化后的 `Icons/svg/Smart.svg`（1024 画布、绿色竖直渐变）。
- 参数：只使用 Concord 支持的 `url`、`interval`、`timeout`、`max-failed-times`、`empty-fallback`、`tolerance`、`lazy`、`exclude-type`；`uselightgbm` / `collectdata` / `sample-rate` / `prefer-asn` 等模型参数会被忽略。
- 行为：按探测延迟 + 真实流量失败评分，同一站点一小时内粘同一个节点，比 `url-test` 更能避免“测速好但实际超时”；全局「自动选择」组仍保持 `url-test` 不变。

### 全局智能选择组（Concord 版新增）

concord 版脚本在基础策略组中新增了隐藏的 `智能选择` 组（`type: smart`，`include-all: true`，包含全部节点），由 `ruleOptionsEnable.智能选择` 开关控制（默认开启），位置与行为同 `自动选择` 对齐：

- 正常模式：与 `手动选择`、`自动选择` 等基础组一起生成，排在 `自动选择` 之后，并出现在 `默认代理` 与各分流组的成员列表中。
- 极简分流模式：生成隐藏的 `智能选择` 组，排在 `自动选择` 之前嵌套进 `默认代理` 与 `GLOBAL`；关闭 `自动选择` 时该组仍会生成，关闭 `智能选择` 时不再生成。
- 静态配置：`Config/concordConfig.yaml` 与 `Config/concordConfigLite.yaml` 使用 `group_common_smart` 锚点定义该组，并同步列在 `proxies_default`、`proxies_direct` 与 `默认代理` 中。
- mihomo 版没有这个组。

另外，那些只用来挂锚点的容器键（`dns_common`、`rule_providers_common`、`group_common`、`proxies_common`、`group_filter`）已经全部去掉，锚点直接定义在原来的下级键上（如 `chinaDNS: &chinaDNS [...]`）。这些键自身带锚点，Concord 会把它们当作模板键静默丢弃；再多包一层没有锚点的容器，就会每个容器报一条 `unknown_key` 警告，FlClash 会弹出「配置警告」。

如果你想独立运行 `concord run` 并用面板查看状态，自行加回 `external-controller: '127.0.0.1:9090'` 即可，此时它才生效。

---

## 用起来会不太一样的地方

这些是 Concord 与 mihomo 的固有差异，和本仓库的配置无关，遇到时不必当成故障：

- **不支持的节点不会让整份配置失败**，而是被单独「搁置」并告警。Easytier、Zerotier、Sudoku、kcp 系传输、restls / kcptun 等插件、部分少见 SS 加密（`aes-192-gcm`、`2022-blake3-aes-*-ccm`、`aegis-*`、`lea-*-gcm` 等）、Hysteria 的 `faketcp` 都在此列；`proxies` 里的 `type: tailscale` 也会被搁置（改用 `mesh.tailscale`），因此本仓库 concord 脚本与配置会主动过滤 `tailscale` 类型节点；`ws-path` / `ws-headers`、`global-client-fingerprint` 这些已移除的老键不再认。若某个策略组因此变空、或你选中的节点被搁置，该组会直接拒绝连接，不会自动改选别的节点（除非配置了 `empty-fallback`，本仓库配置为 `REJECT`）。
- **但 OpenVPN、MASQUE（WARP）、WireGuard、SSH、NaiveProxy、SSR 是支持的**，只是各有取舍：OpenVPN 只校验 `ca`、不应用服务端推送的路由 / `redirect-gateway` / DNS；MASQUE 的 `remote-dns-resolve` 只接受字面 UDP/TCP 名字服务器；SSH 不支持 RSA 主机密钥。机场用这些协议时不必担心整份配置失效。
- **拨号不重试**。mihomo 会在 5 秒内重试最多 10 次，Concord 一条连接只拨一次，失败即失败，弱网下体感是切换变干脆、但偶发失败不再自愈。
- **`GEOIP` 只认 mmdb**。`geodata-mode`、`geox-url.geoip` 被忽略；只存在于自定义 `GeoIP.dat` 里的代码不会匹配。本仓库不使用 `GEOIP` 规则，不受影响。
- **TUN 行为更强势**：开启 `auto-route` 后 Concord 会把 TUN 设为系统解析器（macOS 也一样），`dns-mode` 不被读取；Linux 上只要设备支持就始终用 offload（`gso: false` 只告警）；按包名 / uid / 端口 / MAC / 路由集缩小抓流范围的键会被忽略并告警（本仓库没写这些键）。
- **`tfo`（节点 TCP Fast Open）**：Windows 上完全无效；macOS 行为与 mihomo 一致，连 mihomo 的缺陷一起继承（带 Fast Open 数据的 SYN 被路径丢弃时会原样重发，而不是退回普通握手）。
- **`MATCH` 之后的规则不会被静默忽略**：mihomo 不吭声，Concord 会报一条 `rule_unreachable`（信息级，不影响路由）。本仓库沿用 mihomo 版的规则写法，日志里看到它属正常。
- **文件型规则集会每 2 秒轮询重载**，不再依赖文件系统事件。
- **UDP 按目标逐一匹配规则**，同一个源的不同目标可能走不同出口（纯 VMess 除外）。
- **`profile.store-fake-ip` 有上限**：每个池最多 65,536 条，且在首个未保存变更后 5 分钟才整份重写；进程被强杀或掉电，这期间新分配的 fake-ip 映射会丢，域名会拿到新的 fake-ip（应用侧 DNS 缓存过期后自行恢复）。
- **规则集 / 订阅有体积上限**：provider、规则集与 `compile_rule_set` 默认 64 MiB，Geo 库与 `.mrs` 解压默认 128 MiB；超限的更新会失败并保留旧数据（需要更大可在 provider 上写 `size-limit`）。
- **provider 的 `path` 必须落在内核 home 目录内、且不能经过符号链接**，否则整次 apply 失败并指出是哪个 provider、哪个路径。
- **过滤器/规则里的正则**：mihomo 用 .NET 语义，Concord 先用 Rust `regex` 编译，失败后回退 `fancy-regex`。本仓库地区过滤器里的前后瞻（`(?<![A-Za-z])`、`(?!...)`）因此仍能生效，只是匹配走回溯引擎、略慢；`.NET` 独有的写法（如 `\p{IsCJKUnifiedIdeographs}`）会让**整份配置被拒绝**。
- **控制面板差异**：mihomo 的 REST API 大部分可用，但 `/restart`、`/upgrade`、`/debug`、`/storage`、`/ui` 返回 501；`PATCH /configs` 只接受 `mode`、`log-level`、`ipv6`、`allow-lan`、`bind-address`、`lan-allowed-ips`、`lan-disallowed-ips`、`mixed-port`、`tcp-concurrent`、`find-process-mode`（以及独立运行时的 `tun`），点名其他设置会整个请求 400 且什么都不改；连接 `id` 是十进制数（不是 UUID）；`/rules` 的 `size` 恒为 `-1`、`hitAt` / `missAt` 是整秒时间戳；空列表返回 `[]` 而不是 `null`。
- **`GET /group/:name/delay` 每请求最多并发探测 10 个成员**，`timeout` 按每个探测计。大组里超时成员很多时，面板「测全部」的总耗时会接近 `超时数 / 10 × timeout`（例如 100 个超时成员、2 秒超时 ≈ 20 秒），这是内核限流，不是卡死。

---

## 兼容性自检

Concord 自带配置校验，装过内核的可以直接在命令行用：

```sh
concord -t -c config.yaml
```

加载但不运行，输出 `{"warnings":[...]}` 或 `{"error":"..."}`。FlClash 用户也可以直接看内核日志，告警都带稳定的 `code`：

| code                 | 含义                                                           |
| -------------------- | -------------------------------------------------------------- |
| `unknown_key`        | mihomo 也没有的键，被忽略                                      |
| `unsupported_key`    | 键存在但本内核不实现（如 `tun.auto-redirect`）                 |
| `out_of_range`       | 数值超范围，被忽略或取默认值                                   |
| `proxy_quarantined`  | 节点被搁置（类型/参数不支持、证书读不了等）                    |
| `listener_skipped`   | 入站监听器未支持的类型或选项，保持关闭                         |
| `rule_unreachable`   | `MATCH` 之后还有规则，永远不会命中                             |
| `rule_never_matches` | 规则永远不会命中（如 `DOMAIN` / `DOMAIN-SUFFIX` 里写了通配符） |

---

## Concord 有、本仓库没用上的能力

留作后续可选项，用之前请自行评估对分流和体验的影响：

- **`dns.append-system: true`**：Concord 扩展键，把 `system://` 追加到 `nameserver` 末尾，作为最后兜底。
- **MITM 与 Surge/Loon 规则**：`URL-REGEX`、`USER-AGENT`、`SCRIPT,,` 规则和 `REJECT-TINYGIF` 等变体，配合 `mitm` 模块可做去广告/改写。
- **`rematch` 出站**：把连接重新丢回规则匹配（`target-sub-rule` 可指定子规则、`target-rematch-name` 指定名称），适合「二次分流」。
- **NaiveProxy 出站（`type: naive`）**：mihomo 没有的出站类型。

---

## 常见问题

**策略组是空的 / 选中后连不上**

多半是节点被搁置或过滤了。看 FlClash 的内核日志：节点被搁置是 `proxy_quarantined`，参数被忽略是 `unsupported_key` / `unknown_key`，按提示换节点或换机场订阅。

**界面里找不到「脚本模式」**

先确认 FlClash 版本足够新；旧版本只有标准模式（附加规则），此时改用「用法二」直接导入 `concordConfig.yaml`。

**想回到 mihomo**

把配置里的脚本换回 `mihomoScript.js` / `mihomoScriptLite.js`，或导入 `mihomoConfig.yaml` 即可，两套文件互不影响。

**规则集 / 图标加载慢**

两者都走 jsDelivr 的 `fastly.jsdelivr.net`，国内网络不佳时属于 CDN 问题，不是内核问题。

---

参考：[Concord 兼容性说明](https://github.com/concord-net/concord/blob/main/docs/compatibility.md) · [Concord 使用说明](https://github.com/concord-net/concord/blob/main/docs/usage.md)（本文依据 2026-12 的文档整理，内核升级后以官方文档为准）
