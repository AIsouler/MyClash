# MyClash 覆写脚本测试

对 `Script/` 下四个覆写脚本的自动化测试（mihomo 版：`mihomoScriptLite.js` / `mihomoScript.js`；concord 版：`concordScript.js` / `concordScriptLite.js`）：四个脚本**共用同一套** Node 单元+集成断言，并全部参与 QuickJS 验证。

## 运行方式

在仓库根目录执行：

```bash
node Test/run-tests.js
# 或
pnpm test
```

仅需要 Node.js。

可按需只运行某一部分（参数可组合）：

```bash
node Test/run-tests.js --node     # 仅 Node 单元+集成测试
node Test/run-tests.js --quickjs  # 仅 QuickJS 引擎验证
```

### 兼容性验证（可选依赖）

`run-tests.js` 会自动执行 QuickJS 引擎验证，依赖 `quickjs-emscripten`。`Test/` 是仓库 pnpm workspace 的成员，在**仓库根目录**装一次依赖即可：

```bash
pnpm install
```

- **QuickJS 引擎验证**：用真实 QuickJS 引擎加载全部四个脚本并调用 `main()`。
  单独运行：`pnpm --dir Test run test:quickjs`（等价于 `node Test/run-tests.js --quickjs`）

依赖未安装时，该部分会自动跳过（不影响其余测试结果）。

## 覆盖内容

### 范围说明

- `suites/unit.js` 与 `suites/integration.js` 是唯一一份断言源码，四个脚本只作为数据条目（`lib/scripts.js`）传入，不存在 concord 专属副本。
- 引擎/版本固有差异只决定「用例是否注册」，不写进断言内部：`Compatible_With_Bettbox` 仅 mihomo 版声明（concord 版跳过「Bettbox 第一页注册」用例）；韩国地区组按 `meta.regions` 判断（concord 精简版与 `mihomoScriptLite.js` 无）。
- QuickJS 验证覆盖全部四个脚本（语法解析 + 顶层执行 + `main()` 产出结构）。

### 单元测试（纯函数）

- `matchDomainPattern`：精确 / `+.` / `.` / `*.` / 中间通配符、大小写
- `applyHostsToProxies`：hosts 映射改写节点 server（精确/通配/数组取值/优先级/链式映射，回环映射防御性终止）
- `stripDnsSuffix`：`#` 策略组后缀处理（后缀含 direct/直连 时规范化为 `#DIRECT`，否则剥离；前缀为空时返回空串）
- `toNonEmptyList`：列表字段清洗（单值/数组统一为列表、剔除空白项、字符串项去除首尾空白）
- `normalizeDnsList`：DNS 字段归一化（经 `toNonEmptyList` 去空白，剥离 `#` 策略组后缀并剔除空项）
- `isIpAddress`：IP 地址严格校验（IPv4 每段 0-255 且不允许前导零；IPv6 支持压缩写法、方括号、zone id 与内嵌 IPv4；拒绝 `host:port`、域名等非 IP 字符串）
- `isLoopbackHost`：回环地址识别（对齐 mihomo 的 `netip.ParseAddr + Unmap().IsLoopback()`：`127.0.0.0/8`、`::1`、IPv4 映射回环 `::ffff:127.0.0.0/104`（含压缩 / 展开 / 混合写法与 IPv6 zone），以及 `localhost`；不识别 `localhost.`、`*.localhost` 与非法 IPv4 格式）
- `shouldFilterDns`：需过滤的 DNS 判定（`system`、常见公共 DNS、任意本地回环地址（端口 / `listen` 不匹配也过滤）、与 `listen` host/端口一致的本地监听地址；空值与私有 DNS 不过滤）
- `simplifyDomainPolicy`：按标签树自底向上压缩节点域名策略——同后缀下 ≥2 个子域且 DNS 一致才合并为 `.` 规则（只覆盖子域，不吞掉后缀本身，apex 若为节点域名单独保留精确条目）；两段后缀的末段为 2 字母 ccTLD 时不合并（如不会压成 `.foo.io`、`.com.cn`），三级及以上后缀（如 `foo.com.cn`）正常合并；DNS 不一致时保留精确规则；输入中的 `+.` / `.` / `*` 规则原样保留且不被同名合并结果覆盖
- `getMatchedNodeGroups`：香港 / 日本 / 美国 / 新加坡 / 台湾以及低/高倍率匹配；家宽关键词匹配（入参为已剥离零宽/不可见字符的名称，只做缓存查找与正则匹配）
- `toMatchableName`：按 Unicode `Default_Ignorable_Code_Point` 属性剥离节点名中的不可见字符（含双向控制符、隐形运算符、隔离符、谚文填充符、组合字素连接符、BOM），保留 ZWJ/ZWNJ、变体选择符与 emoji 标签字符；供正则匹配与节点名标准化使用，纯函数不改动原节点名
- `normalizeProxyName`：剥离零宽/不可见字符、自动补国旗、折叠空格、无变化保持原名、仅含不可见字符时保留原名兜底、仅含国旗时不产生尾随空格
- `getProxyFingerprint`：忽略顶层 `name`、递归按键名排序后生成节点内容指纹（对象键顺序不影响结果，字段值或数组顺序不同则指纹不同）
- `createFunctionalGroupConfig`：只补全样板（`baseOption` / 图标 / 默认 `RULE-SET` 规则），未声明的开关不输出；`ruleSetName` 生成同名键与本地缓存名的域名规则集 provider（远端文件名可经 `remoteFile` 指定），`ipRuleSetName` 生成 `${ipRuleSetName}_ip` 键与本地缓存名的 IP 规则集 provider（远端 geoip 文件名可经 `ipRemoteFile` 指定，默认同 `ipRuleSetName`）；`rules` / `ipRules` 额外规则排在默认 `RULE-SET` 之前；`providers` 在默认之后并入（同键整对象替换、不继承默认字段）；未声明 `ruleSetName` 时仅输出显式传入的 providers / rules
- `fixDialerProxy`：引用目标不存在、为空值或空白时移除引用、无引用字段时原样返回（改名同步 / 目标 trim / 自引用移除由集成测试覆盖）
- `buildCustomGroup`：未配置自定义节点时不生成组、缺少有效 `name` 时抛出明确错误、未重名保持原名、前缀后仍重名继续加前缀、链式代理启用但未配置节点时抛错

