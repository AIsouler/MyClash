'use strict';

// 使用工厂函数返回全新的配置对象，避免测试之间互相污染。

/** 典型机场订阅：包含多种地区节点、倍率节点、信息节点、内置类型节点与 dialer-proxy 引用 */
function typicalSubscription() {
  return {
    'mixed-port': 7890,
    'allow-lan': true,
    mode: 'rule',
    dns: {
      enable: true,
      // 设置 dns.listen 且 proxy-server-nameserver 仅含一个 DNS 且包含 listen 端口（:端口），用于触发 hosts 映射改写
      listen: '198.18.0.1:53',
      nameserver: ['223.5.5.5', '8.8.8.8', 'https://private.example-dns.com/dns-query'],
      'proxy-server-nameserver': ['198.18.0.1:53'],
      'proxy-server-nameserver-policy': {
        'hk1.example.com': 'https://private.example-dns.com/dns-query',
        '+.example.com': ['https://other-dns.com/dns-query'],
        'unrelated.com': 'https://foo-dns.com/dns-query',
      },
      'fake-ip-filter': [
        'hk1.example.com',
        '+.example.com',
        '*.example.com',
        'www.unrelated.com',
        'rule-set:unrelated',
      ],
    },
    hosts: {
      // 仅精确映射 hk1.example.com；保留其他 example.com 节点域名用于验证 DNS policy/fake-ip-filter 的保留
      'hk1.example.com': ['10.0.0.1'],
      'www.unrelated.com': ['10.0.0.3'],
    },
    proxies: [
      // --- 香港 ---
      { name: '🇭🇰 香港 01 | 中转', type: 'vmess', server: 'hk1.example.com', port: 443, uuid: 'x', alterId: 0 },
      { name: 'HK 02 - 香港', type: 'trojan', server: '1.2.3.4', port: 443, password: 'x' },
      { name: 'hongkong-03', type: 'ss', server: 'hk3.example.com', port: 8388, cipher: 'aes-256-gcm', password: 'x' },
      // --- 日本 ---
      {
        name: '🇯🇵 日本 01 | 优化线路',
        type: 'ss',
        server: 'jp1.example.com',
        port: 443,
        cipher: 'aes-128-gcm',
        password: 'x',
      },
      { name: 'JAPAN-02', type: 'vmess', server: '1.2.3.5', port: 443, uuid: 'y', alterId: 0 },
      // --- 美国 ---
      {
        name: '🇺🇸 美国 01 | 解锁',
        type: 'ss',
        server: 'us1.example.com',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
      },
      { name: 'US-LosAngeles-02', type: 'trojan', server: '1.2.3.6', port: 443, password: 'x' },
      // --- 新加坡 ---
      {
        name: 'SG 01 | 新加坡',
        type: 'ss',
        server: 'sg1.example.com',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
      },
      // --- 台湾 ---
      { name: '🇹🇼 台湾 01', type: 'vmess', server: 'tw1.example.com', port: 443, uuid: 'z', alterId: 0 },
      // --- 低倍率节点 ---
      { name: '日本 0.3x 流量', type: 'ss', server: '1.2.3.7', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '0.5倍 香港', type: 'ss', server: '1.2.3.8', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      // --- 高倍率节点 ---
      { name: '香港 2x 速率', type: 'ss', server: '1.2.3.9', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: 'US*3 高倍率', type: 'ss', server: '1.2.3.10', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      // --- 非地区 / 信息节点（应被过滤）---
      { name: '官方网站', type: 'ss', server: '2.2.2.1', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '剩余流量', type: 'ss', server: '2.2.2.2', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '节点到期 2026-08-01', type: 'ss', server: '2.2.2.3', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      // --- 内核内置类型（应被过滤）---
      { name: 'DIRECT', type: 'direct' },
      { name: 'REJECT', type: 'reject' },
      // --- rematch 类型（非内置类型，脚本显式过滤）---
      { name: 'REMATCH', type: 'rematch' },
      // --- dialer-proxy 引用：目标未改名 ---
      {
        name: '🇭🇰 香港 04',
        type: 'ss',
        server: 'hk4.example.com',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
        'dialer-proxy': '🇭🇰 香港 01 | 中转',
      },
      {
        name: '🇺🇸 美国 03',
        type: 'ss',
        server: 'us3.example.com',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
        'dialer-proxy': '🇺🇸 美国 01 | 解锁',
      },
      // --- dialer-proxy 引用：目标被重命名 ---
      { name: '日本大阪', type: 'ss', server: 'jp2.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      {
        name: '🇯🇵 东京',
        type: 'ss',
        server: 'jp3.example.com',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
        'dialer-proxy': '日本大阪',
      },
      // --- dialer-proxy 引用：目标被过滤移除 ---
      {
        name: '测试节点A',
        type: 'ss',
        server: '1.2.3.11',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
        'dialer-proxy': '剩余流量',
      },
    ],
  };
}

/** 精简订阅：用于配置选项开关测试 */
function minimalSubscription() {
  return {
    proxies: [
      { name: '🇭🇰 香港 A', type: 'ss', server: 'a.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '日本 B', type: 'ss', server: 'b.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '美国 C', type: 'vmess', server: 'c.example.com', port: 443, uuid: 'x', alterId: 0 },
      { name: '日本 2x 高倍率', type: 'ss', server: 'd.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '官网公告', type: 'ss', server: 'e.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
    ],
  };
}

/** 空节点列表 */
function emptySubscription() {
  return { proxies: [] };
}

/** 全部为会被过滤的节点（信息节点 + rematch / dns 类型），开启过滤时会全部被剔除 */
function allFilteredSubscription() {
  return {
    proxies: [
      { name: '官方网站', type: 'ss', server: '2.2.2.1', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '剩余流量', type: 'ss', server: '2.2.2.2', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: 'REMATCH', type: 'rematch' },
      { name: 'DNS', type: 'dns' },
    ],
  };
}

/** 机场 hosts 映射场景：节点域名在 hosts 中映射到实际域名，fake-ip-filter 按实际域名书写 */
function hostsMappedSubscription() {
  return {
    dns: {
      listen: '198.18.0.1:53',
      'proxy-server-nameserver': ['198.18.0.1:53'],
      'fake-ip-filter': ['+.example-apt.com', '+.unrelated-filter.com'],
    },
    hosts: {
      'node-a1b2c3.example-node.biz': 'node-a1b2c3.example-apt.com',
      'www.unrelated.com': '10.0.0.9',
    },
    proxies: [
      { name: '🇭🇰 香港 A', type: 'ss', server: 'hk1.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      {
        name: '🇺🇸 美国 B',
        type: 'vmess',
        server: 'node-a1b2c3.example-node.biz',
        port: 443,
        uuid: 'x',
        alterId: 0,
      },
    ],
  };
}

/**
 * 节点域名由本地 listen 监听解析的场景：proxy-server-nameserver 非空（公共 DNS），
 * 但 proxy-server-nameserver-policy 中的节点域名条目均指向本地 listen。
 * 期望：命中改写条件 3（policy 条目仅 1 条 DNS 且指向本地监听）→ 触发全量改写；
 * 指向本地 listen 的 policy 条目整条丢弃，无私有 DNS 可补时 policy 整体不输出。
 */
function localListenPolicySubscription() {
  return {
    dns: {
      listen: '127.0.0.1:7874',
      nameserver: ['https://223.5.5.5/dns-query'],
      'proxy-server-nameserver': ['https://223.5.5.5/dns-query'],
      'proxy-server-nameserver-policy': {
        // 字符串写法
        'sg.example.com': 'udp://127.0.0.1:7874',
        // 单元素数组写法（长度仍为 1）
        'jp.example.com': ['udp://127.0.0.1:7874'],
        // 无 hosts 映射的节点域名：条目同样被丢弃，改写后无私有 DNS 可补
        'hk.example.com': 'udp://127.0.0.1:7874',
      },
      'fake-ip-filter': ['sg.example.com', 'jp.example.com', '+.cdn-example.com'],
    },
    hosts: {
      'sg.example.com': 'sg-cdn.cdn-example.com',
      'jp.example.com': '10.0.0.2',
      'us.example.com': 'us-cdn.example.xyz',
    },
    proxies: [
      { name: '🇸🇬 新加坡 01', type: 'ss', server: 'sg.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '🇯🇵 日本 01', type: 'ss', server: 'jp.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '🇭🇰 香港 01', type: 'ss', server: 'hk.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      // 不在 proxy-server-nameserver-policy 中：policy 不参与改写判定
      { name: '🇺🇸 美国 01', type: 'ss', server: 'us.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
    ],
  };
}

/**
 * 私有节点域名 + hosts 映射场景（取自真实订阅）：
 * 节点域名经 proxy-server-nameserver-policy 指向本地 listen 监听，hosts 把节点域名映射为
 * 国内 CDN 域名或固定 IP；proxy-server-nameserver 为公共 DNS，改写由条件 3（policy 条目指向
 * 本地 listen）触发，改写后原域名不再命中节点域名，策略整体不输出。
 */
function nowhereBackendSubscription() {
  return {
    dns: {
      enable: true,
      listen: '127.0.0.1:7874',
      nameserver: ['https://223.5.5.5/dns-query'],
      'proxy-server-nameserver': ['https://223.5.5.5/dns-query'],
      'proxy-server-nameserver-policy': {
        'sg-aws-stable.private.nowhere-backend.xyz': 'udp://127.0.0.1:7874',
        'jp-aws-stable.private.nowhere-backend.xyz': 'udp://127.0.0.1:7874',
      },
      'fake-ip-filter': [
        'aws-sg-apccd.domestic.nowhere-backend.xyz',
        'cdn-jp-hccc.domestic.nowhere-backend.xyz',
        'sg-aws-stable.private.nowhere-backend.xyz',
        'jp-aws-stable.private.nowhere-backend.xyz',
        'hk-sakura.private.nowhere-backend.xyz',
        '*.lan',
      ],
    },
    hosts: {
      'hk-sakura.private.nowhere-backend.xyz': '152.175.13.8',
      'sg-aws-stable.private.nowhere-backend.xyz': 'aws-sg-apccd.domestic.nowhere-backend.xyz',
      'jp-aws-stable.private.nowhere-backend.xyz': 'cdn-jp-hccc.domestic.nowhere-backend.xyz',
      'us-free.private.nowhere-backend.xyz': 'us-cdn.domestic.nowhere-backend.xyz',
    },
    proxies: [
      {
        name: '🇸🇬 SG-FAKE',
        type: 'ss',
        server: 'sg-aws-stable.private.nowhere-backend.xyz',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
      },
      {
        name: '🇯🇵 JP-FAKE',
        type: 'ss',
        server: 'jp-aws-stable.private.nowhere-backend.xyz',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
      },
      {
        name: '🇭🇰 HK-SAKURA',
        type: 'ss',
        server: 'hk-sakura.private.nowhere-backend.xyz',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
      },
      {
        name: '🇺🇸 US-FREE',
        type: 'ss',
        server: 'us-free.private.nowhere-backend.xyz',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
      },
    ],
  };
}

/**
 * 逐字符插入零宽空格 U+200B，模拟部分机场对节点名的处理
 *
 * @param {string} name 原始节点名称
 */
function withInvisibleChars(name) {
  return name.split('').join('\u200B');
}

/**
 * 节点名含零宽/不可见字符的场景。
 * 期望：匹配与输出前均剥离不可见字符，地区识别、信息节点过滤都应正常，
 * 输出的节点名不再含不可见字符（仅额外补国旗），dialer-proxy 引用同步为剥离后的名字。
 */
function invisibleCharsSubscription() {
  const zw = withInvisibleChars;
  return {
    proxies: [
      { name: zw('HK 01'), type: 'ss', server: 'hk.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      // 谚文填充符（另一族不可见字符）
      {
        name: '\u3164SG\uFFA0 03',
        type: 'ss',
        server: 'sg.example.com',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
      },
      // 信息节点：夹了零宽字符也应被排除
      {
        name: zw('官网公告'),
        type: 'ss',
        server: 'notice.example.com',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
      },
      {
        name: zw('US 04'),
        type: 'ss',
        server: 'us.example.com',
        port: 443,
        cipher: 'aes-256-gcm',
        password: 'x',
        'dialer-proxy': zw('HK 01'),
      },
    ],
  };
}

/** 家宽（住宅/原生 IP）节点场景：用于验证家宽过滤器与家宽节点策略组 */
function homeBroadbandSubscription() {
  return {
    proxies: [
      { name: '🇭🇰 香港 家宽 01', type: 'ss', server: 'a.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '日本 住宅 IP 02', type: 'ss', server: 'b.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '家宽专线 03', type: 'ss', server: 'c.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '🇺🇸 美国 ISP 04', type: 'ss', server: 'd.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '原生IP 香港 05', type: 'ss', server: 'e.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
      { name: '🇸🇬 新加坡 06', type: 'ss', server: 'f.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
    ],
  };
}

/** Test/dns_test.yaml 中的七组 DNS 与 hosts 覆写场景（仅保留测试所需字段） */
function dnsHostsTestSubscriptions() {
  const proxies = () => [
    { name: 'node_1', server: 'fake.example_1.com' },
    { name: 'node_2', server: 'fake.example_2.com' },
    { name: 'node_3', server: 'fake.example_3.com' },
  ];

  const baseDns = () => ({
    enable: true,
    'use-hosts': true,
    listen: '127.0.0.1:7846',
    'default-nameserver': ['223.5.5.5'],
  });

  const hostsAllDomain = () => ({
    'fake.example_1.com': 'real.example_1.com',
    'fake.example_2.com': 'real.example_2.com',
    'fake.example_3.com': 'real.example_3.com',
  });

  return {
    // 测试一：存在私有DNS且无本地回环
    case1: {
      dns: {
        ...baseDns(),
        nameserver: ['223.5.5.5'],
        'proxy-server-nameserver': [
          'https://private.example_1.com/dns-query',
          'https://private.example_2.com/dns-query',
        ],
      },
      proxies: proxies(),
    },
    // 测试二：存在本地回环且hosts映射节点域名（含映射为 IP）
    case2: {
      dns: {
        ...baseDns(),
        nameserver: ['223.5.5.5'],
        'proxy-server-nameserver': ['udp://127.0.0.1:7846'],
      },
      hosts: {
        'fake.example_1.com': 'real.example_1.com',
        'fake.example_2.com': 'real.example_2.com',
        'fake.example_3.com': '1.2.3.4',
      },
      proxies: proxies(),
    },
    // 测试三：存在本地回环且hosts映射节点域名，并且存在私有DNS
    case3: {
      dns: {
        ...baseDns(),
        nameserver: ['223.5.5.5', 'https://private.example_1.com/dns-query', 'https://private.example_2.com/dns-query'],
        'proxy-server-nameserver': ['udp://127.0.0.1:7846'],
      },
      hosts: hostsAllDomain(),
      proxies: proxies(),
    },
    // 测试四：proxy-server-nameserver-policy存在本地回环且hosts映射节点域名，且存在指向私有DNS的策略
    case4: {
      dns: {
        ...baseDns(),
        nameserver: ['223.5.5.5'],
        'proxy-server-nameserver': ['223.5.5.5'],
        'proxy-server-nameserver-policy': {
          'fake.example_1.com': ['udp://127.0.0.1:7846'],
          'fake.example_2.com': ['https://private.example_1.com/dns-query', 'https://private.example_2.com/dns-query'],
        },
      },
      hosts: { 'fake.example_1.com': 'real.example_1.com' },
      proxies: proxies(),
    },
    // 测试五：proxy-server-nameserver-policy和proxy-server-nameserver都存在本地回环且hosts映射节点域名，且存在私有DNS
    case5: {
      dns: {
        ...baseDns(),
        nameserver: ['https://private.example_1.com/dns-query', 'https://private.example_2.com/dns-query'],
        'proxy-server-nameserver': ['udp://127.0.0.1:7846'],
        'proxy-server-nameserver-policy': {
          'fake.example_1.com': ['udp://127.0.0.1:7846'],
        },
      },
      hosts: hostsAllDomain(),
      proxies: proxies(),
    },
    // 测试六：节点域名策略部分节点指向本地回环且hosts映射节点域名，节点域名解析器和域名解析器都存在私有DNS
    case6: {
      dns: {
        ...baseDns(),
        nameserver: ['https://private.example_2.com/dns-query'],
        'proxy-server-nameserver': ['https://private.example_1.com/dns-query'],
        'proxy-server-nameserver-policy': {
          'fake.example_1.com': ['udp://127.0.0.1:7846'],
        },
      },
      hosts: { 'fake.example_1.com': 'real.example_1.com' },
      proxies: proxies(),
    },
    // 测试七：仅存在hosts映射
    case7: {
      dns: {
        ...baseDns(),
        nameserver: ['223.5.5.5'],
      },
      hosts: {
        'fake.example_1.com': 'real.example_1.com',
        'fake.example_2.com': 'real.example_2.com',
        'fake.example_3.com': '1.2.3.4',
      },
      proxies: proxies(),
    },
  };
}

module.exports = {
  typicalSubscription,
  minimalSubscription,
  emptySubscription,
  allFilteredSubscription,
  hostsMappedSubscription,
  localListenPolicySubscription,
  nowhereBackendSubscription,
  invisibleCharsSubscription,
  homeBroadbandSubscription,
  dnsHostsTestSubscriptions,
  withInvisibleChars,
};
