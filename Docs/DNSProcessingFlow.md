# DNS 与 hosts 处理流程

对应代码：`buildDnsAndHostsConfig()`。

四个脚本这段逻辑只有一处差别：`Script/mihomoScriptLite.js` 与 `Script/concordScriptLite.js` 完全相同；`Script/concordScript.js` 与 `Script/mihomoScript.js` 在「非极简模式且开启 FCM」时会多一条 `rule-set:googlefcm`（多出来的 `minimalModeEnabled` 只服务于这个开关）。

图里三个词：

- `psn`：`proxy-server-nameserver`
- `policy`：`nameserver-policy` 与 `proxy-server-nameserver-policy` 合并后的结果（同名键以后者为准）
- `节点域名`：节点 `server` 不是 IP 的那些

```mermaid
%% 标签走 SVG 文本（htmlLabels: false），不要删这行：
%% 默认的 HTML 标签塞在 foreignObject 里，宽度按字体测量，中文被量窄时尾部会被裁掉。
%%{init: {"htmlLabels": false, "flowchart": {"htmlLabels": false}}}%%
flowchart TD
    A["读 config.dns<br/>listen 拆成 host / port"] --> B["整理输入<br/>psn 列表；合并两侧 policy"]
    B --> C["记下「改写前」节点域名"]

    C --> Q1{"① 没有 psn？<br/>缺失、空数组、空串都算"}
    Q1 -->|是| E["按 hosts 改写 server<br/>精确 &gt; +. &gt; . &gt; *<br/>支持链式映射"]
    Q1 -->|否| Q2{"② psn 只有 1 条<br/>且指向本地监听？"}
    Q2 -->|是| E
    Q2 -->|否| Q3{"③ 节点域名的 policy<br/>只有 1 条 DNS<br/>且指向本地监听？"}
    Q3 -->|是| E
    Q3 -->|否| F["不改写，沿用原 server"]

    E --> G["节点域名集合<br/>取改写后的 server<br/>去掉 IP，转小写"]
    F --> G

    subgraph LS["「指向本地监听」怎么判"]
        direction TB
        LS1["listen 要写成 host:port<br/>没写端口 → 不算"] --> LS2["DNS 端口要和 listen 一样<br/>DNS 没写端口按 53<br/>不一样 → 不算"]
        LS2 --> LS3["host 相同 → 算"]
        LS3 --> LS4["DNS 是回环地址，且<br/>listen 是 0.0.0.0 / :: /<br/>回环 / 没写 host → 算"]
        LS4 --> LS5["其余 → 不算"]
    end

    Q2 -. 怎么判 .-> LS1
    Q3 -. 怎么判 .-> LS1

    G --> H["收集私有 DNS<br/>nameserver + psn 合并<br/>去掉 # 后缀 → 去空值<br/>再剔掉公共 DNS、回环地址<br/>和本地监听地址"]
    H --> I["逐条看 policy 条目"]
    I --> P1{"键命中某个节点域名？"}
    P1 -->|否| P5["看下一条"]
    P1 -->|是| P2{"值是 null？"}
    P2 -->|是| P5
    P2 -->|否| P3{"剥完 # 后缀是空的<br/>或含本地监听的 DNS？"}
    P3 -->|是| P5
    P3 -->|否| P4["去掉 # 后缀后写入<br/>原来是字符串就写字符串<br/>是数组就写数组"]
    P4 --> P5
    P5 -->|还有| I
    P5 -->|看完了| R0{"privateDNS 为空？"}
    R0 -->|是| R1["不补"]
    R0 -->|否| R2["逐个节点域名<br/>已被策略覆盖的跳过<br/>其余写入 privateDNS"]
    R1 --> S{"策略条目数 = 节点域名数<br/>且键全是节点域名？"}
    R2 --> S
    S -->|是| S1["simplifyDomainPolicy<br/>按标签树合并：同后缀 ≥2 个子域且 DNS 相同<br/>→ 合成 .suffix"]
    S -->|否| S2["不压缩，原样输出"]
    S1 --> T["fake-ip-filter<br/>固定 rule-set + 订阅里<br/>命中节点域名的条目"]
    S2 --> T
    T --> U["输出 dns / hosts / proxies<br/>policy 为空就不输出字段"]
```

看图时容易弄混的四点：

1. 改写判定（①②③）看的是「改写前」的节点域名；后面 policy、fake-ip-filter 的匹配看的是「改写后」的节点域名。
2. policy 条目里只要有一条 DNS 指向本地监听，整条丢弃——新配置里没有那个监听了。
3. 输出的 `hosts` 是脚本里写死的固定映射；订阅给的那份 `hosts` 只用来改写 server，不会复制进新配置。
4. `nameserver-policy` 除固定条目外，还会把各已启用分流组的域名规则集按 `rule-set:<规则集名>` 写入（值为 `foreignDns` 的代理后缀替换为该分流组名），位置在 `rule-set:cn` 之前；分流组开关关闭或开启极简国内外分流模式时不写入，IP 规则集、包含直连节点的分流组与拒绝类分流组（AdBlock）不写入。
