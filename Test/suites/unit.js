'use strict';

const { withOptions } = require('../lib/options');

/**
 * 纯函数单元测试，四个脚本共用。
 * 覆盖：matchDomainPattern / getMatchedNodeGroups / toMatchableName / normalizeProxyName /
 *      getProxyFingerprint / createFunctionalGroupConfig / buildCustomGroup / fixDialerProxy /
 *      applyHostsToProxies / stripDnsSuffix /
 *      isIpAddress / isLoopbackHost / shouldFilterDns / simplifyDomainPolicy
 *
 * @param {object} h 测试执行器（Harness 实例）
 * @param {object} api 已加载脚本导出的符号集合
 */
function runUnitTests(h, api) {
  h.section('单元测试 · matchDomainPattern（域名规则匹配）');
  const d = new Set(['example.com', 'sub.example.com', 'a.b.example.com', 'other.org']);
  h.test('域名规则匹配：精确/前缀/通配与大小写', () => {
    const cases = [
      { pattern: 'example.com', expected: true },
      { pattern: 'nothere.com', expected: false },
      { pattern: 'EXAMPLE.COM', domains: new Set(['example.com']), expected: true },
      { pattern: '+.example.com', expected: true },
      { pattern: '+.nonexist.com', expected: false },
      { pattern: '.example.com', expected: true },
      { pattern: '.other.org', expected: false },
      { pattern: '*.example.com', expected: true },
      { pattern: '*.example.com', domains: new Set(['a.b.example.com']), expected: false },
      { pattern: 'a.*.com', domains: new Set(['a.b.com', 'a.example.com']), expected: true },
    ];
    for (const c of cases) {
      h.assertEqual(api.matchDomainPattern(c.pattern, c.domains || d), c.expected, `${c.pattern} 匹配结果`);
    }
  });

  h.section('单元测试 · getMatchedNodeGroups（地区匹配）');
  const matched = (name) => api.getMatchedNodeGroups(name).map((r) => r.name);
  h.test('地区关键词识别：香港/日本/美国/新加坡/台湾', () => {
    const cases = [
      ['🇭🇰 香港 01', '香港'],
      ['hongkong-03', '香港'],
      ['JAPAN-02', '日本'],
      ['US-LosAngeles-02', '美国'],
      ['SG 01 | 新加坡', '新加坡'],
      ['🇹🇼 台湾 01', '台湾'],
    ];
    for (const [name, region] of cases) {
      h.assert(matched(name).includes(region), `${name} 应识别为 ${region}`);
    }
  });
  h.test('日本 0.3x 流量 → 低倍率节点 + 日本', () => {
    const n = matched('日本 0.3x 流量');
    h.assert(n.includes('低倍率节点'));
    h.assert(n.includes('日本'));
  });
  h.test('香港 2x 速率 → 高倍率节点 + 香港', () => {
    const n = matched('香港 2x 速率');
    h.assert(n.includes('高倍率节点'));
    h.assert(n.includes('香港'));
  });
  h.test('无地区关键词 → 空结果', () => h.assertEqual(matched('随便测试名称').length, 0));
  h.test('国家代码统一为 2 位 + 可选第 3 位字母', () => {
    const cases = [
      ['HK', 'HKG', '香港'],
      ['JP', 'JPN', '日本'],
      ['US', 'USA', '美国'],
      ['SG', 'SGP', '新加坡'],
      ['TW', 'TWN', '台湾'],
    ];
    for (const [short, long, region] of cases) {
      for (const code of [short, long]) {
        h.assert(matched(`${code} 01`).includes(region), `${code} 应识别为 ${region}`);
        h.assert(!matched(`${code}X 01`).includes(region), `${code}X 不应识别为 ${region}`);
      }
    }
  });
  h.test('扩展地区国家代码：韩国特例与英/法/德/加/澳/俄/印/马 2 位与 3 位', () => {
    const cases = [
      ['KR', 'KOR', '韩国'],
      ['UK', 'GB', '英国'],
      ['GBR', null, '英国'],
      ['FR', 'FRA', '法国'],
      ['DE', null, '德国'],
      ['DEU', null, '德国'],
      ['CA', 'CAN', '加拿大'],
      ['AU', 'AUS', '澳大利亚'],
      ['RU', 'RUS', '俄罗斯'],
      ['IN', 'IND', '印度'],
      ['MY', 'MYS', '马来西亚'],
    ];
    const available = new Set(api.nodeGroupConfigs.filter((g) => g.type === 'region').map((g) => g.name));
    for (const [short, long, region] of cases) {
      if (!available.has(region)) continue;
      for (const code of [short, long].filter(Boolean)) {
        h.assert(matched(`${code} 01`).includes(region), `${code} 应识别为 ${region}`);
      }
    }
  });
  h.test('英国 GB 不误匹配流量单位（数字后的 GB/GBR）', () => {
    const available = new Set(api.nodeGroupConfigs.filter((g) => g.type === 'region').map((g) => g.name));
    if (!available.has('英国')) return;
    for (const name of ['100GB 流量', '100 GB 流量', '100   GB 流量', '100\u3000GB 流量', '1.5  GB', '500 gb 剩余']) {
      h.assert(!matched(name).includes('英国'), `${name} 不应识别为英国`);
    }
    for (const name of ['GB 01', 'GB-01', 'GB01', 'GBR 01', 'IPLC GB 02', '专线   GB 03']) {
      h.assert(matched(name).includes('英国'), `${name} 应识别为英国`);
    }
  });
  h.test('家宽/住宅/原生IP/家庭宽带/ISP/RES → 家宽节点', () => {
    for (const name of ['家宽 01', '住宅 IP', '原生IP 香港', '家庭宽带', '美国 ISP', 'HK-RES']) {
      h.assert(matched(name).includes('家宽节点'), `${name} 应识别为家宽节点`);
    }
  });
  h.test('家宽 + 地区 → 同时命中地区与家宽节点', () => {
    h.assert(matched('🇭🇰 香港 家宽').includes('香港'));
    h.assert(matched('🇭🇰 香港 家宽').includes('家宽节点'));
  });
  h.test('非家宽名称不误判', () => {
    h.assert(!matched('美国 01').includes('家宽节点'));
    h.assert(!matched('🇸🇬 新加坡 06').includes('家宽节点'));
  });
  h.test('“下载”不再作为低倍率关键词', () => {
    h.assert(!matched('游戏下载 3x').includes('低倍率节点'), '下载 3x 不应判为低倍率');
    h.assert(matched('游戏下载 3x').includes('高倍率节点'), '下载 3x 仍应判为高倍率');
    h.assert(!matched('游戏下载').includes('低倍率节点'), '仅含下载不应判为低倍率');
  });

  h.section('单元测试 · toMatchableName（零宽/不可见字符剥离）');
  h.test('剥离零宽/不可见字符', () => h.assertEqual(api.toMatchableName('H\u200BK\u200B \u200B0\u200B1'), 'HK 01'));
  h.test('剥离双向控制符 / 隐形运算符 / 隔离符', () =>
    h.assertEqual(api.toMatchableName('H\u202AK\u2060\u2063\u2066J\u2069P\u00AD \u180E01'), 'HKJP 01'),
  );
  h.test('剥离谚文填充符与 BOM', () =>
    h.assertEqual(api.toMatchableName('\uFEFF\u3164HK\uFFA0 \u115F0\u11601'), 'HK 01'),
  );
  h.test('剥离其他 Unicode 默认可忽略字符', () =>
    h.assertEqual(api.toMatchableName('H\u034F\u061CK\u180B \u2065J\uFFF0P 01'), 'HK JP 01'),
  );
  h.test('保留 ZWJ / ZWNJ（emoji 组合与连字语义）', () =>
    h.assertEqual(api.toMatchableName('H\u200CK\u200DJ'), 'H\u200CK\u200DJ'),
  );
  h.test('保留变体选择符（emoji 呈现语义）', () => {
    h.assertEqual(api.toMatchableName('❤\uFE0F HK'), '❤\uFE0F HK');
    h.assertEqual(api.toMatchableName('A\u{E0100}B'), 'A\u{E0100}B');
  });
  h.test('保留标签字符（地区旗帜 emoji 标签序列）', () => {
    const england = '🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}';
    h.assertEqual(api.toMatchableName(england), england);
  });
  h.test('正常名称与中文国旗保持不变', () => {
    h.assertEqual(api.toMatchableName('🇭🇰 香港 01'), '🇭🇰 香港 01');
    h.assertEqual(api.toMatchableName('HK 01'), 'HK 01');
  });

  h.section('单元测试 · normalizeProxyName（节点名标准化）');
  h.test('无国旗自动补地区国旗', () => h.assertEqual(api.normalizeProxyName({ name: 'HK 01' }).name, '🇭🇰 HK 01'));
  h.test('已有国旗保持不变', () => h.assertEqual(api.normalizeProxyName({ name: '🇭🇰 香港 01' }).name, '🇭🇰 香港 01'));
  h.test('多余空格被折叠', () => h.assertEqual(api.normalizeProxyName({ name: '日本  大阪' }).name, '🇯🇵 日本 大阪'));
  h.test('无法识别地区保持原名', () => h.assertEqual(api.normalizeProxyName({ name: '随机' }).name, '随机'));
  h.test('剥离零宽/不可见字符后再补国旗', () =>
    h.assertEqual(api.normalizeProxyName({ name: 'H\u200BK\u200B \u200B0\u200B1' }).name, '🇭🇰 HK 01'),
  );
  h.test('仅含零宽/不可见字符时保留原名兜底', () =>
    h.assertEqual(api.normalizeProxyName({ name: '\u200B\uFEFF' }).name, '\u200B\uFEFF'),
  );
  h.test('仅含国旗 → 只保留国旗，不留尾随空格', () => {
    h.assertEqual(api.normalizeProxyName({ name: '🇭🇰' }).name, '🇭🇰');
    h.assertEqual(api.normalizeProxyName({ name: '🇭🇰  ' }).name, '🇭🇰');
  });

  h.section('单元测试 · getProxyFingerprint（节点内容指纹）');
  h.test('忽略名称、递归忽略对象键顺序，相同内容生成相同指纹', () => {
    const first = {
      name: '节点 A',
      type: 'vmess',
      server: 'a.example.com',
      port: 443,
      'ws-opts': { path: '/path', headers: { Host: 'a.example.com' } },
      alpn: ['h2', 'http/1.1'],
    };
    const second = {
      alpn: ['h2', 'http/1.1'],
      'ws-opts': { headers: { Host: 'a.example.com' }, path: '/path' },
      port: 443,
      server: 'a.example.com',
      type: 'vmess',
      name: '节点 B',
    };
    h.assertEqual(api.getProxyFingerprint(first), api.getProxyFingerprint(second), '内容相同应生成相同指纹');
  });
  h.test('字段值或数组顺序不同生成不同指纹', () => {
    const base = { name: '节点 A', type: 'ss', server: 'a.example.com', port: 443, alpn: ['h2', 'http/1.1'] };
    h.assert(
      api.getProxyFingerprint(base) !== api.getProxyFingerprint({ ...base, server: 'b.example.com' }),
      'server 不同应生成不同指纹',
    );
    h.assert(
      api.getProxyFingerprint(base) !== api.getProxyFingerprint({ ...base, alpn: ['http/1.1', 'h2'] }),
      '数组顺序不同应生成不同指纹',
    );
  });

  h.section('单元测试 · createFunctionalGroupConfig（分流策略组配置工厂）');
  h.test('仅补全样板：默认 provider、RULE-SET 规则与图标', () => {
    const group = api.createFunctionalGroupConfig('Demo', {
      ruleSetName: 'demo',
      remoteFile: 'category-demo',
      ipRuleSetName: 'demoip',
      icon: 'Demo',
      direct: true,
      defaultSelected: ['美国', '台湾'],
    });
    h.assertEqual(group.name, 'Demo');
    h.assertEqual(group.baseOption.type, 'select');
    h.assertEqual(group.icon.endsWith('/Demo.svg'), true, '图标应拼接前缀与后缀');
    h.assertEqual(group.direct, true);
    h.assert(!('reject' in group) && !('priority' in group), '未声明的开关不应输出');
    h.assertDeep(group.defaultSelected, ['美国', '台湾']);
    h.assertEqual(group.providers.demo.url.endsWith('/geosite/category-demo.mrs'), true, '远端文件按 remoteFile 生成');
    h.assertEqual(group.providers.demo.path, './ruleset/demo.mrs', '本地缓存名按 ruleSetName 生成');
    h.assertEqual(group.providers.demo.behavior, 'domain');
    h.assertEqual(group.providers.demo.format, 'mrs');
    h.assertEqual(group.providers.demoip_ip.url.endsWith('/geoip/demoip.mrs'), true);
    h.assertEqual(group.providers.demoip_ip.path, './ruleset/demoip_ip.mrs');
    h.assertEqual(group.providers.demoip_ip.behavior, 'ipcidr');
    if (api.Compatible_With_Bettbox) {
      h.assertEqual(group.providers.demo['path-in-bundle'], 'geo/geosite/category-demo.mrs');
      h.assertEqual(group.providers.demoip_ip['path-in-bundle'], 'geo/geoip/demoip.mrs');
    } else {
      h.assert(!('path-in-bundle' in group.providers.demo), 'Concord 版不应带 path-in-bundle');
      h.assert(!('path-in-bundle' in group.providers.demoip_ip), 'Concord 版不应带 path-in-bundle');
    }
    h.assertDeep(group.rules, ['RULE-SET,demo,Demo']);
    h.assertDeep(group.ipRules, ['RULE-SET,demoip_ip,Demo']);
  });
  h.test('额外规则排在默认 RULE-SET 规则之前', () => {
    const group = api.createFunctionalGroupConfig('Demo', {
      ruleSetName: 'demo',
      ipRuleSetName: 'demoip',
      icon: 'Demo',
      rules: ['DOMAIN,extra.example.com,Demo'],
      ipRules: ['IP-CIDR,10.0.0.0/8,Demo'],
    });
    h.assertDeep(group.rules, ['DOMAIN,extra.example.com,Demo', 'RULE-SET,demo,Demo']);
    h.assertDeep(group.ipRules, ['IP-CIDR,10.0.0.0/8,Demo', 'RULE-SET,demoip_ip,Demo']);
  });
  h.test('providers 追加额外规则集，同键整对象替换默认 provider', () => {
    const extraProvider = {
      type: 'http',
      format: 'mrs',
      interval: 3600,
      behavior: 'domain',
      url: 'https://rules.example.com/geosite/demo-extra.mrs',
      path: './ruleset/demo_extra.mrs',
    };
    const replaced = {
      type: 'http',
      format: 'mrs',
      interval: 7200,
      behavior: 'domain',
      url: 'https://rules.example.com/geosite/demo-alt.mrs',
      path: './ruleset/demo-alt.mrs',
    };
    const group = api.createFunctionalGroupConfig('Demo', {
      ruleSetName: 'demo',
      icon: 'Demo',
      providers: { demo_extra: extraProvider, demo: replaced },
      rules: ['RULE-SET,demo_extra,Demo'],
    });
    h.assertDeep(group.providers.demo_extra, extraProvider, '额外 provider 应原样并入');
    h.assertEqual(group.providers.demo.interval, 7200, '同键应整对象替换默认 provider');
    h.assertEqual(group.providers.demo.path, './ruleset/demo-alt.mrs');
    h.assert(!('path-in-bundle' in group.providers.demo), '同键替换不继承默认字段');
    h.assertDeep(group.rules, ['RULE-SET,demo_extra,Demo', 'RULE-SET,demo,Demo']);
  });
  h.test('未声明 ruleSetName 时仅输出显式传入的 providers 与规则', () => {
    const onlyProvider = { type: 'http', format: 'mrs', interval: 86400, behavior: 'ipcidr', url: 'u', path: 'p' };
    const group = api.createFunctionalGroupConfig('Custom', {
      icon: 'Custom',
      providers: { only_ip: onlyProvider },
      rules: ['RULE-SET,only_ip,Custom'],
    });
    h.assertDeep(group.providers, { only_ip: onlyProvider });
    h.assertDeep(group.rules, ['RULE-SET,only_ip,Custom']);
    h.assert(!('ipRules' in group), '无默认与额外 IP 规则时不输出 ipRules');
  });

  h.test('ipRemoteFile 仅覆盖 IP 远端文件名，本地键名仍按 ipRuleSetName 生成', () => {
    const group = api.createFunctionalGroupConfig('Demo', {
      ruleSetName: 'demo',
      ipRuleSetName: 'meta',
      ipRemoteFile: 'facebook-ip',
      icon: 'Demo',
    });
    const ipProvider = group.providers.meta_ip;
    h.assert(ipProvider, '键名应为 `${ipRuleSetName}_ip`');
    h.assert(ipProvider.url.endsWith('/geoip/facebook-ip.mrs'), '远端地址应按 ipRemoteFile 生成');
    h.assertEqual(ipProvider.path, './ruleset/meta_ip.mrs', '本地缓存名仍按 ipRuleSetName 生成');
    h.assertEqual(ipProvider.behavior, 'ipcidr');
    h.assert(!('facebook-ip_ip' in group.providers), '不应按远端文件名派生键名');
    if (api.Compatible_With_Bettbox) {
      h.assertEqual(ipProvider['path-in-bundle'], 'geo/geoip/facebook-ip.mrs', 'path-in-bundle 应按 ipRemoteFile 生成');
    } else {
      h.assert(!('path-in-bundle' in ipProvider), 'Concord 版不应带 path-in-bundle');
    }
    h.assertDeep(group.ipRules, ['RULE-SET,meta_ip,Demo']);
  });

  h.section('单元测试 · buildCustomGroup（自定义节点组）');
  const mkCustomProxy = (name) => ({
    name,
    type: 'ss',
    server: 'x.example.com',
    port: 443,
    cipher: 'aes-256-gcm',
    password: 'x',
  });
  const custom = (...names) => names.map(mkCustomProxy);
  h.test('未配置自定义节点 → 不生成自建节点组', () => {
    const r = api.buildCustomGroup([mkCustomProxy('🇭🇰 香港 01')], []);
    h.assert(!r.customNodeGroup, '不应生成自建节点组');
    h.assertEqual(r.customProxies.length, 0);
    h.assertEqual(r.customProxyNames.length, 0);
  });
  h.test('未与订阅节点重名 → 保持原名', () => {
    const r = api.buildCustomGroup([mkCustomProxy('🇭🇰 香港 01')], custom('自建独享'));
    h.assertDeep(r.customProxyNames, ['自建独享']);
  });
  h.test('前缀后仍重名 → 继续加前缀直至唯一（国旗在前且无多余空格）', () => {
    const r = api.buildCustomGroup([mkCustomProxy('🇭🇰 香港 01'), mkCustomProxy('🇭🇰 自建-香港 01')], custom('香港 01'));
    h.assertDeep(r.customProxyNames, ['🇭🇰 自建-自建-香港 01']);
  });
  h.test('链式代理启用但未配置自定义节点 → 抛错', () =>
    withOptions(api, { 链式代理: true }, () =>
      h.assertThrows(() => api.buildCustomGroup([], []), /启用失败，请在脚本中添加自定义节点后尝试/),
    ),
  );
  h.test('自定义节点缺少有效 name → 抛出明确错误', () => {
    for (const invalid of [{}, { name: '' }, { name: '   ' }, { name: 123 }]) {
      h.assertThrows(() => api.buildCustomGroup([], [invalid]), /自定义节点配置无效：第 1 个节点缺少有效的 name/);
    }
    h.assertThrows(
      () => api.buildCustomGroup([], [mkCustomProxy('自建-正常'), { name: '' }]),
      /自定义节点配置无效：第 2 个节点缺少有效的 name/,
    );
  });

  h.section('单元测试 · fixDialerProxy（dialer-proxy 引用修复）');
  const renameMap = new Map([['旧名', '新名']]);
  const normalizedProxyNames = new Set(['新名', '存活名']);
  const fixArgs = [renameMap, normalizedProxyNames];
  h.test('目标从未存在 → 移除引用', () =>
    h.assert(!('dialer-proxy' in api.fixDialerProxy({ 'dialer-proxy': '从未存在' }, ...fixArgs))),
  );
  h.test('无引用字段 → 原样返回', () => h.assertEqual(api.fixDialerProxy({ name: 'x' }, ...fixArgs).name, 'x'));
  h.test('引用为空值或空白 → 移除引用并保留其他字段', () => {
    for (const value of ['', '   ', null, 123]) {
      const out = api.fixDialerProxy({ name: 'x', 'dialer-proxy': value }, ...fixArgs);
      h.assert(!('dialer-proxy' in out), `dialer-proxy=${JSON.stringify(value)} 应被移除`);
      h.assertEqual(out.name, 'x');
    }
  });
  h.section('单元测试 · applyHostsToProxies（hosts 映射改写节点 server）');
  // 与 buildDnsAndHostsConfig 调用方式一致
  const apply = (proxies, hosts) => api.applyHostsToProxies(proxies, hosts);
  const mkProxy = (server) => ({ name: 'x', server });
  h.test('精确映射改写：字符串直接替换、数组取首个值', () => {
    h.assertEqual(apply([mkProxy('node.example.com')], { 'node.example.com': '1.2.3.4' })[0].server, '1.2.3.4');
    h.assertEqual(
      apply([mkProxy('node.example.com')], { 'node.example.com': ['1.2.3.4', '1.2.3.5'] })[0].server,
      '1.2.3.4',
    );
  });
  h.test('精确映射优先于通配映射', () => {
    const out = apply([mkProxy('hk1.example.com')], { '+.example.com': '9.9.9.9', 'hk1.example.com': '1.1.1.1' });
    h.assertEqual(out[0].server, '1.1.1.1');
  });
  h.test('链式映射逐级改写至最终目标', () => {
    const out = apply([mkProxy('a.example.com')], { 'a.example.com': 'b.example.com', 'b.example.com': '1.2.3.4' });
    h.assertEqual(out[0].server, '1.2.3.4');
  });
  h.test('链式映射中途无后继时仅单层改写', () => {
    const out = apply([mkProxy('a.example.com')], { 'a.example.com': 'b.example.com' });
    h.assertEqual(out[0].server, 'b.example.com');
  });
  h.test('回环映射防御性终止（内核会拒绝此类配置）', () => {
    const out = apply([mkProxy('a.example.com')], {
      'a.example.com': 'b.example.com',
      'b.example.com': 'a.example.com',
    });
    h.assert(['a.example.com', 'b.example.com'].includes(out[0].server), '回环映射不应死循环');
  });
  h.test('与节点无关的 hosts 条目不参与改写', () => {
    const out = apply([mkProxy('node.example.com')], { 'cdn.unrelated.com': '1.1.1.1', '+.other.com': '2.2.2.2' });
    h.assertEqual(out[0].server, 'node.example.com');
  });

  h.section('单元测试 · stripDnsSuffix（DNS # 策略组后缀处理）');
  h.test('无 # 后缀 → 原样返回', () =>
    h.assertEqual(api.stripDnsSuffix('https://dns.example.com/dns-query'), 'https://dns.example.com/dns-query'),
  );
  h.test('非 direct 开头后缀 → 剥离', () =>
    h.assertEqual(api.stripDnsSuffix('https://dns.example.com/dns-query#proxy'), 'https://dns.example.com/dns-query'),
  );
  h.test('#direct/直连 后缀 → 规范化为 #DIRECT（忽略大小写、含附加参数）', () => {
    for (const url of [
      'https://dns.example.com/dns-query#direct',
      'https://dns.example.com/dns-query#DIRECT',
      'https://dns.example.com/dns-query#direct&ecs=2.2.2.2',
      'https://dns.example.com/dns-query#直连',
    ]) {
      h.assertEqual(api.stripDnsSuffix(url), 'https://dns.example.com/dns-query#DIRECT');
    }
  });
  h.test('前缀为空（仅 # 后缀）→ 返回空串，不保留无效 DNS 条目', () => {
    for (const value of ['#DIRECT', '#direct', '#直连', '#proxy', '  #DIRECT  ']) {
      h.assertEqual(api.stripDnsSuffix(value), '');
    }
  });

  h.section('单元测试 · toNonEmptyList / normalizeDnsList（字段清洗与 DNS 归一化）');
  h.test('toNonEmptyList：统一为列表、剔除空白项并去除字符串首尾空白', () => {
    h.assertDeep(api.toNonEmptyList('  a  '), ['a']);
    h.assertDeep(api.toNonEmptyList(['  a  ', '   ', '', ' b ']), ['a', 'b']);
    h.assertDeep(api.toNonEmptyList(undefined), []);
  });
  h.test('normalizeDnsList：去除首尾空白、剥离 # 后缀并剔除空项', () => {
    h.assertDeep(api.normalizeDnsList(['  1.1.1.1  ', '  https://dns.example.com/dns-query  ', '  #DIRECT  ']), [
      '1.1.1.1',
      'https://dns.example.com/dns-query',
    ]);
    h.assertDeep(api.normalizeDnsList('  223.5.5.5  '), ['223.5.5.5']);
  });

  h.section('单元测试 · isIpAddress（IP 地址严格校验）');
  h.test('合法 IPv4 / IPv6 识别', () => {
    for (const value of [
      '1.2.3.4',
      '0.0.0.0',
      '255.255.255.255',
      '2001:db8::1',
      '::',
      '::1',
      '2001:db8::',
      '1:2:3:4:5:6:7:8',
      '[2001:db8::1]',
      'fe80::1%eth0',
      '::ffff:127.0.0.1',
      '::ffff:7f00:1',
      '1:2:3:4:5:6:1.2.3.4',
    ]) {
      h.assert(api.isIpAddress(value), `${value} 应识别为 IP`);
    }
  });
  h.test('非法或非 IP 字符串拒绝识别', () => {
    for (const value of [
      'example.com',
      'example.com:443',
      'http://example.com',
      '256.1.1.1',
      '1.2.3.999',
      '01.2.3.4',
      '1.2.3',
      '1.2.3.4.5',
      '1.2.3.4:53',
      '1:2:3:4:5:6:7',
      '1:2:3:4:5:6:7:8:9',
      '1::2::3',
      '1:2:3:4:5:6:7:8::',
      '::1:2:3:4:5:6:7:8',
      'gggg::1',
      '::1%',
      '::1%a%b',
      '::1%a b',
      '',
    ]) {
      h.assert(!api.isIpAddress(value), `${JSON.stringify(value)} 不应识别为 IP`);
    }
  });

  h.section('单元测试 · isLoopbackHost（回环地址识别，入参为解析归一化后的 host）');
  h.test('回环地址识别：localhost / 127.0.0.0/8 / ::1 / IPv4 映射', () => {
    for (const value of [
      'localhost',
      '127.0.0.1',
      '127.0.0.2',
      '127.255.255.255',
      '::1',
      '::ffff:127.0.0.1',
      '::ffff:127.0.0.2',
      '::ffff:127.255.255.255',
      '0:0:0:0:0:ffff:127.0.0.1',
      '0::ffff:127.0.0.1',
      '0:0::ffff:127.0.0.2',
      '0000:0000:0000:0000:0000:ffff:127.0.0.1',
      '::ffff:7f00:1',
      '::1%lo',
      '::ffff:127.0.0.1%lo',
    ]) {
      h.assert(api.isLoopbackHost(value), `${JSON.stringify(value)} 应识别为回环地址`);
    }
  });
  h.test('非回环或 mihomo 不支持的形式拒绝识别', () => {
    for (const value of [
      'example.com',
      'localhost.',
      'foo.localhost',
      'localhost.localdomain',
      '127.0.0.256',
      '127.0.0.01',
      '127.0.0',
      '127.0.0.1.1',
      '127.0.0.1:53',
      '127.0.0.1%lo',
      '128.0.0.1',
      '0.0.0.0',
      '::',
      '::2',
      '::1%',
      '::127.0.0.1',
      '::ffff:128.0.0.1',
      '::ffff:127.0.0.256',
      '::ffff:7f0:1',
      '::ffff:7f00:10000',
      '',
    ]) {
      h.assert(!api.isLoopbackHost(value), `${JSON.stringify(value)} 不应识别为回环地址`);
    }
  });

  h.section('单元测试 · shouldFilterDns（公共 DNS / 本地 DNS 过滤）');
  const noListen = { host: '', port: '' };
  const nonLoopbackListen = { host: '10.0.0.1', port: '7874' };
  h.test('system、常见公共 DNS、本地回环与本地监听判定为需过滤', () => {
    for (const value of [
      'system',
      'system://',
      '223.5.5.5',
      'https://dns.alidns.com/dns-query',
      'https://[2a09:0:0:0:0:0:0:0]/dns-query',
      'udp://127.0.0.1:5353',
      'udp://127.0.0.2:5353',
      'udp://[::1]:5353',
      'udp://[0:0:0:0:0:0:0:1]:5353',
      'udp://localhost:5353',
      'udp://[::ffff:127.0.0.1]:5353',
      'udp://[::ffff:7f00:1]:5353',
    ]) {
      h.assert(api.shouldFilterDns(value, noListen), `${JSON.stringify(value)} 应判定为需过滤`);
    }
    h.assert(api.shouldFilterDns('udp://10.0.0.1:7874', nonLoopbackListen), '与 listen host/port 一致的 DNS 应过滤');
  });
  h.test('空值、私有 DNS 与非匹配的本地监听地址不做过滤', () => {
    for (const value of [
      '',
      null,
      'https://private.example.org/alidns/dns-query',
      'https://private.example.org/dns-query?tag=doh.pub',
      'udp://10.0.0.1:5353',
    ]) {
      h.assert(!api.shouldFilterDns(value, nonLoopbackListen), `${JSON.stringify(value)} 不应判定为需过滤`);
    }
  });

  h.section('单元测试 · simplifyDomainPolicy（节点域名 DNS 策略压缩）');
  h.test('相同 DNS 的同一后缀子域 → 合并为 . 后缀规则', () =>
    h.assertDeep(
      api.simplifyDomainPolicy({
        'a.example.com': ['https://dns.example/dns-query'],
        'b.example.com': ['https://dns.example/dns-query'],
      }),
      { '.example.com': ['https://dns.example/dns-query'] },
    ),
  );
  h.test('. 后缀不覆盖后缀本身 → 两段域名仍需单独保留', () =>
    h.assertDeep(
      api.simplifyDomainPolicy({
        'example.com': 'https://dns.example/dns-query',
        'a.example.com': 'https://dns.example/dns-query',
        'b.example.com': 'https://dns.example/dns-query',
      }),
      {
        'example.com': 'https://dns.example/dns-query',
        '.example.com': 'https://dns.example/dns-query',
      },
    ),
  );
  h.test('DNS 不同或只有一个子域 → 保留精确规则', () =>
    h.assertDeep(
      api.simplifyDomainPolicy({
        'a.example.com': 'https://dns-a.example/dns-query',
        'b.example.com': 'https://dns-b.example/dns-query',
        'only.other.com': 'https://dns.example/dns-query',
      }),
      {
        'a.example.com': 'https://dns-a.example/dns-query',
        'b.example.com': 'https://dns-b.example/dns-query',
        'only.other.com': 'https://dns.example/dns-query',
      },
    ),
  );
  h.test('多级后缀（com.cn / co.jp）同 DNS 子域 → 按层级合并，不吞掉自身与其他注册域', () => {
    const dns = 'https://dns.example/dns-query';
    h.assertDeep(
      api.simplifyDomainPolicy({
        'foo.com.cn': dns,
        'a.foo.com.cn': dns,
        'b.foo.com.cn': dns,
        'c.bar.com.cn': dns,
        'x.foo.co.jp': dns,
        'y.foo.co.jp': dns,
      }),
      {
        'foo.com.cn': dns,
        '.foo.com.cn': dns,
        'c.bar.com.cn': dns,
        '.foo.co.jp': dns,
      },
    );
  });
  h.test('2 字母 ccTLD 的两段后缀（foo.io）不自动合并 → 保留精确规则', () =>
    h.assertDeep(
      api.simplifyDomainPolicy({
        'a.foo.io': 'https://dns.example/dns-query',
        'b.foo.io': 'https://dns.example/dns-query',
      }),
      {
        'a.foo.io': 'https://dns.example/dns-query',
        'b.foo.io': 'https://dns.example/dns-query',
      },
    ),
  );
  h.test('输入中的 . 规则原样保留，不被合并结果覆盖', () =>
    h.assertDeep(
      api.simplifyDomainPolicy({
        '.example.com': 'https://policy.example/dns-query',
        'a.example.com': 'https://dns.example/dns-query',
        'b.example.com': 'https://dns.example/dns-query',
      }),
      {
        '.example.com': 'https://policy.example/dns-query',
        'a.example.com': 'https://dns.example/dns-query',
        'b.example.com': 'https://dns.example/dns-query',
      },
    ),
  );
  h.test('输入中的 +. / * 规则原样保留', () =>
    h.assertDeep(
      api.simplifyDomainPolicy({
        '+.example.com': 'https://plus.example/dns-query',
        '*.example.org': 'https://star.example/dns-query',
      }),
      {
        '+.example.com': 'https://plus.example/dns-query',
        '*.example.org': 'https://star.example/dns-query',
      },
    ),
  );
  h.test('后缀本身与子域 DNS 不同 → apex 精确保留，子域仍可合并', () =>
    h.assertDeep(
      api.simplifyDomainPolicy({
        'example.com': 'https://apex.example/dns-query',
        'a.example.com': 'https://sub.example/dns-query',
        'b.example.com': 'https://sub.example/dns-query',
      }),
      {
        'example.com': 'https://apex.example/dns-query',
        '.example.com': 'https://sub.example/dns-query',
      },
    ),
  );
}

module.exports = { runUnitTests };