### 集成测试（main 覆写）

- 节点过滤（缺少或空白 name、direct/reject/rematch/dns/信息节点，Concord 版另过滤 tailscale）、标准化补国旗、dialer-proxy 修复（改名同步/存活保留/过滤移除/自引用移除/目标 trim）
- 节点去重：标准化后重名节点保留首个；内容相同但名称不同的节点按内容指纹去重并保留首个，后续节点的 dialer-proxy 引用同步指向保留节点；仅字段值不同的节点不会被指纹误判为重复
- 名称唯一性校验：节点与策略组（含自定义节点与 GLOBAL 等组名）、节点与内置目标（DIRECT 等）重名时抛出明确错误
- 节点名含零宽字符（`invisibleCharsSubscription`）：匹配与输出前均剥离不可见字符，地区识别、信息节点过滤、倍率判断均不受影响，输出节点名不再含不可见字符（只额外补国旗），dialer-proxy 引用同步为剥离后的名字
- GLOBAL 策略组聚合所有策略组
- DNS 与 hosts（`default-nameserver` 与 `proxy-server-nameserver` 分别使用固定公共 DNS；私有 DNS 取自 `nameserver` 与 `proxy-server-nameserver` 的并集，剔除公共 DNS、本地回环地址与指向本地监听的地址后剥离 `#` 后缀；节点域名策略合并 `nameserver-policy` 与 `proxy-server-nameserver-policy`（同名键后者覆盖）；公共 DNS 过滤按 host 判定：IP 归一化后精确比对、域名只匹配 host 关键字，路径/查询串中的关键字不参与；指向本地监听的 DNS（判定规则见下）一并过滤）
  - hosts 改写条件（满足任意一个即可）：
    - `proxy-server-nameserver` **不存在**（缺失、空数组、空串、空白串、只含空值统一按「不存在」处理）→ **无条件**按 hosts 改写
    - `proxy-server-nameserver` **仅有一个条目**且该条目指向本地监听 → 全量改写。本地监听判定：`listen` 必须写成 `host:port`（未写端口一律不判定）；DNS 端口需与 `listen` 一致（DNS 未写端口按 53，不按协议区分）；host 相同，或 DNS 为回环地址且 `listen` 为通配（`0.0.0.0` / `::`）或回环地址
    - **节点域名**的 `nameserver-policy` / `proxy-server-nameserver-policy` 条目**仅有 1 条 DNS** 且指向本地监听 → 全量改写
    - 其余情况不改写；私有 DNS 始终取自 `nameserver` ∪ `proxy-server-nameserver`（指向本地监听的地址会被剔除）
  - 补齐策略：逐域补齐——仅对**未被已有策略覆盖**的节点域名写入私有 DNS（精确、`+.`、`.`、`*` 形式的策略都算已覆盖）；补齐后若策略条目数正好等于节点域名数（键全是节点域名），再按后缀压缩（同后缀 ≥2 条且 DNS 相同 → `.` 规则），否则原样输出
  - 节点域名 policy/fake-ip-filter 一律按改写后的 server 匹配：改写为 IP 的域名不保留；policy 条目中只要含有指向本地监听的 DNS，整条丢弃（其域名随后按补齐规则处理）
  - `dns_test.yaml` 七组场景（`dnsHostsTestSubscriptions`）：case1 无本地回环仅私有 DNS；case2 本地回环 + hosts 映射（含映射到 IP）；case3 本地回环 + hosts 映射 + 私有 DNS；case4 policy 本地回环 + 私有策略；case5 psn 与 policy 双本地回环 + 私有 DNS；case6 节点域名策略部分本地回环 + 私有 DNS；case7 仅 hosts 映射
  - 分流组 DNS 策略：已启用分流组的域名规则集按 `rule-set:<规则集名>` 写入 `nameserver-policy`，值为 `foreignDns` 将代理后缀替换为对应分流组名（如 `'rule-set:google'` 对应 `['1.1.1.1#Google', 'https://dns.google/dns-query#Google']`），位置在 `rule-set:cn` 之前；遵循分流组开关，关闭该组或开启极简国内外分流模式时不写入，IP 规则集、包含直连节点的分流组与拒绝类分流组（AdBlock）不写入
