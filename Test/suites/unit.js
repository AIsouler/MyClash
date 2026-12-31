'use strict';

const { withOptions } = require('../lib/options');

/**
 * 纯函数单元测试，四个脚本共用。
 * 覆盖：matchDomainPattern / getMatchedNodeGroups / toMatchableName / normalizeProxyName /
 *      buildCustomGroup / fixDialerProxy / applyHostsToProxies / stripDnsSuffix / isIpAddress /
 *      isLoopbackHost / shouldFilterDns / simplifyDomainPolicy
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
  h.test('夹零宽字符剥离后不影响倍率匹配', () => {
    const n = matched(api.toMatchableName('\u200B日本\u200B 0.3\u200Bx 流量'));
    h.assert(n.includes('低倍率节点'), '应识别为低倍率节点');
    h.assert(n.includes('日本'));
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
  h.test('保留 ZWJ / ZWNJ（emoji 组合与连字语义）', () =>
    h.assertEqual(api.toMatchableName('H\u200CK\u200DJ'), 'H\u200CK\u200DJ'),
  );
  h.test('保留变体选择符（emoji 呈现语义）', () => h.assertEqual(api.toMatchableName('❤\uFE0F HK'), '❤\uFE0F HK'));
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
  h.test('剥离不可见字符后折叠空格', () =>
    h.assertEqual(api.normalizeProxyName({ name: '\u200B日本\u200B  大阪\u3164' }).name, '🇯🇵 日本 大阪'),
  );
  h.test('仅含零宽/不可见字符时保留原名兜底', () =>
    h.assertEqual(api.normalizeProxyName({ name: '\u200B\uFEFF' }).name, '\u200B\uFEFF'),
  );
  h.test('仅含国旗 → 只保留国旗，不留尾随空格', () => {
    h.assertEqual(api.normalizeProxyName({ name: '🇭🇰' }).name, '🇭🇰');
    h.assertEqual(api.normalizeProxyName({ name: '🇭🇰  ' }).name, '🇭🇰');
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
  h.test('未启用链式代理：不添加 dialer-proxy', () => {
    const r = api.buildCustomGroup([], custom('自建独享'));
    h.assert(!('dialer-proxy' in r.customProxies[0]), '未启用链式代理时不应添加 dialer-proxy');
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
  h.test('未启用链式代理：移除自定义节点的 dialer-proxy 参数', () => {
    const r = api.buildCustomGroup(
      [mkCustomProxy('🇭🇰 香港 01')],
      [
        { ...mkCustomProxy('自建-落地'), 'dialer-proxy': '香港 01' },
        { ...mkCustomProxy('自建-备用'), 'dialer-proxy': '不存在的目标' },
        mkCustomProxy('自建-无引用'),
      ],
    );
    h.assert(!('dialer-proxy' in r.customProxies[0]), '应移除 dialer-proxy');
    h.assert(!('dialer-proxy' in r.customProxies[1]), '应移除无法解析的 dialer-proxy');
    h.assert(!('dialer-proxy' in r.customProxies[2]), '原本无 dialer-proxy 不受影响');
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
  h.test('目标首尾带空白 → 按 trim 后解析并写回解析结果', () => {
    h.assertEqual(api.fixDialerProxy({ name: 'x', 'dialer-proxy': ' 旧名 ' }, ...fixArgs)['dialer-proxy'], '新名');
    h.assertEqual(api.fixDialerProxy({ name: 'x', 'dialer-proxy': ' 存活名 ' }, ...fixArgs)['dialer-proxy'], '存活名');
  });
  h.test('引用自身 → 移除引用', () => {
    h.assert(!('dialer-proxy' in api.fixDialerProxy({ name: '新名', 'dialer-proxy': '新名' }, ...fixArgs)));
    h.assert(!('dialer-proxy' in api.fixDialerProxy({ name: '新名', 'dialer-proxy': ' 新名 ' }, ...fixArgs)));
  });
  h.test('引用经改名后指向自身 → 移除引用', () => {
    const out = api.fixDialerProxy({ name: '新名', 'dialer-proxy': '旧名' }, ...fixArgs);
    h.assert(!('dialer-proxy' in out), '改名后自引用应被移除');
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
  h.test('两段域名策略 → 原样保留，不能在压缩时丢失', () =>
    h.assertDeep(
      api.simplifyDomainPolicy({
        'example.com': 'https://dns.example/dns-query',
      }),
      { 'example.com': 'https://dns.example/dns-query' },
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
  h.test('同一公共后缀下的不同注册域（foo.com.cn / bar.com.cn）不合并', () =>
    h.assertDeep(
      api.simplifyDomainPolicy({
        'a.foo.com.cn': 'https://dns.example/dns-query',
        'b.bar.com.cn': 'https://dns.example/dns-query',
      }),
      {
        'a.foo.com.cn': 'https://dns.example/dns-query',
        'b.bar.com.cn': 'https://dns.example/dns-query',
      },
    ),
  );
  h.test('同后缀下 DNS 不一致 → 不合并，保留精确规则', () =>
    h.assertDeep(
      api.simplifyDomainPolicy({
        'a.foo.com.cn': 'https://dns-a.example/dns-query',
        'b.foo.com.cn': 'https://dns-a.example/dns-query',
        'c.foo.com.cn': 'https://dns-b.example/dns-query',
      }),
      {
        'a.foo.com.cn': 'https://dns-a.example/dns-query',
        'b.foo.com.cn': 'https://dns-a.example/dns-query',
        'c.foo.com.cn': 'https://dns-b.example/dns-query',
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
