'use strict';

const { withOptions } = require('../lib/options');

/**
 * 按名称查找策略组
 *
 * @param {object[]} groups 策略组列表
 * @param {string} name 策略组名称
 */
const groupByName = (groups, name) => groups.find((g) => g.name === name);

/**
 * 提取代理节点名称列表
 *
 * @param {object[]} proxies 代理节点列表
 */
const proxyNames = (proxies) => proxies.map((p) => p.name);

/**
 * 断言智能选择（smart）组的公共属性与成员
 *
 * @param {object} h 测试执行器（Harness 实例）
 * @param {object} smart 智能选择策略组
 * @param {string[]} expectedProxies 期望的成员列表
 * @param {string} [label='智能选择组'] 失败提示中的组名称
 */
function assertSmartGroup(h, smart, expectedProxies, label = '智能选择组') {
  h.assert(smart, `应生成${label}`);
  h.assertEqual(smart.type, 'smart', `${label}类型应为 smart`);
  h.assertEqual(smart.hidden, true, `${label}应隐藏`);
  h.assertEqual(smart.url, 'https://captive.apple.com', `${label}探测 URL 应与其他组一致`);
  h.assertEqual(smart.interval, 600, `${label} interval 应为 600`);
  h.assertEqual(smart.timeout, 5000, `${label} timeout 应为 5000`);
  h.assertEqual(smart['max-failed-times'], 3, `${label} max-failed-times 应为 3`);
  h.assertEqual(smart['empty-fallback'], 'REJECT', `${label} empty-fallback 应为 REJECT`);
  h.assertEqual(smart.tolerance, 30, `${label} tolerance 应为 30`);
  h.assertEqual(smart.lazy, true, `${label} lazy 应为 true`);
  h.assertEqual(smart['exclude-type'], 'direct', `${label}应排除 direct`);
  h.assertEqual(
    smart.icon,
    'https://fastly.jsdelivr.net/gh/AIsouler/MyClash@main/Icons/svg/Smart.svg',
    `${label}图标应为 Smart.svg`,
  );
  h.assertDeep(smart.proxies, expectedProxies, `${label}成员应符合预期`);
}

/**
 * 校验一次 main() 输出的结构不变量：策略组成员引用闭合、default-selected 合法、
 * 规则与 DNS 引用的规则集/目标存在，以及 rule-provider 元信息与内核契约一致。
 *
 * @param {object} h 测试执行器（Harness 实例）
 * @param {object} api 已加载脚本导出的符号集合（用于判断内核契约差异）
 * @param {object} out main() 产出的覆写配置
 * @param {string} label 场景标签（用于失败提示）
 */
function verifyOutputInvariants(h, api, out, label) {
  const proxyNameList = out.proxies.map((proxy) => proxy.name);
  const groupNameList = out['proxy-groups'].map((group) => group.name);
  const builtinTargets = ['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS'];
  const validTargets = new Set([...proxyNameList, ...groupNameList, ...builtinTargets]);

  h.assertEqual(new Set(proxyNameList).size, proxyNameList.length, `${label}｜节点名称不应重复`);
  h.assertEqual(new Set(groupNameList).size, groupNameList.length, `${label}｜策略组名称不应重复`);

  for (const group of out['proxy-groups']) {
    h.assert(Array.isArray(group.proxies), `${label}｜策略组「${group.name}」缺少 proxies 列表`);
    for (const member of group.proxies) {
      h.assert(validTargets.has(member), `${label}｜策略组「${group.name}」引用了不存在的成员「${member}」`);
    }
    if ('default-selected' in group) {
      h.assert(
        group.proxies.includes(group['default-selected']),
        `${label}｜策略组「${group.name}」的 default-selected「${group['default-selected']}」不在成员列表中`,
      );
    }
  }

  const providerNames = new Set(Object.keys(out['rule-providers'] || {}));
  for (const rule of out.rules) {
    for (const match of rule.matchAll(/RULE-SET,([^,()]+)/g)) {
      h.assert(providerNames.has(match[1]), `${label}｜规则「${rule}」引用了不存在的规则集「${match[1]}」`);
    }
    const ruleBody = rule.endsWith(',no-resolve') ? rule.slice(0, -',no-resolve'.length) : rule;
    const target = ruleBody.slice(ruleBody.lastIndexOf(',') + 1);
    h.assert(validTargets.has(target), `${label}｜规则「${rule}」引用了不存在的目标「${target}」`);
  }

  const dns = out.dns || {};
  for (const entry of dns['fake-ip-filter'] || []) {
    if (!entry.startsWith('rule-set:')) continue;
    const providerName = entry.slice('rule-set:'.length);
    h.assert(providerNames.has(providerName), `${label}｜fake-ip-filter 引用了不存在的规则集「${providerName}」`);
  }
  for (const [policyKey, policyValue] of Object.entries(dns['nameserver-policy'] || {})) {
    if (policyKey.startsWith('rule-set:')) {
      const providerName = policyKey.slice('rule-set:'.length);
      h.assert(providerNames.has(providerName), `${label}｜nameserver-policy 引用了不存在的规则集「${providerName}」`);
    }
    for (const item of Array.isArray(policyValue) ? policyValue : [policyValue]) {
      if (typeof item !== 'string') continue;
      const hashIndex = item.indexOf('#');
      if (hashIndex === -1) continue;
      const target = item.slice(hashIndex + 1);
      h.assert(validTargets.has(target), `${label}｜nameserver-policy 条目「${item}」引用了不存在的目标「${target}」`);
    }
  }

  for (const [name, provider] of Object.entries(out['rule-providers'] || {})) {
    h.assert(
      typeof provider.url === 'string' && provider.url.endsWith('.mrs'),
      `${label}｜规则集「${name}」url 应以 .mrs 结尾`,
    );
    h.assert(
      typeof provider.path === 'string' && provider.path.startsWith('./ruleset/') && provider.path.endsWith('.mrs'),
      `${label}｜规则集「${name}」path 应为 ./ruleset/*.mrs`,
    );
    h.assert(
      provider.behavior === 'domain' || provider.behavior === 'ipcidr',
      `${label}｜规则集「${name}」behavior 应为 domain 或 ipcidr`,
    );

    if (api.Compatible_With_Bettbox) {
      const bundlePath = provider['path-in-bundle'];
      const behaviorDir = provider.behavior === 'domain' ? 'geosite' : 'geoip';
      h.assert(typeof bundlePath === 'string', `${label}｜规则集「${name}」缺少 path-in-bundle`);
      h.assert(
        bundlePath.startsWith(`geo/${behaviorDir}/`),
        `${label}｜规则集「${name}」path-in-bundle「${bundlePath}」与 behavior「${provider.behavior}」不匹配`,
      );
      h.assert(
        provider.url.endsWith(`/${bundlePath.slice('geo/'.length)}`),
        `${label}｜规则集「${name}」url「${provider.url}」与 path-in-bundle「${bundlePath}」不对应`,
      );
    } else {
      h.assert(!('path-in-bundle' in provider), `${label}｜规则集「${name}」不应包含 path-in-bundle`);
    }
  }
}

/**
 * 集成测试：直接调用 main() 对模拟订阅进行覆写并断言输出。
 *
 * 同一套断言由所有脚本共用（mihomo 版 + concord 版），脚本本身只是数据条目。
 * 引擎/版本的固有差异（是否注册 Bettbox 图形化界面、是否含韩国地区组等）
 * 只决定「用例是否注册」，不写进断言内部，避免出现 concord 专属副本。
 *
 * @param {object} h 测试执行器（Harness 实例）
 * @param {object} api 已加载脚本导出的符号集合
 * @param {object} fx 测试订阅夹具集合
 * @param {Function} loadScript 加载指定脚本的辅助函数
 * @param {object} script lib/scripts.js 中的脚本条目（file / label / suites / meta）
 */