- 配置选项开关（过滤高倍率 / 隐藏手动组 / 低倍率节点 / 高倍率节点 / 家宽节点 / 分流组添加所有节点 / QUIC 屏蔽 / 关闭分流组；自动选择组开关仅 mihomo 版；地区开关缺省视为关闭；低倍率节点与高倍率节点开关相互独立）
- 合并订阅时区分配置节点组（仅 mihomo 版）：`main(config, profileName)` 第二参数传入可选配置名称，开启 `合并订阅时区分节点组`（默认关闭）后，生成的节点组名称及“其他节点”追加 `-配置名称`（使用完整配置名称并去除首尾空白；缺省/空白/非字符串时保持原名；新版 Bettbox 提供 `BettboxContext` 时仅在 `isAggregation=true` 的合并订阅中生效），自动选择组、`默认代理`/`漏网之鱼`/`GLOBAL` 引用与分流组 `default-selected` 同步使用新名称
- 分流组默认选中：`defaultSelected` 支持字符串或数组，取消美国等地区时 AI 组按候选顺序回退（美国 → 台湾 → 新加坡 → 日本），候选地区全部关闭后不再写 `default-selected`
- 分流组规则顺序：额外规则（`rules` / `ipRules`，如 AI 自定义域名规则、Emby 进程规则）排在默认规则集 `RULE-SET` 规则之前
- 分流组自定义规则集：通过 `providers` 追加额外 provider、在 `rules` 手写对应 `RULE-SET` 规则，输出到 `rule-providers` 与 `rules` 并排在默认规则之前；额外 `behavior: domain` provider 自动写入该组的 `nameserver-policy`（`rule-set:<键名>`），默认 provider 不受影响
- 地区智能选择组（Concord 版）：默认嵌套进地区手动选择组并作为首位，校验 `smart` 参数与 Smart 图标；`生成节点智能选择组=false` 不生成，隐藏地区组时一并 `hidden`；Concord 版不再生成任何自动选择策略组
- 智能选择基础组（Concord 版）：正常模式下生成隐藏的“智能选择”（`smart`）基础组，包含全部节点并进入默认代理与分流组；`智能选择=false` 时不生成，极简模式同样受该开关控制
- 极简国内外分流模式的智能选择组（Concord 版）：额外生成隐藏的“智能选择”（`smart`）组，包含全部节点，并嵌套进“默认代理”与 GLOBAL；关闭智能选择时不再生成
- 家宽节点：生成“家宽节点”组（含 Home 图标），地区家宽节点同时归地区组，无地区关键词的家宽节点入“其他节点”组；`家宽节点=false` 时不再生成该组，节点仍按地区 / 其他节点归类
- 自定义节点：未配置时不生成自定义节点组；配置后生成自定义节点组（链式代理启用时名“链式落地”，否则“自建节点”）、重名加“自建-”前缀、与策略组/内置目标同名时抛错、不参与 hosts 改写与 DNS 域名处理、默认代理/GLOBAL/手动选择包含自定义节点
- 默认全局配置：`allow-lan=false` 关闭局域网共享
- 链式代理：启用后自定义节点强制 `dialer-proxy` 指向“链式中转”组（覆盖已有值），该组仅含订阅节点且仅嵌套进 GLOBAL；未启用时自定义节点组名为“自建节点”、移除自定义节点自带的 `dialer-proxy`、不生成“链式中转”组
- 异常场景（空节点、仅 direct/reject/rematch/dns 类型、全部可过滤节点 → 抛错；缺少或空白 name 的节点会被直接过滤；Concord 版含仅 tailscale 类型）
- 输出结构不变量：
  - 静态配置契约：`functionalGroupConfigs` / 节点组名称唯一且均有对应的布尔开关；`baseGroupConfigs` 与 `functionalGroupConfigs` 为独立定义；mihomo 版 `serviceConfigs` 按「基础组 + 分流组 + 节点组」顺序聚合，`Compatible_With_Bettbox.policyGroupOptions` 与 `serviceConfigs` 名称及顺序一致；concord 版不定义 `serviceConfigs`
  - 输出引用完整性（默认 / 极简国内外分流 / 分流组添加所有节点+隐藏手动选择组 / 链式代理四种场景）：策略组成员可解析为节点、策略组或内置目标，`default-selected` 属于自身成员；规则目标与 `RULE-SET` 引用的规则集存在；DNS `fake-ip-filter` / `nameserver-policy` 的 `rule-set:` 与 `#策略组` 引用有效；rule-provider 的 `url` / `path` / `behavior` 合规，mihomo 版 `path-in-bundle` 与 behavior 前缀一致，concord 版不带 `path-in-bundle`

## 文件结构

```text
Test/
├── package.json            # test / test:quickjs 脚本
├── run-tests.js            # 唯一入口：Node 测试 + QuickJS 验证（支持 --node/--quickjs 筛选）
├── README.md
├── dns_test.yaml           # DNS 与 hosts 覆写测试场景（七组）
├── lib/
│   ├── loader.js           # vm 沙箱加载脚本并暴露 main / 内部函数 / ruleOptionsEnable 及配置契约字段（baseGroupConfigs、functionalGroupConfigs、nodeGroupConfigs、mihomo 版 serviceConfigs 等）
│   ├── harness.js          # 轻量断言与 ✓/✗ 输出、汇总
│   ├── options.js          # ruleOptionsEnable 临时覆写与恢复（单元/集成共用）
│   ├── fixtures.js         # 模拟订阅配置（典型/精简/空/全部可过滤/hosts 映射/本地监听 policy/零宽字符/家宽/七组 DNS hosts 场景）
│   ├── scripts.js          # 待测试脚本列表（单一来源，供 run-tests / quickjs-check 共用；suites 声明 node / quickjs 范围）
│   └── quickjs-check.js    # QuickJS 兼容性验证逻辑（语法解析/顶层执行/main 调用）
└── suites/
    ├── unit.js             # 纯函数单元测试
    └── integration.js      # main() 集成测试
```

## 说明

- 通过 `vm` 沙箱执行原脚本并在末尾追加导出语句来获取内部符号，**不会修改 `Script/` 目录下的原文件**。
- 测试通过修改导出的 `ruleOptionsEnable` 对象来模拟配置项开关，用 `lib/options.js` 的 `withOptions` 保证用后恢复。