function runIntegrationTests(h, api, fx, loadScript, script) {
  const scriptFile = script.file;
  // ---------------- 节点过滤与标准化 ----------------
  h.section('集成测试 · 节点过滤与标准化');
  h.test('节点过滤与标准化：剔除无效节点、保留有效节点并补国旗', () => {
    const out = api.main(fx.typicalSubscription());
    const n = proxyNames(out.proxies);
    for (const bad of ['DIRECT', 'REJECT', 'REMATCH', '官方网站', '剩余流量', '节点到期 2026-08-01']) {
      h.assert(!n.includes(bad), `不应包含节点 ${bad}`);
    }
    h.assert(n.includes('🇭🇰 HK 02 - 香港'));
    h.assert(n.includes('🇯🇵 JAPAN-02'));
    h.assert(n.includes('🇸🇬 SG 01 | 新加坡'));
  });
  h.test('节点过滤：剔除 dns 类型节点', () => {
    const cfg = fx.minimalSubscription();
    cfg.proxies.push({ name: 'DNS', type: 'dns' });
    const out = api.main(cfg);
    const n = proxyNames(out.proxies);
    h.assert(!n.includes('DNS'), '不应包含 dns 类型节点');
    h.assert(n.includes('🇭🇰 香港 A'), '普通节点应保留');
    for (const g of out['proxy-groups']) {
      h.assert(!g.proxies.includes('DNS'), `策略组 ${g.name} 不应包含 dns 节点`);
    }
  });
  h.test('节点与策略组/内置目标重名 → 抛出明确错误', () => {
    const cfg = fx.typicalSubscription();
    cfg.proxies.push({
      name: '默认代理',
      type: 'ss',
      server: 'dup-group.example.com',
      port: 443,
      cipher: 'aes-256-gcm',
      password: 'x',
    });
    h.assertThrows(() => api.main(cfg), /节点或策略组名称冲突：.*默认代理/);

    const cfg2 = fx.typicalSubscription();
    cfg2.proxies.push({
      name: 'DIRECT',
      type: 'ss',
      server: 'dup-builtin.example.com',
      port: 443,
      cipher: 'aes-256-gcm',
      password: 'x',
    });
    h.assertThrows(() => api.main(cfg2), /节点或策略组名称冲突：.*DIRECT/);
  });
  // Concord 不支持 proxies 里的 type: tailscale（会被内核搁置），脚本主动过滤；mihomo 支持该类型故不过滤
  if (script.meta.filterTailscale) {
    h.test('节点过滤：剔除 tailscale 类型节点', () => {
      const cfg = fx.minimalSubscription();
      cfg.proxies.push({ name: '🇭🇰 香港 TS', type: 'tailscale', hostname: 'hk-ts', 'state-dir': './tailscale' });
      const out = api.main(cfg);
      const n = proxyNames(out.proxies);
      h.assert(!n.includes('🇭🇰 香港 TS'), '不应包含 tailscale 类型节点');
      h.assert(n.includes('🇭🇰 香港 A'), '普通节点应保留');
      for (const g of out['proxy-groups']) {
        h.assert(!g.proxies.includes('🇭🇰 香港 TS'), `策略组 ${g.name} 不应包含 tailscale 节点`);
      }
      h.assertThrows(
        () =>
          api.main({ proxies: [{ name: '🇭🇰 香港 TS', type: 'tailscale', hostname: 'hk-ts', 'state-dir': './ts' }] }),
        /未找到任何代理节点/,
      );
    });
  }
  h.test('dialer-proxy 引用修复：重命名同步 / 存活保留 / 被过滤移除', () => {
    const out = api.main(fx.typicalSubscription());
    // 指向被重命名节点 → 引用同步更新
    const renamed = out.proxies.find((x) => x.name === '🇯🇵 东京');
    h.assert(renamed, '节点 🇯🇵 东京 应存在');
    h.assertEqual(renamed['dialer-proxy'], '🇯🇵 日本大阪');
    // 指向存活未改名节点 → 引用保留
    const alive = out.proxies.find((x) => x.name === '🇭🇰 香港 04');
    h.assertEqual(alive['dialer-proxy'], '🇭🇰 香港 01 | 中转');
    // 指向被过滤节点 → 移除引用
    const filtered = out.proxies.find((x) => x.name === '测试节点A');
    h.assert(filtered, '节点 测试节点A 应存在');
    h.assert(!('dialer-proxy' in filtered), '应移除指向已过滤节点的引用');
  });
  h.test('dialer-proxy 自引用移除、目标空白 trim', () => {
    const cfg = fx.minimalSubscription();
    cfg.proxies.push({
      name: 'HK 09',
      type: 'ss',
      server: 'edge1.example.com',
      port: 443,
      cipher: 'aes-256-gcm',
      password: 'x',
      'dialer-proxy': 'HK 09',
    });
    cfg.proxies.push({
      name: '🇯🇵 日本 09',
      type: 'ss',
      server: 'edge2.example.com',
      port: 443,
      cipher: 'aes-256-gcm',
      password: 'x',
      'dialer-proxy': ' 日本 B ',
    });
    const out = api.main(cfg);
    const self = out.proxies.find((x) => x.name === '🇭🇰 HK 09');
    h.assert(self, 'HK 09 应存在');
    h.assert(!('dialer-proxy' in self), '改名后指向自身的 dialer-proxy 应被移除');
    const trimmed = out.proxies.find((x) => x.name === '🇯🇵 日本 09');
    h.assert(trimmed, '日本 09 应存在');
    h.assertEqual(trimmed['dialer-proxy'], '🇯🇵 日本 B', '带空白的 dialer-proxy 目标应 trim 后解析');
  });
  h.test('标准化后重名节点去重，保留首个且地区组不重复', () => {
    const cfg = fx.minimalSubscription();
    // 与既有 '🇭🇰 香港 A' 归一化后同名的节点（'香港 A' → '🇭🇰 香港 A'）
    cfg.proxies.push({
      name: '香港 A',
      type: 'ss',
      server: 'dup.example.com',
      port: 443,
      cipher: 'aes-256-gcm',
      password: 'x',
    });
    const out = api.main(cfg);
    const n = proxyNames(out.proxies);
    h.assertEqual(n.filter((x) => x === '🇭🇰 香港 A').length, 1, '同名节点应只保留一个');
    h.assertEqual(out.proxies.find((p) => p.name === '🇭🇰 香港 A').server, 'a.example.com', '应保留首个出现的节点');
    const hkGroup = groupByName(out['proxy-groups'], '香港');
    h.assertEqual(hkGroup.proxies.filter((x) => x === '🇭🇰 香港 A').length, 1, '地区组内不应出现重复节点');
  });

  h.test('内容相同但名称不同的节点按指纹去重，仅保留首个并同步 dialer-proxy 引用', () => {
    const cfg = fx.minimalSubscription();
    // 与已有 '🇯🇵 日本 B' 内容完全相同，仅名称不同且对象键顺序不同
    cfg.proxies.push({
      server: 'b.example.com',
      port: 443,
      password: 'x',
      cipher: 'aes-256-gcm',
      type: 'ss',
      name: '日本 B 副本',
    });
    // 仅 server 不同，不应被指纹去重
    cfg.proxies.push({
      name: '🇯🇵 日本 E',
      type: 'ss',
      server: 'e2.example.com',
      port: 443,
      cipher: 'aes-256-gcm',
      password: 'x',
    });
    // dialer-proxy 指向被去重的副本，应重定向到保留下来的首个节点
    cfg.proxies.push({
      name: '🇯🇵 日本 F',
      type: 'ss',
      server: 'f2.example.com',
      port: 443,
      cipher: 'aes-256-gcm',
      password: 'x',
      'dialer-proxy': '日本 B 副本',
    });
    const out = api.main(cfg);
    const n = proxyNames(out.proxies);
    h.assert(n.includes('🇯🇵 日本 B'), '应保留首个出现的节点');
    h.assert(!n.includes('🇯🇵 日本 B 副本'), '内容相同的后出现节点应被去除');
    h.assert(n.includes('🇯🇵 日本 E'), '仅 server 不同的节点不应被去重');
    h.assertEqual(
      out.proxies.find((p) => p.name === '🇯🇵 日本 F')['dialer-proxy'],
      '🇯🇵 日本 B',
      '被去重节点的 dialer-proxy 引用应指向保留节点',
    );
    const jpGroup = groupByName(out['proxy-groups'], '日本');
    h.assertEqual(jpGroup.proxies.filter((x) => x === '🇯🇵 日本 B').length, 1, '地区组内不应出现重复节点');
    h.assert(!jpGroup.proxies.includes('🇯🇵 日本 B 副本'), '地区组不应包含被指纹去重的节点');
  });

  h.test('节点名含零宽字符：输出前剥离，地区/过滤/dialer-proxy 均正常', () => {
    const zw = fx.withInvisibleChars;
    const out = api.main(fx.invisibleCharsSubscription());
    const n = proxyNames(out.proxies);

    // 1. 输出的节点名已不含不可见字符（只额外补国旗）
    h.assert(n.includes('🇭🇰 HK 01'), 'HK 01 应剥离不可见字符并补国旗');
    h.assert(n.includes('🇸🇬 SG 03'), 'SG 03 应剥离谚文填充符并补国旗');
    h.assert(!n.some((x) => /[\u200B\u3164\uFFA0]/.test(x)), '输出节点名不应残留零宽/不可见字符');
    h.assert(!n.some((x) => x.includes(zw('HK 01'))), '不得保留清洗前的旧名字');

    // 2. 匹配不受影响：地区识别、信息节点过滤、倍率判断均正常
    h.assert(!n.some((x) => x.includes('官网')), '信息节点应被过滤');
    h.assert(groupByName(out['proxy-groups'], '香港').proxies.includes('🇭🇰 HK 01'), '应归入香港地区组');
    h.assert(groupByName(out['proxy-groups'], '新加坡').proxies.includes('🇸🇬 SG 03'), '应归入新加坡地区组');

    // 3. dialer-proxy 引用同步为剥离后的名字
    const us = out.proxies.find((x) => x.name === '🇺🇸 US 04');
    h.assert(us, 'US 04 应存在');
    h.assertEqual(us['dialer-proxy'], '🇭🇰 HK 01', 'dialer-proxy 应同步为剥离后的名字');
  });

  // ---------------- 分流组规则顺序 ----------------
  h.section('集成测试 · 分流组规则顺序');
  h.test('附加规则排在对应规则集 RULE-SET 规则之前', () => {
    const out = api.main(fx.typicalSubscription());
    const aiExtra = out.rules.indexOf('DOMAIN,cdn.usefathom.com,AI');
    const aiRuleSet = out.rules.indexOf('RULE-SET,ai,AI');
    h.assert(aiExtra !== -1 && aiRuleSet !== -1, 'AI 附加规则与规则集规则应同时存在');
    h.assert(aiExtra < aiRuleSet, 'AI 附加规则应排在规则集规则之前');

    const embyProcess = out.rules.indexOf('PROCESS-NAME,HillsLite.exe,Emby');
    const embyRuleSet = out.rules.indexOf('RULE-SET,emby,Emby');
    if (embyRuleSet !== -1) {
      h.assert(embyProcess !== -1 && embyProcess < embyRuleSet, 'Emby 进程规则应排在规则集规则之前');
    }
  });

  // ---------------- 分流组自定义规则集 ----------------
  h.section('集成测试 · 分流组自定义规则集');
  h.test('providers 追加额外规则集并在 rules 手写对应规则', () => {
    const customApi = loadScript(scriptFile, (code) =>
      code.replace(
        "createFunctionalGroupConfig('Google', { ruleSetName: 'google', ipRuleSetName: 'google', icon: 'Google' })",
        `createFunctionalGroupConfig('Google', {
          ruleSetName: 'google',
          ipRuleSetName: 'google',
          icon: 'Google',
          providers: { google_extra: createDomainRuleProvider('google-extra', 'google_extra') },
          rules: ['RULE-SET,google_extra,Google'],
        })`,
      ),
    );
    const out = customApi.main(fx.typicalSubscription());
    const extraProvider = out['rule-providers'].google_extra;
    h.assert(extraProvider, '额外 provider 应输出到 rule-providers');
    h.assert(extraProvider.url.endsWith('/geosite/google-extra.mrs'), '额外 provider 应按规则集工厂生成 url');
    h.assertEqual(extraProvider.path, './ruleset/google_extra.mrs');
    h.assertEqual(extraProvider.behavior, 'domain');
    h.assertEqual(out['rule-providers'].google.path, './ruleset/google.mrs', '默认 provider 不应被改动');
    const extraRule = out.rules.indexOf('RULE-SET,google_extra,Google');
    const defaultRule = out.rules.indexOf('RULE-SET,google,Google');
    h.assert(extraRule !== -1 && defaultRule !== -1, '额外规则与默认规则应同时存在');
    h.assert(extraRule < defaultRule, '额外规则应排在默认规则之前');
    const policy = out.dns['nameserver-policy'];
    h.assertDeep(
      policy['rule-set:google_extra'],
      policy['rule-set:google'],
      '额外 domain provider 应写入该组的 nameserver-policy',
    );
  });

  // ---------------- GLOBAL 策略组 ----------------
  h.section('集成测试 · GLOBAL 策略组');
  h.test('GLOBAL 聚合所有策略组', () => {
    const out = api.main(fx.typicalSubscription());
    const global = groupByName(out['proxy-groups'], 'GLOBAL');
    h.assert(global, '缺少 GLOBAL 组');
    for (const g of out['proxy-groups']) {
      if (g.name !== 'GLOBAL') {
        h.assert(global.proxies.includes(g.name), `GLOBAL 缺少策略组 ${g.name}`);
      }
    }
  });

  // ---------------- DNS 与 hosts ----------------
  h.section('集成测试 · DNS 与 hosts');
  h.test('私有 DNS 取自 nameserver 与 proxy-server-nameserver 的并集', () => {
    const cfg = fx.typicalSubscription();
    // 移除 listen 触发条件与节点专属 DNS 策略，验证私有 DNS 经 policy 生效
    delete cfg.dns.listen;
    delete cfg.dns['proxy-server-nameserver-policy'];
    cfg.dns['nameserver'] = ['8.8.8.8', 'https://private.example-dns.com/dns-query#proxy'];
    cfg.dns['proxy-server-nameserver'] = ['223.5.5.5', 'https://private-proxy.example-dns.com/dns-query#proxy'];
    const out = api.main(cfg);
    h.assertEqual(out.dns.enable, true);
    h.assertEqual(out.dns['enhanced-mode'], 'fake-ip');
    // 相同 DNS 的节点域名按后缀压缩为一条规则；两侧的私有 DNS 都参与，并统一剥离 # 后缀
    const policy = out.dns['proxy-server-nameserver-policy'];
    h.assertDeep(policy['.example.com'], [
      'https://private.example-dns.com/dns-query',
      'https://private-proxy.example-dns.com/dns-query',
    ]);
    h.assert(!('hk1.example.com' in policy), '压缩后不应保留冗余的精确子域规则');
    // 公共 DNS 不进入 policy
    const policyText = JSON.stringify(policy);
    h.assert(!policyText.includes('8.8.8.8'), 'nameserver 公共 DNS 应被过滤');
    h.assert(!policyText.includes('223.5.5.5'), 'proxy-server-nameserver 公共 DNS 应被过滤');
    h.assert(!policyText.includes('#'), '私有 DNS 不应含 # 后缀');
  });
  h.test('私有 DNS 后缀处理：非 direct 剥离、direct/直连 规范化为 #DIRECT', () => {
    // 没有 proxy-server-nameserver 时私有 DNS 取自 nameserver
    const cfg = fx.typicalSubscription();
    delete cfg.dns['proxy-server-nameserver'];
    delete cfg.dns['proxy-server-nameserver-policy'];
    cfg.dns['nameserver'] = [
      'https://private.example-dns.com/dns-query#direct',
      'https://private.example-dns.com/dns-query#direct&ecs=2.2.2.2',
      'https://private-proxy.example-dns.com/dns-query#PROXY',
    ];
    const out = api.main(cfg);
    const policy = out.dns['proxy-server-nameserver-policy'];
    // 未改写的多个 example.com 节点共享 DNS，策略应压缩为后缀规则
    const privateDns = policy['.example.com'];
    h.assert(privateDns.includes('https://private.example-dns.com/dns-query#DIRECT'), '应规范化 #direct 后缀');
    h.assertEqual(
      privateDns.filter((dns) => dns === 'https://private.example-dns.com/dns-query#DIRECT').length,
      1,
      '规范化后的重复 DNS 应去重',
    );
    h.assert(
      privateDns.includes('https://private-proxy.example-dns.com/dns-query'),
      '非 direct 后缀（#PROXY）应被剥离',
    );
    // hk1.example.com 被 hosts 映射为 IP（10.0.0.1），IP 类型的 server 不进入 policy
    h.assert(!('hk1.example.com' in policy), '映射为 IP 的节点域名不应进入 policy');
  });
  h.test('私有 DNS 提取：本地监听地址与公共 DNS 一并过滤（nameserver 与 proxy-server-nameserver 均参与）', () => {
    // 两侧同时参与：proxy-server-nameserver 的私有 DNS 与 nameserver 的私有 DNS 取并集
    let cfg = fx.typicalSubscription();
    delete cfg.dns['proxy-server-nameserver-policy'];
    cfg.dns.listen = '10.0.0.1:7874';
    // nameserver 只留公共 DNS，确保下面保留下来的私有 DNS 只能来自 proxy-server-nameserver
    cfg.dns['nameserver'] = ['223.5.5.5', '8.8.8.8'];
    cfg.dns['proxy-server-nameserver'] = ['udp://10.0.0.1:7874', 'https://private.example-dns.com/dns-query'];
    let text = JSON.stringify(api.main(cfg).dns['proxy-server-nameserver-policy'] || {});
    h.assert(!text.includes('10.0.0.1'), '含 listen 值的 DNS 应视为本地监听被过滤');
    h.assert(text.includes('https://private.example-dns.com/dns-query'), 'proxy-server-nameserver 的私有 DNS 应保留');

    // 不存在：取自 nameserver（listen 写成 host:port，host 与端口均需一致）
    cfg = fx.typicalSubscription();
    delete cfg.dns['proxy-server-nameserver'];
    delete cfg.dns['proxy-server-nameserver-policy'];
    cfg.dns.listen = '127.0.0.1:7874';
    cfg.dns['nameserver'] = ['udp://127.0.0.1:7874', 'https://private.example-dns.com/dns-query'];
    text = JSON.stringify(api.main(cfg).dns['proxy-server-nameserver-policy'] || {});
    h.assert(!text.includes('127.0.0.1'), 'host/端口与 listen 一致的 DNS 应视为本地监听被过滤');
    h.assert(text.includes('https://private.example-dns.com/dns-query'), '不存在时私有 DNS 应保留');

    // listen 为通配地址时，指向回环的 DNS 也算本地监听（端口仍需一致）
    cfg = fx.typicalSubscription();
    delete cfg.dns['proxy-server-nameserver'];
    delete cfg.dns['proxy-server-nameserver-policy'];
    cfg.dns.listen = '0.0.0.0:7874';
    cfg.dns['nameserver'] = ['udp://127.0.0.1:7874', 'https://private.example-dns.com/dns-query'];
    text = JSON.stringify(api.main(cfg).dns['proxy-server-nameserver-policy'] || {});
    h.assert(!text.includes('127.0.0.1'), 'listen 为通配地址时回环 DNS 应视为本地监听被过滤');
  });
  h.test('节点域名策略合并 nameserver-policy 与 proxy-server-nameserver-policy', () => {
    const cfg = fx.typicalSubscription();
    // 两侧策略同时提供：同名键由 proxy-server-nameserver-policy 覆盖
    cfg.dns['nameserver-policy'] = {
      'jp1.example.com': 'https://private-ns.example-dns.com/dns-query#PROXY',
      'unrelated-ns.com': 'https://foo-ns.com/dns-query',
    };
    const out = api.main(cfg);
    // hk1.example.com 被 hosts 映射为 IP（10.0.0.1）后不再匹配节点域名 → 被排除
    h.assertDeep(out.dns['proxy-server-nameserver-policy'], {
      'jp1.example.com': 'https://private-ns.example-dns.com/dns-query',
      '+.example.com': ['https://other-dns.com/dns-query'],
    });
  });
  h.test('proxy-server-nameserver 不存在：节点域名策略取自 nameserver-policy', () => {
    const cfg = fx.typicalSubscription();
    delete cfg.dns['proxy-server-nameserver'];
    delete cfg.dns['proxy-server-nameserver-policy'];
    cfg.dns['nameserver'] = ['223.5.5.5'];
    cfg.dns['nameserver-policy'] = {
      'jp1.example.com': 'https://private-ns.example-dns.com/dns-query#PROXY',
      'unrelated-ns.com': 'https://foo-ns.com/dns-query',
    };
    const out = api.main(cfg);
    // #PROXY 后缀被剥离，非节点域名条目被过滤
    h.assertDeep(out.dns['proxy-server-nameserver-policy'], {
      'jp1.example.com': 'https://private-ns.example-dns.com/dns-query',
    });
  });
  h.test('仅匹配部分节点域名时不压缩策略，避免后缀规则扩大匹配范围', () => {
    const cfg = fx.minimalSubscription();
    // 无 proxy-server-nameserver → 节点域名策略取自 nameserver-policy
    cfg.dns = {
      'nameserver-policy': {
        'b.example.com': ['https://private.example-dns.com/dns-query'],
        'a.example.com': ['https://private.example-dns.com/dns-query'],
      },
    };
    const out = api.main(cfg);
    h.assertDeep(out.dns['proxy-server-nameserver-policy'], {
      'b.example.com': ['https://private.example-dns.com/dns-query'],
      'a.example.com': ['https://private.example-dns.com/dns-query'],
    });
  });
  h.test('策略域名与节点域名完整一致时按忽略顺序的集合比较后压缩', () => {
    const cfg = fx.minimalSubscription();
    cfg.dns = {
      'nameserver-policy': {
        'd.example.com': ['https://private.example-dns.com/dns-query'],
        'c.example.com': ['https://private.example-dns.com/dns-query'],
        'b.example.com': ['https://private.example-dns.com/dns-query'],
        'a.example.com': ['https://private.example-dns.com/dns-query'],
      },
    };
    const out = api.main(cfg);
    h.assertDeep(out.dns['proxy-server-nameserver-policy'], {
      '.example.com': ['https://private.example-dns.com/dns-query'],
    });
  });
  h.test('节点 hosts 映射改写为 server，不再复制 hosts', () => {
    const out = api.main(fx.typicalSubscription());
    const p = out.proxies.find((x) => x.name === '🇭🇰 香港 01 | 中转');
    h.assertEqual(p.server, '10.0.0.1', 'hosts 映射的节点 server 应被改写');
    h.assert(!('hk1.example.com' in out.hosts), '映射后的节点 hosts 不应复制到新配置');
    h.assert(!('www.unrelated.com' in out.hosts), '无关 hosts 应被过滤');
  });
  h.test('fake-ip-filter 保留匹配条目并过滤无关条目', () => {
    // 节点域名（精确/后缀/通配）保留，无关条目与 rule-set 被过滤，默认条目置于头部
    const out = api.main(fx.typicalSubscription());
    const f = out.dns['fake-ip-filter'];
    h.assert(f.includes('+.example.com'), '后缀匹配的节点域名应保留');
    h.assert(f.includes('*.example.com'), '通配匹配的节点域名应保留');
    // hk1.example.com 被 hosts 映射为 IP（10.0.0.1），IP 类型的 server 被排除
    h.assert(!f.includes('hk1.example.com'), '映射为 IP 的节点域名应被排除');
    h.assert(!f.includes('www.unrelated.com'), '无关条目应被过滤');
    h.assert(!f.includes('rule-set:unrelated'), 'rule-set 条目应被过滤');
    // hosts 映射目标域名场景：保留目标域名对应的条目
    const f2 = api.main(fx.hostsMappedSubscription()).dns['fake-ip-filter'];
    h.assert(f2.includes('+.example-apt.com'), '节点 hosts 映射目标域名对应的条目应保留');
    h.assert(!f2.includes('+.unrelated-filter.com'), '与节点无关的条目应被过滤');
  });
  h.test('fake-ip-filter 为字符串（非数组）→ 按单条处理，不抛错', () => {
    const cfg = fx.typicalSubscription();
    cfg.dns['fake-ip-filter'] = '+.example.com';
    const f = api.main(cfg).dns['fake-ip-filter'];
    h.assert(f.includes('+.example.com'), '字符串形式的匹配条目应保留');
    h.assert(!f.includes('www.unrelated.com'), '字符串形式不产生额外条目');
  });
  h.test('本地监听判定：hosts 改写触发条件与 host/端口匹配', () => {
    const serverOf = (cfg) => api.main(cfg).proxies.find((x) => x.name === '🇭🇰 香港 01 | 中转').server;
    const cases = [
      { name: 'proxy-server-nameserver 长度不为 1', pns: ['8.8.8.8', '198.18.0.1:53'], expected: 'hk1.example.com' },
      { name: '单条但不含端口', pns: ['8.8.8.8'], expected: 'hk1.example.com' },
      { name: '非本地监听地址', listen: '0.0.0.0:7874', pns: ['udp://1.2.3.4:7874'], expected: 'hk1.example.com' },
      { name: '回环 DNS 端口与 listen 不一致', pns: ['udp://127.0.0.1:7874'], expected: 'hk1.example.com' },
      {
        name: '通配 listen 但回环 DNS 端口不一致',
        listen: '0.0.0.0:7874',
        pns: ['udp://127.0.0.1:5353'],
        expected: 'hk1.example.com',
      },
      { name: '通配 listen + 同端口回环', listen: '0.0.0.0:7874', pns: ['udp://127.0.0.1:7874'], expected: '10.0.0.1' },
      {
        name: '回环 listen + 同端口回环',
        listen: '127.0.0.1:7874',
        pns: ['udp://127.0.0.1:7874'],
        expected: '10.0.0.1',
      },
      { name: 'listen 未写端口', listen: '127.0.0.1', pns: ['udp://127.0.0.1:7874'], expected: 'hk1.example.com' },
      {
        name: 'listen 无端口且 DNS host 相似',
        listen: '10.0.0.1',
        pns: ['udp://110.0.0.1:53'],
        expected: 'hk1.example.com',
      },
      {
        name: 'listen 与 DNS host/端口一致',
        listen: '10.0.0.1:7874',
        pns: ['udp://10.0.0.1:7874'],
        expected: '10.0.0.1',
      },
      {
        name: '同 host 但端口不一致',
        listen: '10.0.0.1:7874',
        pns: ['udp://10.0.0.1:5353'],
        expected: 'hk1.example.com',
      },
      {
        name: '回环 DNS 与 listen host 不一致',
        listen: '10.0.0.1:7874',
        pns: ['udp://127.0.0.1:7874'],
        expected: 'hk1.example.com',
      },
      { name: 'listen 缺失', listen: undefined, expected: 'hk1.example.com' },
      { name: 'listen 为空串', listen: '', expected: 'hk1.example.com' },
    ];
    for (const c of cases) {
      const cfg = fx.typicalSubscription();
      if ('listen' in c) {
        if (c.listen === undefined) delete cfg.dns.listen;
        else cfg.dns.listen = c.listen;
      }
      if (c.pns) cfg.dns['proxy-server-nameserver'] = c.pns;
      h.assertEqual(serverOf(cfg), c.expected, c.name);
    }
    for (const listen of [undefined, '']) {
      const cfg = fx.typicalSubscription();
      if (listen === undefined) delete cfg.dns.listen;
      else cfg.dns.listen = listen;
      const out = api.main(cfg);
      h.assert(
        Object.values(out.dns['proxy-server-nameserver-policy']).every((v) => v !== ''),
        '不应将空串当作私有 DNS 保留',
      );
    }
  });
  h.test('proxy-server-nameserver 不存在或为空时触发 hosts 改写', () => {
    const find = (cfg) => api.main(cfg).proxies.find((x) => x.name === '🇭🇰 香港 01 | 中转');
    // 缺失 / 空数组 / 空串（listen 仍在）→ 无订阅 DNS 可用，直接按 hosts 改写节点域名
    for (const value of [undefined, [], '']) {
      const cfg = fx.typicalSubscription();
      if (value === undefined) delete cfg.dns['proxy-server-nameserver'];
      else cfg.dns['proxy-server-nameserver'] = value;
      h.assertEqual(
        find(cfg).server,
        '10.0.0.1',
        `proxy-server-nameserver 为空（${String(value)}）时应触发 hosts 改写`,
      );
    }
    // 字符串写法等价于单元素数组（归一化后同样参与条件判断与私有 DNS 提取）
    const stringCfg = fx.typicalSubscription();
    stringCfg.dns['proxy-server-nameserver'] = '198.18.0.1:53';
    h.assertEqual(find(stringCfg).server, '10.0.0.1', 'proxy-server-nameserver 为字符串时应触发 hosts 改写');
    // 触发后不再把空的 proxy-server-nameserver 写入节点域名 policy
    const outCfg = fx.typicalSubscription();
    outCfg.dns['proxy-server-nameserver'] = [];
    const policy = api.main(outCfg).dns['proxy-server-nameserver-policy'] || {};
    h.assert(
      Object.values(policy).every((v) => (Array.isArray(v) ? v : [v]).every((d) => String(d).trim() !== '')),
      '不应把空值写入节点域名 policy',
    );
  });
  h.test('policy 单条指向本地监听时触发改写，策略按改写后的节点域名过滤', () => {
    const out = api.main(fx.localListenPolicySubscription());
    const byName = (name) => out.proxies.find((x) => x.name === name);

    // 三个节点域名的 policy 条目均只有 1 条 DNS 且指向本地监听 → 触发全量改写
    h.assertEqual(byName('🇸🇬 新加坡 01').server, 'sg-cdn.cdn-example.com', '应改写（映射为域名）');
    h.assertEqual(byName('🇯🇵 日本 01').server, '10.0.0.2', '应改写（映射为 IP）');
    h.assertEqual(byName('🇭🇰 香港 01').server, 'hk.example.com', '无 hosts 映射的节点保持原样');
    h.assertEqual(byName('🇺🇸 美国 01').server, 'us-cdn.example.xyz', 'policy 未覆盖的节点同样改写（全量）');

    // 指向本地监听的条目在新配置中已无对应监听 → 一律丢弃；此处无私有 DNS 可补，故 policy 不再输出
    h.assert(!('proxy-server-nameserver-policy' in out.dns), '指向本地监听的 policy 条目应被丢弃');
    // fake-ip-filter 按改写后的节点域名匹配：目标域名条目保留，原域名条目被过滤
    const f = out.dns['fake-ip-filter'];
    h.assert(f.includes('+.cdn-example.com'), '改写目标域名对应的条目应保留');
    h.assert(!f.includes('sg.example.com'), '已改写的原节点域名条目应被过滤');
  });
  h.test('「.」「*」形式的策略同样算作已覆盖，不再重复补齐', () => {
    // .example.com 覆盖全部子域 → b/c/d 不再补私有 DNS
    let cfg = fx.minimalSubscription();
    cfg.dns = {
      nameserver: ['https://ns-private.example.com/dns-query'],
      'nameserver-policy': { '.example.com': 'https://other-dns.com/dns-query' },
    };
    h.assertDeep(api.main(cfg).dns['proxy-server-nameserver-policy'], {
      '.example.com': 'https://other-dns.com/dns-query',
    });

    // *.example.com 同理
    cfg = fx.minimalSubscription();
    cfg.dns = {
      nameserver: ['https://ns-private.example.com/dns-query'],
      'nameserver-policy': { '*.example.com': 'https://other-dns.com/dns-query' },
    };
    h.assertDeep(api.main(cfg).dns['proxy-server-nameserver-policy'], {
      '*.example.com': 'https://other-dns.com/dns-query',
    });
  });
  h.test('私有 DNS 仅为未被策略覆盖的节点域名补齐', () => {
    const privateDns = ['https://ns-private.example.com/dns-query'];
    const expected = {
      'a.example.com': 'https://other-dns.com/dns-query',
      'b.example.com': privateDns,
      'c.example.com': privateDns,
      'd.example.com': privateDns,
    };

    // 已命中策略的 a 保持原样，其余节点域名补齐私有 DNS
    let cfg = fx.minimalSubscription();
    cfg.dns = {
      nameserver: ['https://ns-private.example.com/dns-query'],
      'nameserver-policy': { 'a.example.com': 'https://other-dns.com/dns-query' },
    };
    h.assertDeep(api.main(cfg).dns['proxy-server-nameserver-policy'], expected);

    // 同样适用于 proxy-server-nameserver 侧的策略
    cfg = fx.minimalSubscription();
    cfg.dns = {
      'proxy-server-nameserver': ['https://ns-private.example.com/dns-query'],
      'proxy-server-nameserver-policy': { 'a.example.com': 'https://other-dns.com/dns-query' },
    };
    h.assertDeep(api.main(cfg).dns['proxy-server-nameserver-policy'], expected);

    // 后缀形式的策略同样算作已覆盖，不再按域名重复补齐
    cfg = fx.minimalSubscription();
    cfg.dns = {
      nameserver: ['https://ns-private.example.com/dns-query'],
      'nameserver-policy': { '+.example.com': 'https://other-dns.com/dns-query' },
    };
    h.assertDeep(api.main(cfg).dns['proxy-server-nameserver-policy'], {
      '+.example.com': 'https://other-dns.com/dns-query',
    });

    // 无任何命中：nameserver 与 proxy-server-nameserver 的私有 DNS 合并后整体补齐
    cfg = fx.minimalSubscription();
    cfg.dns = {
      nameserver: ['https://ns-private.example.com/dns-query'],
      'proxy-server-nameserver': ['https://ns-proxy-private.example.com/dns-query'],
    };
    h.assertDeep(api.main(cfg).dns['proxy-server-nameserver-policy'], {
      '.example.com': ['https://ns-private.example.com/dns-query', 'https://ns-proxy-private.example.com/dns-query'],
    });
  });
  h.test('policy 条目需只有 1 条 DNS 才触发改写，远程 DoH 策略原样保留', () => {
    const server = (cfg) => api.main(cfg).proxies.find((x) => x.name === '🇸🇬 新加坡 01').server;

    // 指向本地监听的条目含 2 条 DNS → 不满足「仅有 1 条」，不触发改写
    let cfg = fx.localListenPolicySubscription();
    cfg.dns['proxy-server-nameserver-policy'] = {
      'sg.example.com': ['udp://127.0.0.1:7874', 'https://other.example-dns.com/dns-query'],
      'jp.example.com': 'https://other.example-dns.com/dns-query',
      'hk.example.com': 'https://other.example-dns.com/dns-query',
    };
    h.assertEqual(server(cfg), 'sg.example.com', 'DNS 多于 1 条时不应改写');
    // 条目里只要含有本地监听地址，整条丢弃（不保留其余 DNS）
    h.assert(
      !('sg.example.com' in (api.main(cfg).dns['proxy-server-nameserver-policy'] || {})),
      '含本地监听地址的条目应整条丢弃',
    );

    // policy 仅含非节点域名条目 → 同样不改写
    cfg = fx.localListenPolicySubscription();
    cfg.dns['proxy-server-nameserver-policy'] = { 'unrelated.com': 'udp://127.0.0.1:7874' };
    h.assertEqual(server(cfg), 'sg.example.com', 'policy 无节点域名条目时不应改写');

    // 未触发时远程 DoH 策略原样输出
    cfg = fx.localListenPolicySubscription();
    cfg.dns['proxy-server-nameserver-policy'] = {
      'sg.example.com': 'https://other.example-dns.com/dns-query',
      'jp.example.com': ['https://other.example-dns.com/dns-query', 'https://another.example-dns.com/dns-query'],
    };
    h.assertDeep(api.main(cfg).dns['proxy-server-nameserver-policy'], {
      'sg.example.com': 'https://other.example-dns.com/dns-query',
      'jp.example.com': ['https://other.example-dns.com/dns-query', 'https://another.example-dns.com/dns-query'],
    });
  });
  h.test('listen 缺失时不做本地监听判定，policy 条目原样保留', () => {
    const cfg = fx.localListenPolicySubscription();
    delete cfg.dns.listen;
    const out = api.main(cfg);
    h.assertEqual(
      out.proxies.find((x) => x.name === '🇸🇬 新加坡 01').server,
      'sg.example.com',
      'proxy-server-nameserver 非本地监听时不应改写',
    );
    h.assert(
      JSON.stringify(out.dns['proxy-server-nameserver-policy'] || {}).includes('127.0.0.1'),
      'policy 条目按原样保留，不再丢弃',
    );
  });
  h.test('公共 DNS 判定按 host：路径/查询串中的关键字不误伤，IPv6 展开写法可识别', () => {
    const cfg = fx.minimalSubscription();
    cfg.dns = {
      nameserver: [
        // 路径含 alidns —— 按整串匹配会误判为公共 DNS
        'https://private.example.org/alidns/dns-query',
        // 查询串含 doh.pub —— 同上
        'https://private.example.org/dns-query?tag=doh.pub',
        // 展开写法的 IPv6 公共 DNS（2a09::）—— 按字面比对会漏判
        'https://[2a09:0:0:0:0:0:0:0]/dns-query',
      ],
    };
    const policy = api.main(cfg).dns['proxy-server-nameserver-policy'];
    // 两个私有 DoH 被保留（host 不含公共 DNS 关键字），展开写法的 IPv6 公共 DNS 被过滤
    h.assertDeep(policy['.example.com'], [
      'https://private.example.org/alidns/dns-query',
      'https://private.example.org/dns-query?tag=doh.pub',
    ]);
  });
  // ---------------- dns_test.yaml 七组场景 ----------------
  const dnsTestServer = (out, name) => out.proxies.find((p) => p.name === name).server;
  const private1 = 'https://private.example_1.com/dns-query';
  const private2 = 'https://private.example_2.com/dns-query';

  h.test('dns_test 场景一：存在私有 DNS 且无本地回环 → 私有 DNS 按节点写入 policy', () => {
    const out = api.main(fx.dnsHostsTestSubscriptions().case1);
    h.assertEqual(dnsTestServer(out, 'node_1'), 'fake.example_1.com');
    h.assertEqual(dnsTestServer(out, 'node_2'), 'fake.example_2.com');
    h.assertEqual(dnsTestServer(out, 'node_3'), 'fake.example_3.com');
    h.assertDeep(out.dns['proxy-server-nameserver-policy'], {
      'fake.example_1.com': [private1, private2],
      'fake.example_2.com': [private1, private2],
      'fake.example_3.com': [private1, private2],
    });
  });
  h.test('dns_test 场景二：存在本地回环且 hosts 映射节点域名 → 映射域名改写为域名，映射 IP 改写为 IP', () => {
    const out = api.main(fx.dnsHostsTestSubscriptions().case2);
    h.assertEqual(dnsTestServer(out, 'node_1'), 'real.example_1.com');
    h.assertEqual(dnsTestServer(out, 'node_2'), 'real.example_2.com');
    h.assertEqual(dnsTestServer(out, 'node_3'), '1.2.3.4');
    h.assert(!('proxy-server-nameserver-policy' in out.dns), '无私有 DNS 时不应生成 policy');
  });
  h.test('dns_test 场景三：本地回环触发改写 + hosts 映射 → 改写后域名写入 nameserver 私有 DNS', () => {
    const out = api.main(fx.dnsHostsTestSubscriptions().case3);
    h.assertEqual(dnsTestServer(out, 'node_1'), 'real.example_1.com');
    h.assertEqual(dnsTestServer(out, 'node_2'), 'real.example_2.com');
    h.assertEqual(dnsTestServer(out, 'node_3'), 'real.example_3.com');
    h.assertDeep(out.dns['proxy-server-nameserver-policy'], {
      'real.example_1.com': [private1, private2],
      'real.example_2.com': [private1, private2],
      'real.example_3.com': [private1, private2],
    });
  });
  h.test('dns_test 场景四：本地策略 + 远程私有策略 + hosts 映射 → 仅保留非本地私有策略', () => {
    const out = api.main(fx.dnsHostsTestSubscriptions().case4);
    h.assertEqual(dnsTestServer(out, 'node_1'), 'real.example_1.com');
    h.assertEqual(dnsTestServer(out, 'node_2'), 'fake.example_2.com');
    h.assertEqual(dnsTestServer(out, 'node_3'), 'fake.example_3.com');
    h.assertDeep(out.dns['proxy-server-nameserver-policy'], {
      'fake.example_2.com': [private1, private2],
    });
  });
  h.test('dns_test 场景五：psn 与 policy 均指向本地回环 + hosts 映射 → 全部使用 nameserver 私有 DNS', () => {
    const out = api.main(fx.dnsHostsTestSubscriptions().case5);
    h.assertEqual(dnsTestServer(out, 'node_1'), 'real.example_1.com');
    h.assertEqual(dnsTestServer(out, 'node_2'), 'real.example_2.com');
    h.assertEqual(dnsTestServer(out, 'node_3'), 'real.example_3.com');
    h.assertDeep(out.dns['proxy-server-nameserver-policy'], {
      'real.example_1.com': [private1, private2],
      'real.example_2.com': [private1, private2],
      'real.example_3.com': [private1, private2],
    });
  });
  h.test('dns_test 场景六：policy 部分节点指向本地回环 → 使用 nameserver 与 psn 合并后的私有 DNS', () => {
    const out = api.main(fx.dnsHostsTestSubscriptions().case6);
    h.assertEqual(dnsTestServer(out, 'node_1'), 'real.example_1.com');
    h.assertEqual(dnsTestServer(out, 'node_2'), 'fake.example_2.com');
    h.assertEqual(dnsTestServer(out, 'node_3'), 'fake.example_3.com');
    h.assertDeep(out.dns['proxy-server-nameserver-policy'], {
      'real.example_1.com': [private2, private1],
      'fake.example_2.com': [private2, private1],
      'fake.example_3.com': [private2, private1],
    });
  });
  h.test('dns_test 场景七：仅存在 hosts 映射 → 映射域名改写为域名，映射 IP 改写为 IP', () => {
    const out = api.main(fx.dnsHostsTestSubscriptions().case7);
    h.assertEqual(dnsTestServer(out, 'node_1'), 'real.example_1.com');
    h.assertEqual(dnsTestServer(out, 'node_2'), 'real.example_2.com');
    h.assertEqual(dnsTestServer(out, 'node_3'), '1.2.3.4');
    h.assert(!('proxy-server-nameserver-policy' in out.dns), '无私有 DNS 时不应生成 policy');
  });

  h.test('无 dns/hosts 输入时生成默认配置', () => {
    const cfg = fx.typicalSubscription();
    delete cfg.dns;
    delete cfg.hosts;
    const out = api.main(cfg);
    h.assertEqual(out.dns.enable, true);
    // 无私有 DNS 时不生成 policy
    h.assert(!('proxy-server-nameserver-policy' in out.dns), '无私有 DNS 时不应生成 policy');
    h.assertDeep(out.hosts['doh.pub'], ['1.12.12.12', '120.53.53.53']);
    // 默认 hosts 仍生成（不再包含已移除的 dns.alidns.com/dns.google 等条目）
    h.assertDeep(out.hosts['services.googleapis.cn'], 'services.googleapis.com');
    h.assertEqual(out['allow-lan'], false, '默认应关闭局域网共享');
  });

  // ---------------- 分流组 DNS 策略 ----------------
  h.section('集成测试 · 分流组 DNS 策略');
  // 各分流组的域名规则集 → nameserver-policy 键名与对应分流策略组
  const splitGroupDomainProviders = [
    ['youtube', 'YouTube'],
    ['google', 'Google'],
    ['ai', 'AI'],
    ['github', 'GitHub'],
    ['telegram', 'Telegram'],
    ['tiktok', 'TikTok'],
    ['twitter', 'Twitter'],
    ['reddit', 'Reddit'],
    ['meta', 'Meta'],
    ['line', 'Line'],
    ['netflix', 'Netflix'],
    ['cryptocurrency', 'Crypto'],
    ['paypal', 'PayPal'],
    ['patreon', 'Patreon'],
  ];
  // 包含直连节点的分流组（加回“直连”成员）同样不写入 nameserver-policy
  const directGroupDomainProviders = [
    ['googlefcm', 'FCM'],
    ['microsoft', 'Microsoft'],
    ['apple', 'Apple'],
    ['steam', 'Steam'],
    ['emby', 'Emby'],
    ['pikpak', 'PikPak'],
    ['spotify', 'Spotify'],
    ['ehentai', 'EHentai'],
  ];
  h.test('已启用分流组的域名规则集按 foreignDns#分组 写入 nameserver-policy，且位于 cn 之前', () => {
    const out = api.main(fx.typicalSubscription());
    const policy = out.dns['nameserver-policy'];
    const keys = Object.keys(policy);
    const cnIndex = keys.indexOf('rule-set:cn');
    h.assert(cnIndex !== -1, '应保留 rule-set:cn');

    for (const [providerName, groupName] of splitGroupDomainProviders) {
      // 精简版只包含部分分流组：规则集不存在时跳过
      if (!(providerName in out['rule-providers'])) continue;

      const key = `rule-set:${providerName}`;
      h.assertDeep(
        policy[key],
        [`1.1.1.1#${groupName}`, `https://dns.google/dns-query#${groupName}`],
        `${key} 应使用对应分流组代理解析`,
      );
      h.assert(keys.indexOf(key) < cnIndex, `${key} 应位于 rule-set:cn 之前`);
    }

    for (const [providerName, groupName] of directGroupDomainProviders) {
      if (!(providerName in out['rule-providers'])) continue;
      h.assert(
        !(`rule-set:${providerName}` in policy),
        `包含直连节点的分流组（${groupName}）不应写入 nameserver-policy`,
      );
    }

    h.assert('rule-set:google' in policy, '应写入 Google 域名规则集策略');
    h.assert(!('rule-set:google_ip' in policy), 'IP 规则集不应写入 nameserver-policy');
    h.assert(!('rule-set:category-ads' in policy), '拒绝类分流组（AdBlock）不应写入 nameserver-policy');
  });
  h.test('分流组自定义开关关闭时不写入对应 DNS 策略', () =>
    withOptions(api, { Google: false }, () => {
      const out = api.main(fx.typicalSubscription());
      const policy = out.dns['nameserver-policy'];
      h.assert(!('rule-set:google' in policy), '关闭 Google 分流组后不应写入对应规则集策略');
      h.assert(!('google' in out['rule-providers']), '关闭 Google 分流组后不应生成对应规则集');
      h.assertDeep(policy['rule-set:cn'], ['223.5.5.5#DIRECT', '119.29.29.29#DIRECT'], 'cn 策略应保持不变');
    }),
  );
  h.test('极简国内外分流模式不写入分流组 DNS 策略', () =>
    withOptions(api, { 极简国内外分流模式: true }, () => {
      const out = api.main(fx.typicalSubscription());
      h.assertDeep(Object.keys(out.dns['nameserver-policy']), ['*', 'rule-set:private', 'rule-set:cn']);
    }),
  );

  // ---------------- 配置选项切换 ----------------
  h.section('集成测试 · 配置选项切换');
  h.test('极简国内外分流模式仅保留基础策略组', () =>
    withOptions(api, { 极简国内外分流模式: true }, () => {
      const out = api.main(fx.typicalSubscription());
      const groups = out['proxy-groups'];
      const expectedNames = script.meta.smart
        ? ['GLOBAL', '默认代理', '智能选择', '直连']
        : ['GLOBAL', '默认代理', '自动选择', '直连'];
      h.assertDeep(
        groups.map((g) => g.name),
        expectedNames,
        `极简国内外分流模式策略组应仅保留 ${expectedNames.join('、')}`,
      );
      h.assert(!out.dns['fake-ip-filter'].includes('rule-set:googlefcm'), '不应注入 FCM fake-IP 规则');
      h.assert(!out.rules.some((rule) => /,(Google|AI|Telegram|Steam|AdBlock)$/.test(rule)), '不应生成分流规则');
    }),
  );
  // Concord 版极简模式额外生成隐藏的智能选择组，包含全部节点并嵌套进默认代理与 GLOBAL
  if (script.meta.smart) {
    h.test('极简国内外分流模式生成隐藏的智能选择组（含全部节点）', () =>
      withOptions(api, { 极简国内外分流模式: true }, () => {
        const out = api.main(fx.minimalSubscription());
        const groups = out['proxy-groups'];
        const smart = groupByName(groups, '智能选择');
        assertSmartGroup(h, smart, ['🇭🇰 香港 A', '🇯🇵 日本 B', '🇺🇸 美国 C', '🇯🇵 日本 2x 高倍率']);

        const defaultProxies = groupByName(groups, '默认代理').proxies;
        h.assert(defaultProxies.includes('智能选择'), '默认代理应包含智能选择组');
        h.assertEqual(defaultProxies[defaultProxies.length - 1], '智能选择', '默认代理末尾应为智能选择组');
        h.assert(!defaultProxies.includes('自动选择'), '默认代理不应包含自动选择组');
        const globalProxies = groupByName(groups, 'GLOBAL').proxies;
        h.assert(globalProxies.includes('智能选择'), 'GLOBAL 应包含智能选择组');
        h.assert(!globalProxies.includes('自动选择'), 'GLOBAL 不应包含自动选择组');
      }),
    );
    h.test('极简国内外分流模式关闭智能选择 → 不生成智能选择组', () =>
      withOptions(api, { 极简国内外分流模式: true, 智能选择: false }, () => {
        const out = api.main(fx.minimalSubscription());
        const groups = out['proxy-groups'];
        h.assertDeep(
          groups.map((g) => g.name),
          ['GLOBAL', '默认代理', '直连'],
          '关闭智能选择后应保留 GLOBAL、默认代理与直连',
        );
        h.assert(!groupByName(groups, '默认代理').proxies.includes('智能选择'), '默认代理不应包含智能选择组');
        h.assert(!groupByName(groups, 'GLOBAL').proxies.includes('智能选择'), 'GLOBAL 不应包含智能选择组');
      }),
    );
  }
  h.test('过滤高倍率节点=true → 移除高倍率节点及组', () =>
    withOptions(api, { 过滤高倍率节点: true }, () => {
      const out = api.main(fx.minimalSubscription());
      h.assert(!proxyNames(out.proxies).includes('日本 2x 高倍率'), '高倍率节点应被过滤');
      h.assert(!groupByName(out['proxy-groups'], '高倍率节点'), '不应生成高倍率组');
      h.assert(groupByName(out['proxy-groups'], '日本'), '日本组仍应存在');
    }),
  );
  h.test('过滤低倍率节点=true → 移除低倍率节点及组', () =>
    withOptions(api, { 过滤低倍率节点: true }, () => {
      const out = api.main(fx.typicalSubscription());
      h.assert(
        !proxyNames(out.proxies).some((name) => name.includes('0.3x') || name.includes('0.5倍')),
        '低倍率节点应被过滤',
      );
      h.assert(!groupByName(out['proxy-groups'], '低倍率节点'), '不应生成低倍率组');
      h.assert(groupByName(out['proxy-groups'], '日本'), '日本组仍应存在');
    }),
  );
  h.test('低倍率节点=false → 不生成低倍率组，高倍率组照常生成', () =>
    withOptions(api, { 低倍率节点: false }, () => {
      const out = api.main(fx.typicalSubscription());
      h.assert(!groupByName(out['proxy-groups'], '低倍率节点'), '不应生成低倍率组');
      h.assert(groupByName(out['proxy-groups'], '高倍率节点'), '高倍率组应照常生成');
      h.assert(
        proxyNames(out.proxies).some((n) => n.includes('0.3x')),
        '低倍率节点仍应保留',
      );
      h.assert(
        proxyNames(out.proxies).some((n) => n.includes('2x 速率')),
        '高倍率节点仍应保留',
      );
      h.assert(
        groupByName(out['proxy-groups'], '香港').proxies.some((n) => n.includes('0.5倍')),
        '低倍率节点应按地区归类',
      );
      h.assert(
        groupByName(out['proxy-groups'], '日本').proxies.some((n) => n.includes('0.3x')),
        '低倍率节点应按地区归类',
      );
    }),
  );
  h.test('高倍率节点=false → 不生成高倍率组，低倍率组照常生成', () =>
    withOptions(api, { 高倍率节点: false }, () => {
      const out = api.main(fx.typicalSubscription());
      h.assert(!groupByName(out['proxy-groups'], '高倍率节点'), '不应生成高倍率组');
      h.assert(groupByName(out['proxy-groups'], '低倍率节点'), '低倍率组应照常生成');
      h.assert(
        proxyNames(out.proxies).some((n) => n.includes('2x 速率')),
        '高倍率节点仍应保留',
      );
      h.assert(
        groupByName(out['proxy-groups'], '香港').proxies.some((n) => n.includes('2x 速率')),
        '高倍率节点应按地区归类',
      );
      h.assert(
        groupByName(out['proxy-groups'], '美国').proxies.some((n) => n.includes('US*3')),
        '高倍率节点应按地区归类',
      );
    }),
  );
  if (!script.meta.smart) {
    h.test('生成节点自动选择组=false → 无自动选择组', () =>
      withOptions(api, { 生成节点自动选择组: false }, () => {
        const out = api.main(fx.minimalSubscription());
        h.assert(!out['proxy-groups'].some((g) => g.name.endsWith('-自动选择')), '不应有自动选择组');
        h.assert(groupByName(out['proxy-groups'], '香港'), '香港组仍应存在');
      }),
    );
    h.test('生成节点自动选择组=true → 自动选择组排在地区组之后', () => {
      const out = api.main(fx.minimalSubscription());
      const names = out['proxy-groups'].map((g) => g.name);
      const idx = names.indexOf('香港');
      const autoIdx = names.indexOf('香港-自动选择');
      h.assert(idx >= 0, '应生成香港组');
      h.assert(autoIdx > idx, '自动选择组应排在地区组之后');
      h.assert(!names.slice(0, idx).includes('香港-自动选择'), '自动选择组不应排在地区组之前');
      h.assert(groupByName(out['proxy-groups'], '香港').proxies.includes('香港-自动选择'), '地区组应包含自动选择组');
    });
  }
  if (script.meta.smart) {
    h.test('Concord 版不再生成自动选择策略组', () => {
      const out = api.main(fx.minimalSubscription());
      const names = out['proxy-groups'].map((g) => g.name);
      h.assert(!names.includes('自动选择'), '不应生成基础自动选择组');
      h.assert(!names.some((name) => name.endsWith('-自动选择')), '不应生成节点自动选择组');
    });
  }
  // Concord 版地区组额外嵌套 Smart 组（type: smart），按脚本能力决定是否注册用例
  if (script.meta.smart) {
    h.test('生成节点智能选择组=true → Smart 组嵌套进地区组并作为默认选中项', () => {
      const out = api.main(fx.minimalSubscription());
      const groups = out['proxy-groups'];
      const names = groups.map((g) => g.name);
      const idx = names.indexOf('香港');
      h.assert(idx >= 0, '应生成香港组');
      h.assertEqual(names[idx + 1], '香港-智能选择', 'Smart 组应紧跟地区组');
      h.assertDeep(
        groupByName(groups, '香港').proxies.slice(0, 1),
        ['香港-智能选择'],
        '地区手动选择组应默认选中 Smart 组',
      );
      h.assert(!names.includes('香港-自动选择'), '不应生成自动选择组');

      const smart = groupByName(groups, '香港-智能选择');
      assertSmartGroup(h, smart, ['🇭🇰 香港 A'], 'Smart 组');

      for (const name of ['日本', '美国', '高倍率节点']) {
        const base = groupByName(groups, name);
        h.assert(base.proxies.includes(`${name}-智能选择`), `${name} 应嵌套 ${name}-智能选择组`);
        h.assertEqual(groupByName(groups, `${name}-智能选择`).type, 'smart', `${name}-智能选择应为 smart 类型`);
      }
      const smartNames = groups.filter((g) => g.name.endsWith('-智能选择')).map((g) => g.name);
      h.assert(smartNames.length > 0, '应生成 Smart 地区组');
      for (const smartName of smartNames) {
        const baseName = smartName.slice(0, -'-智能选择'.length);
        const group = groupByName(groups, baseName);
        h.assert(group.proxies.includes(smartName), `${baseName} 应嵌套 ${smartName}`);
        h.assertEqual(group.proxies[0], smartName, `${baseName} 应默认选中 ${smartName}`);
      }
    });
    h.test('生成节点智能选择组=false → 不生成 Smart 组且地区组不含 Smart', () =>
      withOptions(api, { 生成节点智能选择组: false }, () => {
        const out = api.main(fx.minimalSubscription());
        h.assert(!out['proxy-groups'].some((g) => g.name.endsWith('-智能选择')), '不应生成 Smart 组');
        h.assert(
          !groupByName(out['proxy-groups'], '香港').proxies.some((name) => name.endsWith('-智能选择')),
          '地区组不应包含 Smart 组',
        );
        h.assert(groupByName(out['proxy-groups'], '香港'), '香港地区组仍应存在');
        h.assert(!groupByName(out['proxy-groups'], '香港-自动选择'), '不应存在自动选择组');
        h.assertEqual(
          groupByName(out['proxy-groups'], '香港').proxies[0],
          '🇭🇰 香港 A',
          '不生成 Smart 组时地区组应直接以节点开头',
        );
      }),
    );
    h.test('隐藏节点手动选择组=true → 地区组与嵌套的 Smart 组均为 hidden', () =>
      withOptions(api, { 隐藏节点手动选择组: true }, () => {
        const out = api.main(fx.minimalSubscription());
        h.assertEqual(groupByName(out['proxy-groups'], '香港').hidden, true, '地区手动选择组应隐藏');
        h.assertEqual(groupByName(out['proxy-groups'], '香港-智能选择').hidden, true, 'Smart 组应隐藏');
      }),
    );
  } else {
    h.test('隐藏节点手动选择组=true → 地区组 hidden', () =>
      withOptions(api, { 隐藏节点手动选择组: true }, () => {
        const out = api.main(fx.minimalSubscription());
        h.assertEqual(groupByName(out['proxy-groups'], '香港').hidden, true);
      }),
    );
  }
  // Bettbox 等客户端支持把配置名称作为 main 的第二个参数传入；仅 mihomo 版声明 Bettbox 契约
  if (api.Compatible_With_Bettbox) {
    h.test('合并订阅时区分节点组：默认关闭，传入配置名称也不改名', () => {
      h.assertEqual(api.ruleOptionsEnable.合并订阅时区分节点组, false, '配置名称后缀开关应默认关闭');
      const out = api.main(fx.typicalSubscription(), '测试机场');
      h.assert(groupByName(out['proxy-groups'], '香港'), '默认关闭时节点组名称应保持不变');
      h.assert(!out['proxy-groups'].some((g) => g.name.includes('测试')), '默认关闭时不应附加配置名称');
    });
    h.test('合并订阅时区分节点组=true → 节点组及关联引用统一追加“-配置名称”', () =>
      withOptions(api, { 合并订阅时区分节点组: true }, () => {
        const out = api.main(fx.typicalSubscription(), '测试机场');
        const groups = out['proxy-groups'];
        const names = groups.map((g) => g.name);
        for (const base of ['香港', '日本', '美国', '新加坡', '台湾', '低倍率节点', '高倍率节点']) {
          h.assert(names.includes(`${base}-测试机场`), `${base} 组应追加“-测试机场”后缀`);
          h.assert(!names.includes(base), `不应保留未加后缀的 ${base} 组`);
        }
        h.assert(names.includes('香港-测试机场-自动选择'), '自动选择组应基于重命名后的节点组生成');
        for (const groupName of ['默认代理', '漏网之鱼', 'GLOBAL']) {
          const groupProxies = groupByName(groups, groupName).proxies;
          h.assert(groupProxies.includes('香港-测试机场'), `${groupName} 应引用重命名后的香港组`);
          h.assert(!groupProxies.includes('香港'), `${groupName} 不应引用未重命名的香港组`);
        }
        h.assertEqual(groupByName(groups, 'AI')['default-selected'], '美国-测试机场', '默认选中应指向重命名后的地区组');
        h.assert(names.includes('默认代理') && names.includes('直连'), '基础策略组与分流策略组不应追加配置名称');
        h.assert(groupByName(groups, '香港-测试机场').proxies.includes('🇭🇰 香港 01 | 中转'), '组内节点成员不应改名');
        verifyOutputInvariants(h, api, out, '配置名称后缀');
      }),
    );
    h.test('合并订阅时区分节点组=true → 不传或传入无效配置名称时保持原名', () =>
      withOptions(api, { 合并订阅时区分节点组: true }, () => {
        const outWithoutArg = api.main(fx.minimalSubscription());
        h.assert(groupByName(outWithoutArg['proxy-groups'], '香港'), '未传入第二参数时应保持原组名');
        h.assert(!outWithoutArg['proxy-groups'].some((g) => g.name.endsWith('-')), '未传入第二参数时不应追加空后缀');
        for (const profileName of [undefined, null, '', '   ', 123]) {
          const out = api.main(fx.minimalSubscription(), profileName);
          h.assert(groupByName(out['proxy-groups'], '香港'), `配置名称 ${String(profileName)} 时应保持原组名`);
          h.assert(
            !out['proxy-groups'].some((g) => g.name.endsWith('-')),
            `配置名称 ${String(profileName)} 时不应追加空后缀`,
          );
        }
      }),
    );
    h.test('合并订阅时区分节点组=true → 使用完整配置名称并去除首尾空白', () =>
      withOptions(api, { 合并订阅时区分节点组: true }, () => {
        const ascii = api.main(fx.minimalSubscription(), '  MyAirport  ');
        h.assert(groupByName(ascii['proxy-groups'], '香港-MyAirport'), '应使用去除首尾空白后的完整配置名称');
        const singleChar = api.main(fx.minimalSubscription(), 'A');
        h.assert(groupByName(singleChar['proxy-groups'], '香港-A'), '单字符配置名称应完整保留');
        const emoji = api.main(fx.minimalSubscription(), '😀测试');
        h.assert(groupByName(emoji['proxy-groups'], '香港-😀测试'), '应完整保留 Unicode 配置名称');
      }),
    );
    h.test('合并订阅时区分节点组=true → “其他节点”组同样追加后缀并同步引用', () =>
      withOptions(api, { 合并订阅时区分节点组: true }, () => {
        const out = api.main(fx.homeBroadbandSubscription(), '机场甲');
        const other = groupByName(out['proxy-groups'], '其他节点-机场甲');
        h.assert(other, '其他节点组应追加完整配置名称后缀');
        h.assert(!groupByName(out['proxy-groups'], '其他节点'), '不应保留未加后缀的其他节点组');
        h.assert(
          groupByName(out['proxy-groups'], '漏网之鱼').proxies.includes('其他节点-机场甲'),
          '漏网之鱼应引用重命名后的其他节点组',
        );
      }),
    );
    h.test(
      '合并订阅时区分节点组=true → 新版 Bettbox 非合并订阅（BettboxContext.isAggregation=false）不追加后缀',
      () => {
        const nonAggregationApi = loadScript(
          scriptFile,
          (code) => `const BettboxContext = { isAggregation: false, members: [] };\n${code}`,
        );
        withOptions(nonAggregationApi, { 合并订阅时区分节点组: true }, () => {
          const out = nonAggregationApi.main(fx.minimalSubscription(), '测试机场');
          h.assert(groupByName(out['proxy-groups'], '香港'), '非合并订阅时应保持原节点组名称');
          h.assert(!out['proxy-groups'].some((g) => g.name.includes('测试机场')), '非合并订阅时不应追加配置名称后缀');
        });
      },
    );
    h.test('合并订阅时区分节点组=true → 新版 Bettbox 合并订阅（BettboxContext.isAggregation=true）正常追加后缀', () => {
      const aggregationApi = loadScript(
        scriptFile,
        (code) =>
          `const BettboxContext = { isAggregation: true, members: [{ id: 'p1', name: '测试机场', prefix: '' }] };\n${code}`,
      );
      withOptions(aggregationApi, { 合并订阅时区分节点组: true }, () => {
        const out = aggregationApi.main(fx.minimalSubscription(), '测试机场');
        h.assert(groupByName(out['proxy-groups'], '香港-测试机场'), '合并订阅时应追加配置名称后缀');
        h.assert(
          groupByName(out['proxy-groups'], '香港-测试机场').proxies.includes('香港-测试机场-自动选择'),
          '自动选择组名应同步追加后缀',
        );
      });
    });
    h.test('合并订阅时区分节点组=true → 极简国内外分流模式不生成节点组，不受影响', () =>
      withOptions(api, { 合并订阅时区分节点组: true, 极简国内外分流模式: true }, () => {
        const out = api.main(fx.minimalSubscription(), '测试机场');
        h.assert(!out['proxy-groups'].some((g) => g.name.includes('测试')), '极简模式不应出现配置名称后缀');
      }),
    );
  }
  h.test('地区组开关：五个地区均可独立关闭，且节点引用同步更新', () => {
    for (const region of ['香港', '日本', '美国', '新加坡', '台湾']) {
      withOptions(api, { [region]: false }, () => {
        const out = api.main(fx.typicalSubscription());
        const names = out['proxy-groups'].map((g) => g.name);
        h.assert(!names.includes(region), `关闭 ${region} 后不应生成该组`);
        h.assert(!names.includes(`${region}-自动选择`), `关闭 ${region} 后自动选择组也不应生成`);
      });
    }
    withOptions(api, { 香港: false }, () => {
      const out = api.main(fx.typicalSubscription());
      h.assert(
        out['proxy-groups'].some((g) => g.name === '日本'),
        '其他地区组不受影响',
      );
      h.assert(!groupByName(out['proxy-groups'], 'GLOBAL').proxies.includes('香港'), 'GLOBAL 不应包含被关闭的地区组');
      h.assert(
        !groupByName(out['proxy-groups'], '默认代理').proxies.includes('香港'),
        '默认代理不应包含被关闭的地区组',
      );
      h.assert(
        !groupByName(out['proxy-groups'], '漏网之鱼').proxies.includes('香港'),
        '漏网之鱼不应包含被关闭的地区组',
      );
      h.assert(groupByName(out['proxy-groups'], '漏网之鱼').proxies.includes('日本'), '其余地区组仍在漏网之鱼中');
      h.assert(
        groupByName(out['proxy-groups'], '其他节点').proxies.includes('🇭🇰 香港 01 | 中转'),
        '被关闭地区的节点应归入其他节点',
      );
      h.assert(
        !groupByName(out['proxy-groups'], '其他节点').proxies.some((name) => name.includes('日本')),
        '仍开启地区的节点不应进入其他节点',
      );
    });
  });
  h.test('地区开关缺省（未配置键）→ 视为关闭，与分流组开关语义一致', () =>
    withOptions(api, { 香港: undefined }, () => {
      const out = api.main(fx.typicalSubscription());
      h.assert(!groupByName(out['proxy-groups'], '香港'), '缺省地区开关不应生成对应地区组');
      h.assert(
        groupByName(out['proxy-groups'], '其他节点').proxies.includes('🇭🇰 香港 01 | 中转'),
        '缺省关闭地区的节点应归入其他节点',
      );
    }),
  );
  // 开关顺序由脚本自身的 ruleOptionsEnable 决定，与引擎无关，所有脚本共用
  h.test('节点策略组开关顺序：地区开关之后紧跟倍率与家宽节点开关', () => {
    const keys = Object.keys(api.ruleOptionsEnable);
    const idx = (name) => keys.indexOf(name);
    h.assert(idx('香港') > idx('AdBlock'), '地区开关应排在分流开关之后');
    const strategyGroupKeys = [...script.meta.regions, '低倍率节点', '高倍率节点', '家宽节点'];
    for (const name of strategyGroupKeys) {
      h.assert(idx(name) >= 0, `${name} 开关应存在`);
      h.assert(idx(name) < idx('极简国内外分流模式'), `${name} 应排在非分流开关之前`);
    }
    h.assert(idx('低倍率节点') > idx(script.meta.regions.at(-1)), '低倍率节点开关应排在地区开关之后');
    h.assert(idx('高倍率节点') > idx('低倍率节点'), '高倍率节点开关应排在低倍率节点之后');
    h.assert(idx('家宽节点') > idx('高倍率节点'), '家宽节点开关应排在高倍率节点之后');
    h.assert(!keys.includes('生成高低倍率组'), '旧的高低倍率合并开关应已移除');
  });
  // Bettbox 图形化界面的注册顺序：仅仍声明 Compatible_With_Bettbox 的脚本（mihomo 版）适用
  if (api.Compatible_With_Bettbox) {
    h.test('Bettbox 第一页注册：节点策略组开关排在分流组之后', () => {
      const opts = api.Compatible_With_Bettbox.policyGroupOptions;
      const regions = script.meta.regions;
      for (const region of regions) {
        h.assert(opts.includes(region), `${region} 应注册到 Bettbox 第一页`);
      }
      h.assert(!opts.includes('其他节点'), '其他节点不应注册开关');
      const firstRegion = Math.min(...regions.map((name) => opts.indexOf(name)));
      h.assert(firstRegion > opts.indexOf('AdBlock'), '地区组应排在分流组之后');
      const groupSwitches = ['低倍率节点', '高倍率节点', '家宽节点'];
      const lastRegion = Math.max(...regions.map((name) => opts.indexOf(name)));
      for (const name of groupSwitches) {
        h.assert(opts.includes(name), `${name} 应注册到 Bettbox 第一页`);
        h.assert(opts.indexOf(name) > lastRegion, `${name} 应排在地区开关之后`);
      }
    });
  }
  h.test('地区组全关 → 其他节点、倍率组与家宽组照常生成', () =>
    withOptions(api, { 香港: false, 日本: false, 美国: false, 新加坡: false, 台湾: false }, () => {
      const regions = ['香港', '日本', '美国', '新加坡', '台湾'];
      const out = api.main(fx.typicalSubscription());
      const names = out['proxy-groups'].map((g) => g.name);
      for (const region of regions) h.assert(!names.includes(region), `不应残留地区组 ${region}`);
      h.assert(names.includes('其他节点'), '其他节点组不受地区开关控制');
      h.assert(
        groupByName(out['proxy-groups'], '其他节点').proxies.includes('🇭🇰 香港 01 | 中转'),
        '全部地区关闭后节点应归入其他节点',
      );
      h.assert(names.includes('低倍率节点'), '低倍率组不受地区开关控制');
      h.assert(names.includes('高倍率节点'), '高倍率组不受地区开关控制');
      h.assert(
        api.main(fx.homeBroadbandSubscription())['proxy-groups'].some((g) => g.name === '家宽节点'),
        '家宽组不受地区开关控制',
      );
    }),
  );
  h.test('关闭地区后分流组的默认选中按候选顺序回退', () => {
    const aiOf = (out) => groupByName(out['proxy-groups'], 'AI');
    h.assertEqual(aiOf(api.main(fx.typicalSubscription()))['default-selected'], '美国', '默认选中美国');
    withOptions(api, { 美国: false }, () => {
      const out = api.main(fx.typicalSubscription());
      h.assertEqual(aiOf(out)['default-selected'], '台湾', '美国关闭后应回退到台湾');
    });
    withOptions(api, { 美国: false, 台湾: false }, () => {
      const out = api.main(fx.typicalSubscription());
      h.assertEqual(aiOf(out)['default-selected'], '新加坡', '美国、台湾关闭后应回退到新加坡');
    });
    withOptions(api, { 美国: false, 台湾: false, 新加坡: false }, () => {
      const out = api.main(fx.typicalSubscription());
      h.assertEqual(aiOf(out)['default-selected'], '日本', '美国、台湾、新加坡关闭后应回退到日本');
    });
    withOptions(api, { 美国: false, 台湾: false, 新加坡: false, 日本: false }, () => {
      const out = api.main(fx.typicalSubscription());
      h.assert(!('default-selected' in aiOf(out)), '候选地区全部关闭后不应再写默认选中');
    });
  });
  // 韩国地区组只有全量版定义（精简版无该地区与开关），按脚本声明的地区列表决定是否注册用例
  if (script.meta.regions.includes('韩国')) {
    h.test('韩国地区组：全量版默认关闭，开启后按节点生成', () => {
      const build = () => {
        const cfg = fx.minimalSubscription();
        cfg.proxies.push({
          name: '🇰🇷 韩国 01',
          type: 'ss',
          server: 'kr.example.com',
          port: 443,
          cipher: 'aes-256-gcm',
          password: 'x',
        });
        return api.main(cfg);
      };
      let out = build();
      h.assert(!groupByName(out['proxy-groups'], '韩国'), '默认不应生成韩国组');
      h.assert(
        groupByName(out['proxy-groups'], '其他节点').proxies.includes('🇰🇷 韩国 01'),
        '关闭的韩国节点应归入其他节点',
      );
      withOptions(api, { 韩国: true }, () => {
        out = build();
        h.assert(groupByName(out['proxy-groups'], '韩国').proxies.includes('🇰🇷 韩国 01'), '开启后应生成韩国组');
      });
    });
  }
  // 新增地区组与默认关闭分流组仅全量版脚本包含
  if (script.meta.regions.includes('英国')) {
    h.test('英国/法国/德国/加拿大/澳大利亚/俄罗斯/印度/马来西亚地区组：默认关闭，开启后按节点生成', () => {
      const regions = [
        ['英国', '🇬🇧 英国 01', 'uk.example.com'],
        ['法国', '🇫🇷 法国 01', 'fr.example.com'],
        ['德国', '🇩🇪 德国 01', 'de.example.com'],
        ['加拿大', '🇨🇦 加拿大 01', 'ca.example.com'],
        ['澳大利亚', '🇦🇺 澳大利亚 01', 'au.example.com'],
        ['俄罗斯', '🇷🇺 俄罗斯 01', 'ru.example.com'],
        ['印度', '🇮🇳 印度 01', 'in.example.com'],
        ['马来西亚', '🇲🇾 马来西亚 01', 'my.example.com'],
      ];
      const build = () => {
        const cfg = fx.minimalSubscription();
        for (const [, name, server] of regions) {
          cfg.proxies.push({
            name,
            type: 'ss',
            server,
            port: 443,
            cipher: 'aes-256-gcm',
            password: 'x',
          });
        }
        return api.main(cfg);
      };
      let out = build();
      for (const [groupName, nodeName] of regions) {
        h.assert(!groupByName(out['proxy-groups'], groupName), `默认不应生成${groupName}组`);
        h.assert(
          groupByName(out['proxy-groups'], '其他节点').proxies.includes(nodeName),
          `关闭的${groupName}节点应归入其他节点`,
        );
      }
      withOptions(api, Object.fromEntries(regions.map(([groupName]) => [groupName, true])), () => {
        out = build();
        for (const [groupName, nodeName] of regions) {
          h.assert(
            groupByName(out['proxy-groups'], groupName).proxies.includes(nodeName),
            `开启后应生成${groupName}组并包含对应节点`,
          );
        }
      });
    });
    h.test('全量版默认关闭分流组：开关与配置块位于默认启用组之后、AdBlock 之前', () => {
      const disabledGroups = [
        ['Cloudflare', 'cloudflare', 'Cloudflare'],
        ['Reddit', 'reddit', 'Reddit'],
        ['Line', 'line', 'Line'],
        ['PikPak', 'pikpak', 'PikPak'],
        ['Crypto', 'cryptocurrency', 'Crypto'],
        ['PayPal', 'paypal', 'PayPal'],
        ['EHentai', 'ehentai', 'EHentai'],
        ['Patreon', 'patreon', 'Patreon'],
      ];
      const keys = Object.keys(api.ruleOptionsEnable);
      const configNames = api.functionalGroupConfigs.map((group) => group.name);
      for (const [groupName] of disabledGroups) {
        h.assertEqual(api.ruleOptionsEnable[groupName], false, `${groupName} 应默认关闭`);
        h.assert(keys.indexOf(groupName) > keys.indexOf('Spotify'), `${groupName} 开关应排在默认启用组之后`);
        h.assert(keys.indexOf(groupName) < keys.indexOf('AdBlock'), `${groupName} 开关应排在 AdBlock 之前`);
      }
      h.assertDeep(
        configNames.slice(-(disabledGroups.length + 1)),
        [...disabledGroups.map(([groupName]) => groupName), 'AdBlock'],
        '默认关闭组的配置块应连续排在默认启用组之后、AdBlock 之前',
      );

      const out = api.main(fx.minimalSubscription());
      for (const [groupName, providerName, targetName] of disabledGroups) {
        h.assert(!groupByName(out['proxy-groups'], groupName), `默认不应生成 ${groupName} 组`);
        h.assert(!(providerName in out['rule-providers']), `默认不应加载 ${providerName} 规则集`);
        h.assert(!out.rules.includes(`RULE-SET,${providerName},${targetName}`), `默认不应生成 ${groupName} 规则`);
        h.assert(!(`rule-set:${providerName}` in out.dns['nameserver-policy']), `默认不应写入 ${groupName} DNS 策略`);
      }
      withOptions(api, Object.fromEntries(disabledGroups.map(([groupName]) => [groupName, true])), () => {
        const enabledOut = api.main(fx.minimalSubscription());
        for (const [groupName, providerName, targetName] of disabledGroups) {
          h.assert(groupByName(enabledOut['proxy-groups'], groupName), `开启后应生成 ${groupName} 组`);
          h.assert(providerName in enabledOut['rule-providers'], `开启后应加载 ${providerName} 规则集`);
          h.assert(
            enabledOut.rules.includes(`RULE-SET,${providerName},${targetName}`),
            `开启后应生成 ${groupName} 规则`,
          );
          // PikPak、EHentai 为直连分流组，不写入 nameserver-policy
          if (groupName === 'PikPak' || groupName === 'EHentai') continue;
          h.assert(
            `rule-set:${providerName}` in enabledOut.dns['nameserver-policy'],
            `开启后应写入 ${groupName} DNS 策略`,
          );
        }
      });
    });
  }
  h.test('分流组添加所有节点=true → 分流组含全部节点', () =>
    withOptions(api, { 分流组添加所有节点: true }, () => {
      const out = api.main(fx.minimalSubscription());
      h.assert(groupByName(out['proxy-groups'], 'AI').proxies.includes('🇭🇰 香港 A'), 'AI 组应含全部节点');
    }),
  );
  h.test('关闭 AI 分流组 → 移除组/规则/规则集', () =>
    withOptions(api, { AI: false }, () => {
      const out = api.main(fx.minimalSubscription());
      h.assert(!groupByName(out['proxy-groups'], 'AI'), 'AI 组应被移除');
      h.assert(!out.rules.includes('RULE-SET,ai,AI'), 'AI 规则应被移除');
      h.assert(!out['rule-providers'].ai, 'ai 规则集应被移除');
    }),
  );
  h.test('关闭手动选择基础组 → 默认代理不含手动选择', () =>
    withOptions(api, { 手动选择: false }, () => {
      const out = api.main(fx.minimalSubscription());
      h.assert(!groupByName(out['proxy-groups'], '手动选择'), '手动选择组应被移除');
      h.assert(!groupByName(out['proxy-groups'], '默认代理').proxies.includes('手动选择'), '默认代理不应含手动选择');
    }),
  );
  // Concord 版正常模式同样提供隐藏的智能选择基础组
  if (script.meta.smart) {
    h.test('正常模式生成隐藏的智能选择基础组（含全部节点）', () => {
      const out = api.main(fx.minimalSubscription());
      const groups = out['proxy-groups'];
      const names = groups.map((g) => g.name);
      const smart = groupByName(groups, '智能选择');
      assertSmartGroup(h, smart, ['🇭🇰 香港 A', '🇯🇵 日本 B', '🇺🇸 美国 C', '🇯🇵 日本 2x 高倍率']);
      h.assert(!groupByName(groups, '自动选择'), '不应生成自动选择组');
      h.assertEqual(names.indexOf('智能选择'), names.indexOf('手动选择') + 1, '智能选择组应紧跟在手动选择组之后');

      const defaultProxies = groupByName(groups, '默认代理').proxies;
      h.assert(defaultProxies.includes('智能选择'), '默认代理应包含智能选择组');
      h.assertEqual(
        defaultProxies.indexOf('智能选择'),
        defaultProxies.indexOf('手动选择') + 1,
        '默认代理中智能选择组应紧跟在手动选择组之后',
      );
      h.assert(groupByName(groups, 'GLOBAL').proxies.includes('智能选择'), 'GLOBAL 应包含智能选择组');
      h.assert(groupByName(groups, 'AI').proxies.includes('智能选择'), '分流组应包含智能选择组');
    });
    h.test('关闭智能选择基础组 → 移除智能选择组及其引用', () =>
      withOptions(api, { 智能选择: false }, () => {
        const out = api.main(fx.minimalSubscription());
        const groups = out['proxy-groups'];
        h.assert(!groupByName(groups, '智能选择'), '智能选择组应被移除');
        h.assert(!groupByName(groups, '默认代理').proxies.includes('智能选择'), '默认代理不应含智能选择');
        h.assert(!groupByName(groups, 'GLOBAL').proxies.includes('智能选择'), 'GLOBAL 不应含智能选择');
        h.assert(!groupByName(groups, 'AI').proxies.includes('智能选择'), '分流组不应含智能选择');
        h.assert(groupByName(groups, '手动选择'), '手动选择组仍应存在');
        h.assert(!groupByName(groups, '自动选择'), '自动选择组不应存在');
      }),
    );
  }
  h.test('过滤非地区节点=false → 保留信息节点', () =>
    withOptions(api, { 过滤非地区节点: false }, () => {
      const out = api.main(fx.minimalSubscription());
      h.assert(proxyNames(out.proxies).includes('官网公告'), '信息节点应被保留');
    }),
  );

  // ---------------- 家宽节点 ----------------
  h.section('集成测试 · 家宽节点');
  h.test('家宽节点归类：生成家宽节点组，地区家宽节点仍归地区组', () => {
    const out = api.main(fx.homeBroadbandSubscription());
    const g = groupByName(out['proxy-groups'], '家宽节点');
    h.assert(g, '应生成家宽节点组');
    h.assertEqual(g.type, 'select', '家宽节点组应为 select 类型');
    h.assert(g.proxies.includes('🇭🇰 香港 家宽 01'), '地区家宽节点应入家宽组');
    h.assert(g.proxies.includes('家宽专线 03'), '无地区关键词的家宽节点应入家宽组');
    h.assert(groupByName(out['proxy-groups'], '香港').proxies.includes('🇭🇰 香港 家宽 01'), '地区家宽节点仍归地区组');
    h.assert(groupByName(out['proxy-groups'], '新加坡').proxies.includes('🇸🇬 新加坡 06'), '非家宽节点正常归地区组');
    h.assert(
      groupByName(out['proxy-groups'], '其他节点').proxies.includes('家宽专线 03'),
      '无地区关键词的家宽节点仍入其他节点组（与倍率组行为一致）',
    );
    h.assert(groupByName(out['proxy-groups'], '默认代理').proxies.includes('家宽节点'), '默认代理应含家宽节点组');
  });
  h.test('家宽节点=false → 不生成家宽节点组，节点仍按地区/其他归类', () =>
    withOptions(api, { 家宽节点: false }, () => {
      const out = api.main(fx.homeBroadbandSubscription());
      h.assert(!groupByName(out['proxy-groups'], '家宽节点'), '不应生成家宽节点组');
      h.assert(!groupByName(out['proxy-groups'], '家宽节点-自动选择'), '不应生成家宽自动选择组');
      h.assert(groupByName(out['proxy-groups'], '香港').proxies.includes('🇭🇰 香港 家宽 01'), '地区家宽节点仍归地区组');
      h.assert(
        groupByName(out['proxy-groups'], '其他节点').proxies.includes('家宽专线 03'),
        '无地区关键词的家宽节点仍入其他节点组',
      );
      h.assert(!groupByName(out['proxy-groups'], '默认代理').proxies.includes('家宽节点'), '默认代理不应含家宽节点组');
      h.assert(proxyNames(out.proxies).includes('🇭🇰 香港 家宽 01'), '家宽节点本身仍应保留');
    }),
  );

  // ---------------- 代理 IP 版本优先 ----------------
  h.section('集成测试 · 代理IP版本优先');
  const nonDirectProxies = (out) => out.proxies.filter((p) => p.type !== 'direct');
  h.test('代理IPV4优先=true → 订阅节点统一为 ipv4-prefer，自定义/直连节点不受影响', () => {
    // 注入带 ip-version 的自定义节点，验证其不参与改写
    const customApi = loadScript(scriptFile, (code) =>
      code.replace(
        'const customProxyConfigs = [];',
        `const customProxyConfigs = [{
          name: '自建独享', type: 'ss', server: 'custom2.example.com', port: 443,
          cipher: 'aes-256-gcm', password: 'x', 'ip-version': 'ipv6-prefer',
        }];`,
      ),
    );
    withOptions(customApi, { 代理IPV4优先: true, 代理IPV6优先: false }, () => {
      const out = customApi.main(fx.typicalSubscription());
      const subs = nonDirectProxies(out);
      h.assert(subs.length > 1, '前置：应存在订阅节点');
      for (const p of subs) {
        if (p.name === '自建独享') {
          h.assertEqual(p['ip-version'], 'ipv6-prefer', '自定义节点不应被改写');
        } else {
          h.assertEqual(p['ip-version'], 'ipv4-prefer', `订阅节点 ${p.name} 应为 ipv4-prefer`);
        }
      }
      h.assertEqual(
        out.proxies.find((p) => p.name === '🇨🇳 直连 | IPv6优先')['ip-version'],
        'ipv6-prefer',
        '直连节点不应被改写',
      );
    });
  });
  h.test('代理IPV6优先=true → 订阅节点统一为 ipv6-prefer', () =>
    withOptions(api, { 代理IPV4优先: false, 代理IPV6优先: true }, () => {
      const out = api.main(fx.typicalSubscription());
      for (const p of nonDirectProxies(out)) {
        h.assertEqual(p['ip-version'], 'ipv6-prefer', `订阅节点 ${p.name} 应为 ipv6-prefer`);
      }
    }),
  );
  h.test('两开关默认(false) → 订阅节点 ip-version 保持原样（不新增、不覆盖）', () => {
    const cfg = fx.minimalSubscription();
    cfg.proxies[1]['ip-version'] = 'ipv6-prefer'; // 日本 B 自带 ip-version
    const out = api.main(cfg);
    for (const p of nonDirectProxies(out)) {
      if (p.name === '🇯🇵 日本 B') {
        h.assertEqual(p['ip-version'], 'ipv6-prefer', '已有 ip-version 应保持原样');
      } else {
        h.assert(!('ip-version' in p), `订阅节点 ${p.name} 不应被新增 ip-version`);
      }
    }
  });
  h.test('两开关同时开启 → 不应用任何偏好', () =>
    withOptions(api, { 代理IPV4优先: true, 代理IPV6优先: true }, () => {
      const out = api.main(fx.typicalSubscription());
      // 不应用任何 IP 版本偏好：订阅节点保持原样（不新增 ip-version）
      for (const p of nonDirectProxies(out)) {
        h.assert(!('ip-version' in p), `订阅节点 ${p.name} 不应被新增 ip-version`);
      }
    }),
  );

  // ---------------- 自定义节点 ----------------
  h.section('集成测试 · 自定义节点');
  h.test('配置自定义节点 → 自建节点组/重名前缀/不参与 hosts 改写', () => {
    // 重新加载脚本并注入自定义节点（与订阅节点“香港 01 | 中转”标准化后重名）
    const customApi = loadScript(scriptFile, (code) =>
      code.replace(
        'const customProxyConfigs = [];',
        `const customProxyConfigs = [
          { name: '香港 01 | 中转', type: 'ss', server: 'custom1.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x' },
          { name: '自建独享', type: 'vmess', server: 'custom2.example.com', port: 443, uuid: 'x', alterId: 0 },
        ];`,
      ),
    );
    const cfg = fx.typicalSubscription();
    // 为自定义节点域名添加 hosts 映射，验证自定义节点不参与 hosts 改写
    cfg.hosts['custom1.example.com'] = '9.9.9.9';
    const out = customApi.main(cfg);
    const n = proxyNames(out.proxies);

    // 标准化后与订阅节点重名 → 添加“自建-”前缀（国旗在前且无多余空格）；未重名 → 保持原名
    h.assert(n.includes('🇭🇰 自建-香港 01 | 中转'), '与订阅节点重名的自定义节点应加自建- 前缀');
    h.assert(n.includes('自建独享'), '未重名的自定义节点保持原名');
    h.assertEqual(n.filter((x) => x === '🇭🇰 香港 01 | 中转').length, 1, '订阅节点仍应唯一保留');

    // 自定义节点不参与 hosts 改写（server 保持原域名）
    const cp = out.proxies.find((x) => x.name === '🇭🇰 自建-香港 01 | 中转');
    h.assertEqual(cp.server, 'custom1.example.com', '自定义节点不应被 hosts 改写');

    // 自建节点策略组
    const g = groupByName(out['proxy-groups'], '自建节点');
    h.assert(g, '应生成自建节点组');
    h.assertEqual(g.type, 'select');
    h.assert(g.proxies.includes('🇭🇰 自建-香港 01 | 中转'), '自建节点组应含重名自定义节点');
    h.assert(g.proxies.includes('自建独享'), '自建节点组应含未重名自定义节点');

    // 默认代理 / GLOBAL 应含自建节点组
    h.assert(groupByName(out['proxy-groups'], '默认代理').proxies.includes('自建节点'), '默认代理应含自建节点组');
    h.assert(groupByName(out['proxy-groups'], 'GLOBAL').proxies.includes('自建节点'), 'GLOBAL 应含自建节点组');

    // 手动选择（基础组）应含自定义节点
    h.assert(
      groupByName(out['proxy-groups'], '手动选择').proxies.includes('🇭🇰 自建-香港 01 | 中转'),
      '手动选择应含自定义节点',
    );

    // 自定义节点域名不应进入 fake-ip-filter（不参与 DNS 域名处理）
    h.assert(!out.dns['fake-ip-filter'].includes('custom1.example.com'), '自定义节点域名不应进入 fake-ip-filter');
  });
  h.test('自定义节点与策略组同名 → 抛出明确错误', () => {
    const customApi = loadScript(scriptFile, (code) =>
      code.replace(
        'const customProxyConfigs = [];',
        "const customProxyConfigs = [{ name: 'GLOBAL', type: 'ss', server: 'x.example.com', port: 443, cipher: 'aes-128-gcm', password: 'x' }];",
      ),
    );
    h.assertThrows(() => customApi.main(fx.typicalSubscription()), /节点或策略组名称冲突：.*GLOBAL/);
  });

  // ---------------- 链式代理 ----------------
  h.section('集成测试 · 链式代理');
  // 注入自定义节点（首个节点自带 dialer-proxy，用于验证覆盖行为；与订阅节点“香港 01 | 中转”标准化后重名）
  const chainCustomInjection = `const customProxyConfigs = [
    { name: '香港 01 | 中转', type: 'ss', server: 'custom1.example.com', port: 443, cipher: 'aes-256-gcm', password: 'x', 'dialer-proxy': '旧中转' },
    { name: '自建独享', type: 'vmess', server: 'custom2.example.com', port: 443, uuid: 'x', alterId: 0 },
    { name: '自建-日本-01', type: 'trojan', server: 'custom3.example.com', port: 443, password: 'x' },
  ];`;

  h.test('未启用链式代理：自定义节点保持自建- 前缀且移除 dialer-proxy', () => {
    const customApi = loadScript(scriptFile, (code) =>
      code.replace('const customProxyConfigs = [];', chainCustomInjection),
    );
    const out = customApi.main(fx.typicalSubscription());
    const n = proxyNames(out.proxies);
    h.assert(n.includes('🇭🇰 自建-香港 01 | 中转'), '重名自定义节点应加自建- 前缀');
    h.assert(n.includes('🇯🇵 自建-日本-01'), '自定义节点名称保持不变');
    h.assert(
      !('dialer-proxy' in out.proxies.find((x) => x.name === '🇭🇰 自建-香港 01 | 中转')),
      '未启用链式代理时应移除 dialer-proxy',
    );
    h.assert(!groupByName(out['proxy-groups'], '链式中转'), '不应生成链式中转组');
  });

  h.test('启用链式代理：生成链式中转组、自建- 前缀、强制 dialer-proxy', () => {
    const customApi = loadScript(scriptFile, (code) =>
      code.replace('const customProxyConfigs = [];', chainCustomInjection),
    );
    withOptions(customApi, { 链式代理: true }, () => {
      const out = customApi.main(fx.typicalSubscription());
      const n = proxyNames(out.proxies);

      // 重名自定义节点使用“自建-”前缀；未重名节点名称保持不变
      h.assert(n.includes('🇭🇰 自建-香港 01 | 中转'), '重名自定义节点应加自建- 前缀');
      h.assert(n.includes('🇯🇵 自建-日本-01'), '未重名自定义节点名称保持不变');
      h.assert(n.includes('自建独享'), '未重名自定义节点保持原名');
      h.assertEqual(n.filter((x) => x === '🇭🇰 香港 01 | 中转').length, 1, '订阅节点仍应唯一保留');

      // 强制 dialer-proxy（覆盖已有值）
      h.assertEqual(
        out.proxies.find((x) => x.name === '🇭🇰 自建-香港 01 | 中转')['dialer-proxy'],
        '链式中转',
        '已有 dialer-proxy 应被覆盖',
      );
      h.assertEqual(
        out.proxies.find((x) => x.name === '自建独享')['dialer-proxy'],
        '链式中转',
        '应为自定义节点添加 dialer-proxy',
      );

      // “链式落地”策略组（链式代理启用时的自定义节点组）存在并含自定义节点
      const customGroup = groupByName(out['proxy-groups'], '链式落地');
      h.assert(customGroup, '链式落地组应存在');
      h.assert(!groupByName(out['proxy-groups'], '自建节点'), '链式代理启用时不应存在“自建节点”组');
      h.assert(customGroup.proxies.includes('🇭🇰 自建-香港 01 | 中转'), '链式落地组应含自定义节点');

      // 链式中转组存在且为 select
      const chain = groupByName(out['proxy-groups'], '链式中转');
      h.assert(chain, '应生成链式中转组');
      h.assertEqual(chain.type, 'select');

      // 链式中转直接放入所有订阅节点（不含自定义节点与直连节点），不放入任何策略组
      const customNodeNames = new Set(customGroup.proxies);
      const subscriptionNodes = out.proxies
        .filter((p) => p.type !== 'direct' && !customNodeNames.has(p.name))
        .map((p) => p.name);
      h.assert(subscriptionNodes.length > 0, '前置：应存在订阅节点');
      h.assertEqual(chain.proxies.length, subscriptionNodes.length, '链式中转应仅包含订阅节点');
      for (const name of subscriptionNodes) {
        h.assert(chain.proxies.includes(name), `链式中转应包含节点 ${name}`);
      }
      const allGroupNames = new Set(out['proxy-groups'].map((g) => g.name));
      for (const x of chain.proxies) {
        h.assert(!allGroupNames.has(x), `链式中转不应放入策略组 ${x}`);
      }

      // 链式中转仅嵌套进 GLOBAL，不嵌套进其他任何策略组
      const global = groupByName(out['proxy-groups'], 'GLOBAL');
      for (const g of out['proxy-groups']) {
        if (g.name !== '链式中转') {
          if (g.name === 'GLOBAL') {
            h.assert(g.proxies.includes('链式中转'), 'GLOBAL 应包含链式中转');
          } else {
            h.assert(!g.proxies.includes('链式中转'), `策略组 ${g.name} 不应包含链式中转`);
          }
        }
      }

      // 自定义节点仍参与其他策略组（默认代理/手动选择）；链式中转只放订阅节点，不再形成回环
      h.assert(groupByName(out['proxy-groups'], '默认代理').proxies.includes('链式落地'), '默认代理应含链式落地组');
      h.assert(
        groupByName(out['proxy-groups'], '手动选择').proxies.includes('🇭🇰 自建-香港 01 | 中转'),
        '手动选择应含自建节点',
      );
      h.assert(global.proxies.includes('链式落地'), 'GLOBAL 应含链式落地组');
    });
  });

  // ---------------- 异常场景 ----------------
  h.section('集成测试 · 异常场景');
  h.test('无有效节点（空列表 / 全部可过滤）→ 抛错', () => {
    h.assertThrows(() => api.main(fx.emptySubscription()), /未找到任何代理节点/);
    h.assertThrows(() => api.main(fx.allFilteredSubscription()), /未找到任何代理节点/);
  });
  h.test('缺少或空白 name 的节点被直接过滤，有效节点不受影响', () => {
    const baseOut = api.main(fx.minimalSubscription());
    const cfg = fx.minimalSubscription();
    cfg.proxies.push({ type: 'ss', server: '1.2.3.4', port: 443 });
    cfg.proxies.push({ name: '   ', type: 'ss', server: '1.2.3.4', port: 443 });
    cfg.proxies.push(null);
    const out = api.main(cfg);
    h.assertEqual(out.proxies.length, baseOut.proxies.length, '有效节点数量应不变');
    h.assert(!out.proxies.some((p) => typeof p.name !== 'string' || !p.name.trim()), '输出不应包含无效名称的节点');
  });

  // ---------------- 输出结构不变量 ----------------
  h.section('集成测试 · 输出结构不变量');

  h.test('静态配置契约：名称唯一、布尔开关齐全且符合 Bettbox 契约', () => {
    for (const [name, value] of Object.entries(api.ruleOptionsEnable)) {
      h.assertEqual(typeof value, 'boolean', `ruleOptionsEnable.${name} 应为布尔值`);
    }

    const functionalNames = api.functionalGroupConfigs.map((group) => group.name);
    h.assertEqual(new Set(functionalNames).size, functionalNames.length, 'functionalGroupConfigs 名称不应重复');
    for (const group of api.functionalGroupConfigs) {
      h.assertEqual(
        typeof api.ruleOptionsEnable[group.name],
        'boolean',
        `functionalGroupConfigs「${group.name}」缺少布尔开关`,
      );
    }
    for (const group of api.nodeGroupConfigs) {
      h.assertEqual(
        typeof api.ruleOptionsEnable[group.name],
        'boolean',
        `nodeGroupConfigs「${group.name}」缺少布尔开关`,
      );
    }
    const baseNames = api.baseGroupConfigs.map((group) => group.name);
    const nodeGroupNames = api.nodeGroupConfigs.map((group) => group.name);
    const expectedServiceNames = [...baseNames, ...functionalNames, ...nodeGroupNames];

    if (api.Compatible_With_Bettbox) {
      h.assertEqual(api.Compatible_With_Bettbox.ruleOptionsEnable, true, 'Bettbox 契约应声明 ruleOptionsEnable');
      h.assertDeep(
        api.serviceConfigs.map((svc) => svc.name),
        expectedServiceNames,
        'serviceConfigs 应按基础组、分流组、节点组顺序聚合',
      );
      h.assertDeep(
        api.Compatible_With_Bettbox.policyGroupOptions,
        expectedServiceNames,
        'policyGroupOptions 应与 serviceConfigs 名称及顺序一致',
      );
    } else {
      h.assertEqual(api.serviceConfigs, null, 'concord 版不应定义 serviceConfigs');
    }
  });

  h.test('输出引用完整性：策略组成员、default-selected、规则与 DNS 引用均可解析', () => {
    const outputs = [['默认配置', api.main(fx.typicalSubscription())]];
    outputs.push([
      '极简国内外分流模式',
      withOptions(api, { 极简国内外分流模式: true }, () => api.main(fx.typicalSubscription())),
    ]);
    outputs.push([
      '分流组添加所有节点 + 隐藏手动选择组',
      withOptions(api, { 分流组添加所有节点: true, 隐藏节点手动选择组: true }, () =>
        api.main(fx.typicalSubscription()),
      ),
    ]);

    const chainApi = loadScript(scriptFile, (code) =>
      code.replace('const customProxyConfigs = [];', chainCustomInjection),
    );
    outputs.push([
      '链式代理',
      withOptions(chainApi, { 链式代理: true }, () => chainApi.main(fx.typicalSubscription())),
    ]);

    for (const [label, out] of outputs) verifyOutputInvariants(h, api, out, label);
  });
}

module.exports = { runIntegrationTests };
