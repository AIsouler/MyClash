/**
 * mihomo配置覆写脚本（全量版）
 * 作者：AIsouler
 * 源仓库：https://github.com/AIsouler/MyClash
 * 脚本链接：https://raw.githubusercontent.com/AIsouler/MyClash/main/Script/mihomoScript.js
 * 友情推荐，非常好用、省电且内存占用低的代理软件：https://github.com/appshubcc/Bettbox
 */

// --- 静态配置区域 ---

// 适配 Bettbox 自定义配置参数
const Compatible_With_Bettbox = { ruleOptionsEnable: true };

/**
 * 自定义配置选项
 * true = 启用
 * false = 禁用
 */
const ruleOptionsEnable = {
  // 基础策略组
  手动选择: true, // 是否启用手动选择策略组
  自动选择: true, // 是否启用自动选择策略组

  // 以下为分流策略配置
  FCM: true, // Google FCM 服务
  YouTube: true, // YouTube视频平台
  Google: true, // Google服务
  AI: true, // 国外AI服务
  GitHub: true, // GitHub代码托管平台
  Microsoft: true, // Microsoft服务
  Apple: true, // Apple服务
  Telegram: true, // Telegram通讯软件
  Steam: true, // Steam游戏平台
  TikTok: true, // TikTok视频平台
  Twitter: true, // Twitter社交平台
  Meta: true, // Meta服务
  Netflix: true, // Netflix视频平台
  Emby: true, // Emby媒体服务
  Spotify: true, // Spotify音乐服务
  Cloudflare: false, // Cloudflare服务
  Reddit: false, // Reddit论坛
  Line: false, // Line通讯软件
  PikPak: false, // PikPak网盘服务
  Crypto: false, // 加密货币相关服务
  PayPal: false, // PayPal支付服务
  EHentai: false, // E-Hentai网站
  Patreon: false, // Patreon创作者赞助平台
  AdBlock: true, // 广告拦截

  // 节点策略组
  香港: true, // 香港节点策略组
  日本: true, // 日本节点策略组
  美国: true, // 美国节点策略组
  新加坡: true, // 新加坡节点策略组
  台湾: true, // 台湾节点策略组
  韩国: false, // 韩国节点策略组
  英国: false, // 英国节点策略组
  法国: false, // 法国节点策略组
  德国: false, // 德国节点策略组
  加拿大: false, // 加拿大节点策略组
  澳大利亚: false, // 澳大利亚节点策略组
  俄罗斯: false, // 俄罗斯节点策略组
  印度: false, // 印度节点策略组
  马来西亚: false, // 马来西亚节点策略组
  低倍率节点: true, // 低倍率节点策略组
  高倍率节点: true, // 高倍率节点策略组
  家宽节点: true, // 家宽节点策略组

  // 以下为非分流策略配置
  极简国内外分流模式: false, // 是否启用极简国内外分流模式
  生成节点自动选择组: true, // 是否为各节点策略组生成“名称-自动选择”组
  隐藏节点手动选择组: false, // 是否隐藏各节点策略组的手动选择组及“直连”组
  分流组添加所有节点: false, // 是否为各分流组添加全部节点（拒绝类分流组除外）
  过滤低倍率节点: false, // 是否过滤低倍率节点
  过滤高倍率节点: false, // 是否过滤高倍率节点
  过滤非地区节点: true, // 是否过滤非地区的信息节点（命中排除正则的节点）
  屏蔽代理QUIC流量: false, // 是否屏蔽非国内目标的 QUIC 流量
  代理IPV4优先: false, // 是否将订阅节点统一为 IPv4 优先（与“代理IPV6优先”同时开启时不生效）
  代理IPV6优先: false, // 是否将订阅节点统一为 IPv6 优先（与“代理IPV4优先”同时开启时不生效）
  链式代理: false, // 是否启用链式代理（自定义节点作为落地节点，经“链式中转”策略组中转）
};

// 定义前置规则
const prefixRules = [
  // 私有网络直连
  'RULE-SET,private,DIRECT',
  'RULE-SET,private_ip,DIRECT,no-resolve',

  // 国内直连
  'RULE-SET,geolocation-cn,直连',
  'RULE-SET,games_cn,直连', // 已包含 steam 下载域名
  'RULE-SET,games_download_cn,直连',
  'RULE-SET,synology,直连',
  'RULE-SET,nvidia_cn,直连',
  'RULE-SET,apple_cn,直连',
  'RULE-SET,microsoft_cn,直连',
];

// 此处添加自定义节点，填入下方[]内（可选，留空则不生成自定义节点组；启用“链式代理”时必填）
// 自定义节点不参与节点过滤、hosts 改写及 DNS 域名处理；与已有节点（标准化后）重名时自动添加“自建-”前缀
// 示例：
// const customProxyConfigs = [
//   {
//     name: '自建-日本-01',
//     type: 'vmess',
//     server: '5.6.7.8',
//     port: 443,
//     uuid: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
//     alterId: 0,
//     cipher: 'auto',
//     tls: true,
//     servername: 'example.com',
//     network: 'ws',
//     'ws-opts': {
//       path: '/path',
//       headers: { Host: 'example.com' },
//     },
//   },
// ];
const customProxyConfigs = [];

// 链式代理启用时，自定义节点的 dialer-proxy 引用目标
const dialerProxyName = '链式中转';

// 定义全局排除节点的正则表达式，用于过滤非地区的信息节点
const excludeRegex =
  /群|返利|循环|官网|客服|网站|网址|获取|订阅|流量|到期|机场|下次|版本|官址|备用|过期|已用|联系|邮箱|工单|贩卖|通知|倒卖|防止|地址|频道|电报|无法|说明|提示|访问|支持|教程|关注|更新|作者|加入|超时|收藏|优惠|福利|邀请|好友|失联|选择|剩余|公益|发布|DIZTNA|通路|登录|禁止|定时|渠道|牢记|永久|余额|阁下|本站|刷新|导航|建议|重置|以下|过滤|⚠️|@|t\.me\/\+|\bexpire\b|\bhttps?:\/\/|\.com|\btraffic\b/iu;

// 屏蔽代理QUIC流量
const blockForeignQuicRules = [
  'AND,((NETWORK,UDP),(DST-PORT,443),(NOT,((OR,((RULE-SET,cn),(RULE-SET,cn_ip,no-resolve)))))),REJECT',
];

// 定义直连节点
const directProxyConfigs = [
  {
    name: '🇨🇳 直连 | 双栈',
    type: 'direct',
  },
  {
    name: '🇨🇳 直连 | IPv4优先',
    type: 'direct',
    'ip-version': 'ipv4-prefer',
  },
  {
    name: '🇨🇳 直连 | IPv6优先',
    type: 'direct',
    'ip-version': 'ipv6-prefer',
  },
  {
    name: '🇨🇳 直连 | 仅IPv4',
    type: 'direct',
    'ip-version': 'ipv4',
  },
  {
    name: '🇨🇳 直连 | 仅IPv6',
    type: 'direct',
    'ip-version': 'ipv6',
  },
];

// 图标 URL 公共前缀
const iconBaseUrl = 'https://fastly.jsdelivr.net/gh/AIsouler/MyClash@main/Icons/svg/';

// 规则集 URL 公共前缀
const ruleSetBaseUrl = 'https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/';

// 定义节点策略组（地区 / 倍率 / 家宽）
const lowRateGroupName = '低倍率节点';
const highRateGroupName = '高倍率节点';
const homeGroupName = '家宽节点';

const nodeGroupConfigs = [
  {
    name: '香港',
    type: 'region',
    flag: '🇭🇰',
    regex: /🇭🇰|香港|(?<![A-Za-z])HKG?(?![A-Za-z])|hong\s*kong/i,
    icon: `${iconBaseUrl}HongKong.svg`,
  },
  {
    name: '日本',
    type: 'region',
    flag: '🇯🇵',
    regex: /🇯🇵|日本|东京|大阪|京都|(?<![A-Za-z])JPN?(?![A-Za-z])|japan/i,
    icon: `${iconBaseUrl}Japan.svg`,
  },
  {
    name: '美国',
    type: 'region',
    flag: '🇺🇸',
    regex:
      /🇺🇸|美国|纽约|洛杉矶|旧金山|芝加哥|休斯顿|迈阿密|西雅图|波士顿|华盛顿|拉斯维加斯|圣何塞|(?<![A-Za-z])USA?(?![A-Za-z])|america|united\s*states/i,
    icon: `${iconBaseUrl}America.svg`,
  },
  {
    name: '新加坡',
    type: 'region',
    flag: '🇸🇬',
    regex: /🇸🇬|新加坡|狮城|(?<![A-Za-z])SGP?(?![A-Za-z])|singapore/i,
    icon: `${iconBaseUrl}Singapore.svg`,
  },
  {
    name: '台湾',
    type: 'region',
    flag: '🇹🇼',
    regex: /🇹🇼|台湾|台北|高雄|(?<![A-Za-z])TWN?(?![A-Za-z])|taiwan/i,
    icon: `${iconBaseUrl}Taiwan.svg`,
  },
  {
    name: '韩国',
    type: 'region',
    flag: '🇰🇷',
    regex: /🇰🇷|韩国|南韩|首尔|釜山|(?<![A-Za-z])(?:KR|KOR)(?![A-Za-z])|korea/i,
    icon: `${iconBaseUrl}Korea.svg`,
  },
  {
    name: '英国',
    type: 'region',
    flag: '🇬🇧',
    regex:
      /🇬🇧|英国|伦敦|曼彻斯特|(?<![A-Za-z])UK(?![A-Za-z])|(?:^|[^\d\s])\s*(?<![A-Za-z])GBR?(?![A-Za-z])|united\s*kingdom|britain|england/i,
    icon: `${iconBaseUrl}UnitedKingdom.svg`,
  },
  {
    name: '法国',
    type: 'region',
    flag: '🇫🇷',
    regex: /🇫🇷|法国|巴黎|马赛|(?<![A-Za-z])FRA?(?![A-Za-z])|france/i,
    icon: `${iconBaseUrl}France.svg`,
  },
  {
    name: '德国',
    type: 'region',
    flag: '🇩🇪',
    regex: /🇩🇪|德国|柏林|慕尼黑|法兰克福|(?<![A-Za-z])DEU?(?![A-Za-z])|germany/i,
    icon: `${iconBaseUrl}Germany.svg`,
  },
  {
    name: '加拿大',
    type: 'region',
    flag: '🇨🇦',
    regex: /🇨🇦|加拿大|多伦多|温哥华|蒙特利尔|(?<![A-Za-z])CAN?(?![A-Za-z])|canada/i,
    icon: `${iconBaseUrl}Canada.svg`,
  },
  {
    name: '澳大利亚',
    type: 'region',
    flag: '🇦🇺',
    regex: /🇦🇺|澳大利亚|澳洲|悉尼|墨尔本|布里斯班|珀斯|(?<![A-Za-z])AUS?(?![A-Za-z])|australia/i,
    icon: `${iconBaseUrl}Australia.svg`,
  },
  {
    name: '俄罗斯',
    type: 'region',
    flag: '🇷🇺',
    regex: /🇷🇺|俄罗斯|俄国|莫斯科|圣彼得堡|(?<![A-Za-z])RUS?(?![A-Za-z])|russia/i,
    icon: `${iconBaseUrl}Russia.svg`,
  },
  {
    name: '印度',
    type: 'region',
    flag: '🇮🇳',
    regex: /🇮🇳|印度|孟买|新德里|班加罗尔|(?<![A-Za-z])IND?(?![A-Za-z])|india/i,
    icon: `${iconBaseUrl}India.svg`,
  },
  {
    name: '马来西亚',
    type: 'region',
    flag: '🇲🇾',
    regex: /🇲🇾|马来西亚|吉隆坡|(?<![A-Za-z])MYS?(?![A-Za-z])|malaysia/i,
    icon: `${iconBaseUrl}Malaysia.svg`,
  },

  {
    name: lowRateGroupName,
    type: 'rate',
    regex:
      /^(?!.*(?:剩|期)).*(?:(?<![\d.])0(\.[0-5]|[*×✕✖⨯⨉x倍]))|(?:[*×✕✖⨯⨉x]0(?:\s|$))|低倍|实验性|(?<![A-Za-z])free(?![A-Za-z])/i,
    icon: `${iconBaseUrl}Available.svg`,
  },
  {
    name: highRateGroupName,
    type: 'rate',
    regex:
      /(?:[*×✕✖⨯⨉x](?:[2-9]\d*|[1-9]\d+)(?:\.\d+)?)|(?:(?<![\d.])(?:[2-9]\d*|[1-9]\d+)(?:\.\d+)?(?:倍|[*×✕✖⨯⨉x]))/i,
    icon: `${iconBaseUrl}Airport.svg`,
  },

  {
    name: homeGroupName,
    type: 'home',
    regex: /家宽|住宅|原生\s*IP|家庭宽带|\bISP\b|\bRES\b|residential/i,
    icon: `${iconBaseUrl}Home.svg`,
  },
];

// Rule Providers 通用配置
const domainRuleProviderBase = {
  type: 'http',
  format: 'mrs',
  interval: 86400,
  behavior: 'domain',
};
const ipCidrRuleProviderBase = {
  type: 'http',
  format: 'mrs',
  interval: 86400,
  behavior: 'ipcidr',
};

// 定义基础 Rule Providers
const baseRuleProviders = {
  // --- 直连规则集 ---

  private: {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/private.mrs`,
    path: './ruleset/private.mrs',
    'path-in-bundle': 'geo/geosite/private.mrs',
  },
  private_ip: {
    ...ipCidrRuleProviderBase,
    url: `${ruleSetBaseUrl}geoip/private.mrs`,
    path: './ruleset/private_ip.mrs',
    'path-in-bundle': 'geo/geoip/private.mrs',
  },
  games_cn: {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/category-games@cn.mrs`,
    path: './ruleset/category-games@cn.mrs',
    'path-in-bundle': 'geo/geosite/category-games@cn.mrs',
  },
  games_download_cn: {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/category-game-platforms-download@cn.mrs`,
    path: './ruleset/category-game-platforms-download@cn.mrs',
    'path-in-bundle': 'geo/geosite/category-game-platforms-download@cn.mrs',
  },
  synology: {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/synology.mrs`,
    path: './ruleset/synology.mrs',
    'path-in-bundle': 'geo/geosite/synology.mrs',
  },
  nvidia_cn: {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/nvidia@cn.mrs`,
    path: './ruleset/nvidia@cn.mrs',
    'path-in-bundle': 'geo/geosite/nvidia@cn.mrs',
  },
  apple_cn: {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/apple@cn.mrs`,
    path: './ruleset/apple@cn.mrs',
    'path-in-bundle': 'geo/geosite/apple@cn.mrs',
  },
  microsoft_cn: {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/microsoft@cn.mrs`,
    path: './ruleset/microsoft@cn.mrs',
    'path-in-bundle': 'geo/geosite/microsoft@cn.mrs',
  },
  'geolocation-cn': {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/geolocation-cn.mrs`,
    path: './ruleset/geolocation-cn.mrs',
    'path-in-bundle': 'geo/geosite/geolocation-cn.mrs',
  },
  cn_ip: {
    ...ipCidrRuleProviderBase,
    url: `${ruleSetBaseUrl}geoip/cn.mrs`,
    path: './ruleset/cn_ip.mrs',
    'path-in-bundle': 'geo/geoip/cn.mrs',
  },

  // --- 代理规则集 ---

  'geolocation-!cn': {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/geolocation-!cn.mrs`,
    path: './ruleset/geolocation-!cn.mrs',
    'path-in-bundle': 'geo/geosite/geolocation-!cn.mrs',
  },

  // --- 其他规则集 ---

  fakeip_filter: {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/fakeip-filter.mrs`,
    path: './ruleset/fakeip-filter.mrs',
    'path-in-bundle': 'geo/geosite/fakeip-filter.mrs',
  },
  cn: {
    ...domainRuleProviderBase,
    url: `${ruleSetBaseUrl}geosite/cn.mrs`,
    path: './ruleset/cn.mrs',
    'path-in-bundle': 'geo/geosite/cn.mrs',
  },
};

// 策略组公共配置
const groupBaseOption = {
  timeout: 5000,
  url: 'https://captive.apple.com',
  'max-failed-times': 3,
  'empty-fallback': 'REJECT',
};

// select策略组通用配置
const selectBaseOption = {
  ...groupBaseOption,
  type: 'select',
};

// url-test策略组通用配置
const urlTestBaseOption = {
  ...groupBaseOption,
  type: 'url-test',
  interval: 600,
  lazy: true,
  tolerance: 30,
  'exclude-type': 'direct',
  icon: `${iconBaseUrl}Auto.svg`,
  hidden: true,
};

// 定义基础策略组配置
const baseGroupConfigs = [
  {
    name: '手动选择',
    baseOption: selectBaseOption,
    icon: `${iconBaseUrl}Static.svg`,
  },
  {
    name: '自动选择',
    baseOption: urlTestBaseOption,
    icon: `${iconBaseUrl}Auto.svg`,
  },
];

// 定义分流策略组配置
const functionalGroupConfigs = [
  {
    name: 'FCM',
    baseOption: selectBaseOption,
    direct: true,
    defaultSelected: '直连',
    providers: {
      googlefcm: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/googlefcm.mrs`,
        path: './ruleset/googlefcm.mrs',
        'path-in-bundle': 'geo/geosite/googlefcm.mrs',
      },
    },
    icon: `${iconBaseUrl}Fcm.svg`,
    rules: ['RULE-SET,googlefcm,FCM'],
  },
  {
    name: 'YouTube',
    baseOption: selectBaseOption,
    providers: {
      youtube: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/youtube.mrs`,
        path: './ruleset/youtube.mrs',
        'path-in-bundle': 'geo/geosite/youtube.mrs',
      },
    },
    icon: `${iconBaseUrl}YouTube.svg`,
    rules: ['RULE-SET,youtube,YouTube'],
  },
  {
    name: 'Google',
    baseOption: selectBaseOption,
    providers: {
      google: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/google.mrs`,
        path: './ruleset/google.mrs',
        'path-in-bundle': 'geo/geosite/google.mrs',
      },
      google_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/google.mrs`,
        path: './ruleset/google_ip.mrs',
        'path-in-bundle': 'geo/geoip/google.mrs',
      },
    },
    icon: `${iconBaseUrl}Google.svg`,
    rules: ['RULE-SET,google,Google'],
    ipRules: ['RULE-SET,google_ip,Google'],
  },
  {
    name: 'AI',
    baseOption: selectBaseOption,
    defaultSelected: '美国',
    providers: {
      ai: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/category-ai-!cn.mrs`,
        path: './ruleset/ai.mrs',
        'path-in-bundle': 'geo/geosite/category-ai-!cn.mrs',
      },
    },
    icon: `${iconBaseUrl}OpenAI.svg`,
    rules: [
      'RULE-SET,ai,AI',
      'DOMAIN,cdn.usefathom.com,AI',
      'DOMAIN-SUFFIX,intercom.io,AI',
      'DOMAIN-SUFFIX,intercomcdn.com,AI',
    ],
  },
  {
    name: 'GitHub',
    baseOption: selectBaseOption,
    providers: {
      github: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/github.mrs`,
        path: './ruleset/github.mrs',
        'path-in-bundle': 'geo/geosite/github.mrs',
      },
    },
    icon: `${iconBaseUrl}GitHub.svg`,
    rules: ['RULE-SET,github,GitHub'],
  },
  {
    name: 'Microsoft',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      microsoft: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/microsoft.mrs`,
        path: './ruleset/microsoft.mrs',
        'path-in-bundle': 'geo/geosite/microsoft.mrs',
      },
      microsoft_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/microsoft.mrs`,
        path: './ruleset/microsoft_ip.mrs',
        'path-in-bundle': 'geo/geoip/microsoft.mrs',
      },
    },
    icon: `${iconBaseUrl}Microsoft.svg`,
    rules: ['RULE-SET,microsoft,Microsoft'],
    ipRules: ['RULE-SET,microsoft_ip,Microsoft'],
  },
  {
    name: 'Apple',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      apple: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/apple.mrs`,
        path: './ruleset/apple.mrs',
        'path-in-bundle': 'geo/geosite/apple.mrs',
      },
      apple_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/apple.mrs`,
        path: './ruleset/apple_ip.mrs',
        'path-in-bundle': 'geo/geoip/apple.mrs',
      },
    },
    icon: `${iconBaseUrl}Apple.svg`,
    rules: ['RULE-SET,apple,Apple'],
    ipRules: ['RULE-SET,apple_ip,Apple'],
  },
  {
    name: 'Telegram',
    baseOption: selectBaseOption,
    providers: {
      telegram: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/telegram.mrs`,
        path: './ruleset/telegram.mrs',
        'path-in-bundle': 'geo/geosite/telegram.mrs',
      },
      telegram_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/telegram.mrs`,
        path: './ruleset/telegram_ip.mrs',
        'path-in-bundle': 'geo/geoip/telegram.mrs',
      },
    },
    icon: `${iconBaseUrl}Telegram.svg`,
    rules: ['RULE-SET,telegram,Telegram'],
    ipRules: ['RULE-SET,telegram_ip,Telegram'],
  },
  {
    name: 'Steam',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      steam: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/steam.mrs`,
        path: './ruleset/steam.mrs',
        'path-in-bundle': 'geo/geosite/steam.mrs',
      },
      steam_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/steam.mrs`,
        path: './ruleset/steam_ip.mrs',
        'path-in-bundle': 'geo/geoip/steam.mrs',
      },
    },
    icon: `${iconBaseUrl}Steam.svg`,
    rules: ['RULE-SET,steam,Steam'],
    ipRules: ['RULE-SET,steam_ip,Steam'],
  },
  {
    name: 'TikTok',
    baseOption: selectBaseOption,
    defaultSelected: '日本',
    providers: {
      tiktok: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/tiktok.mrs`,
        path: './ruleset/tiktok.mrs',
        'path-in-bundle': 'geo/geosite/tiktok.mrs',
      },
      tiktok_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/tiktok.mrs`,
        path: './ruleset/tiktok_ip.mrs',
        'path-in-bundle': 'geo/geoip/tiktok.mrs',
      },
    },
    icon: `${iconBaseUrl}TikTok.svg`,
    rules: ['RULE-SET,tiktok,TikTok'],
    ipRules: ['RULE-SET,tiktok_ip,TikTok'],
  },
  {
    name: 'Twitter',
    baseOption: selectBaseOption,
    providers: {
      twitter: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/twitter.mrs`,
        path: './ruleset/twitter.mrs',
        'path-in-bundle': 'geo/geosite/twitter.mrs',
      },
      twitter_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/twitter.mrs`,
        path: './ruleset/twitter_ip.mrs',
        'path-in-bundle': 'geo/geoip/twitter.mrs',
      },
    },
    icon: `${iconBaseUrl}Twitter.svg`,
    rules: ['RULE-SET,twitter,Twitter'],
    ipRules: ['RULE-SET,twitter_ip,Twitter'],
  },
  {
    name: 'Meta',
    baseOption: selectBaseOption,
    providers: {
      meta: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/meta.mrs`,
        path: './ruleset/meta.mrs',
        'path-in-bundle': 'geo/geosite/meta.mrs',
      },
      facebook_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/facebook.mrs`,
        path: './ruleset/facebook_ip.mrs',
        'path-in-bundle': 'geo/geoip/facebook.mrs',
      },
    },
    icon: `${iconBaseUrl}Meta.svg`,
    rules: ['RULE-SET,meta,Meta'],
    ipRules: ['RULE-SET,facebook_ip,Meta'],
  },
  {
    name: 'Netflix',
    baseOption: selectBaseOption,
    providers: {
      netflix: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/netflix.mrs`,
        path: './ruleset/netflix.mrs',
        'path-in-bundle': 'geo/geosite/netflix.mrs',
      },
      netflix_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/netflix.mrs`,
        path: './ruleset/netflix_ip.mrs',
        'path-in-bundle': 'geo/geoip/netflix.mrs',
      },
    },
    icon: `${iconBaseUrl}Netflix.svg`,
    rules: ['RULE-SET,netflix,Netflix'],
    ipRules: ['RULE-SET,netflix_ip,Netflix'],
  },
  {
    name: 'Emby',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      emby: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/category-emby.mrs`,
        path: './ruleset/emby.mrs',
        'path-in-bundle': 'geo/geosite/category-emby.mrs',
      },
    },
    icon: `${iconBaseUrl}Emby.svg`,
    rules: [
      'PROCESS-NAME,com.mountains.hills,Emby',
      'PROCESS-NAME,com.hamhub.app,Emby',
      'PROCESS-NAME,com.oumi.utility.media.hub,Emby',
      'PROCESS-NAME,com.feifeiduck.capyplayer,Emby',
      'PROCESS-NAME,com.attempt.afusekt,Emby',
      'PROCESS-NAME,com.hush.yamby,Emby',
      'PROCESS-NAME,com.railux.mobile,Emby',
      'PROCESS-NAME,com.yumilo.player,Emby',
      'PROCESS-NAME,HillsLite.exe,Emby',
      'PROCESS-NAME,HillsPlayer.exe,Emby',
      'RULE-SET,emby,Emby',
    ],
  },
  {
    name: 'Spotify',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      spotify: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/spotify.mrs`,
        path: './ruleset/spotify.mrs',
        'path-in-bundle': 'geo/geosite/spotify.mrs',
      },
      spotify_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/spotify.mrs`,
        path: './ruleset/spotify_ip.mrs',
        'path-in-bundle': 'geo/geoip/spotify.mrs',
      },
    },
    icon: `${iconBaseUrl}Spotify.svg`,
    rules: ['RULE-SET,spotify,Spotify'],
    ipRules: ['RULE-SET,spotify_ip,Spotify'],
  },
  {
    name: 'Cloudflare',
    baseOption: selectBaseOption,
    providers: {
      cloudflare: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/cloudflare.mrs`,
        path: './ruleset/cloudflare.mrs',
        'path-in-bundle': 'geo/geosite/cloudflare.mrs',
      },
      cloudflare_ip: {
        ...ipCidrRuleProviderBase,
        url: `${ruleSetBaseUrl}geoip/cloudflare.mrs`,
        path: './ruleset/cloudflare_ip.mrs',
        'path-in-bundle': 'geo/geoip/cloudflare.mrs',
      },
    },
    icon: `${iconBaseUrl}Cloudflare.svg`,
    rules: ['RULE-SET,cloudflare,Cloudflare'],
    ipRules: ['RULE-SET,cloudflare_ip,Cloudflare'],
  },
  {
    name: 'Reddit',
    baseOption: selectBaseOption,
    providers: {
      reddit: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/reddit.mrs`,
        path: './ruleset/reddit.mrs',
        'path-in-bundle': 'geo/geosite/reddit.mrs',
      },
    },
    icon: `${iconBaseUrl}Reddit.svg`,
    rules: ['RULE-SET,reddit,Reddit'],
  },
  {
    name: 'Line',
    baseOption: selectBaseOption,
    providers: {
      line: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/line.mrs`,
        path: './ruleset/line.mrs',
        'path-in-bundle': 'geo/geosite/line.mrs',
      },
    },
    icon: `${iconBaseUrl}Line.svg`,
    rules: ['RULE-SET,line,Line'],
  },
  {
    name: 'PikPak',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      pikpak: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/pikpak.mrs`,
        path: './ruleset/pikpak.mrs',
        'path-in-bundle': 'geo/geosite/pikpak.mrs',
      },
    },
    icon: `${iconBaseUrl}PikPak.svg`,
    rules: ['RULE-SET,pikpak,PikPak'],
  },
  {
    name: 'Crypto',
    baseOption: selectBaseOption,
    defaultSelected: '日本',
    providers: {
      cryptocurrency: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/category-cryptocurrency.mrs`,
        path: './ruleset/cryptocurrency.mrs',
        'path-in-bundle': 'geo/geosite/category-cryptocurrency.mrs',
      },
    },
    icon: `${iconBaseUrl}Bitcoin.svg`,
    rules: ['RULE-SET,cryptocurrency,Crypto'],
  },
  {
    name: 'PayPal',
    baseOption: selectBaseOption,
    defaultSelected: '美国',
    providers: {
      paypal: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/paypal.mrs`,
        path: './ruleset/paypal.mrs',
        'path-in-bundle': 'geo/geosite/paypal.mrs',
      },
    },
    icon: `${iconBaseUrl}PayPal.svg`,
    rules: ['RULE-SET,paypal,PayPal'],
  },
  {
    name: 'EHentai',
    baseOption: selectBaseOption,
    direct: true,
    defaultSelected: '美国',
    providers: {
      ehentai: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/ehentai.mrs`,
        path: './ruleset/ehentai.mrs',
        'path-in-bundle': 'geo/geosite/ehentai.mrs',
      },
    },
    icon: `${iconBaseUrl}EHentai.svg`,
    rules: ['RULE-SET,ehentai,EHentai'],
  },
  {
    name: 'Patreon',
    baseOption: selectBaseOption,
    defaultSelected: '香港',
    providers: {
      patreon: {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/patreon.mrs`,
        path: './ruleset/patreon.mrs',
        'path-in-bundle': 'geo/geosite/patreon.mrs',
      },
    },
    icon: `${iconBaseUrl}Patreon.svg`,
    rules: ['RULE-SET,patreon,Patreon'],
  },
  {
    name: 'AdBlock',
    baseOption: selectBaseOption,
    reject: true,
    priority: true,
    providers: {
      'category-ads': {
        ...domainRuleProviderBase,
        url: `${ruleSetBaseUrl}geosite/category-ads.mrs`,
        path: './ruleset/category-ads.mrs',
        'path-in-bundle': 'geo/geosite/category-ads.mrs',
      },
    },
    icon: `${iconBaseUrl}AdBlock.svg`,
    rules: ['RULE-SET,category-ads,AdBlock'],
  },
];

// 定义 Bettbox 图形化界面策略组配置（基础策略组 + 分流策略组 + 节点策略组）
const serviceConfigs = [...baseGroupConfigs, ...functionalGroupConfigs, ...nodeGroupConfigs];

/**
 * 适配 Bettbox 策略组开关
 * 声明哪些开关属于策略组：基础策略组 + 全部分流策略组 + 节点策略组（地区 / 低倍率 / 高倍率 / 家宽）。
 */
Compatible_With_Bettbox.policyGroupOptions = serviceConfigs.map((svc) => svc.name);

// ---节点过滤、重命名及验证---

/**
 * 零宽/不可见字符：部分机场会在节点名中逐字符插入这类字符（如 H\u200BK），会打断地区、倍率等正则匹配。
 *
 * 刻意排除两类「有语义」的字符，避免误伤：
 * - U+200C / U+200D（ZWNJ / ZWJ）：参与连字与 emoji 组合，删掉会改变字形；
 * - U+FE00–U+FE0F 及 U+E0100–U+E01EF（变体选择符）：控制 emoji 呈现方式。
 * 其余零宽/不可见字符不含任何语义，只用于干扰匹配，匹配与输出节点名时均会剥离。
 */
const invisibleCharsRegex = /[\u00AD\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u115F\u1160\u3164\uFFA0]/g;

/**
 * 剥离节点名中的零宽/不可见字符：用于正则匹配，也用于输出前标准化节点名
 *
 * @param {string} name 节点原始名称（非字符串原样返回）
 */
function toMatchableName(name) {
  return typeof name === 'string' ? name.replace(invisibleCharsRegex, '') : name;
}

/**
 * 节点匹配缓存，避免重复执行正则
 */
const nodeGroupMatchCache = new Map();

/**
 * 获取节点名命中的节点策略组定义列表（带缓存），入参需为已剥离零宽/不可见字符的名称
 *
 * @param {string} proxyName 已剥离零宽/不可见字符的节点名称
 */
function getMatchedNodeGroups(proxyName) {
  if (nodeGroupMatchCache.has(proxyName)) {
    return nodeGroupMatchCache.get(proxyName);
  }

  const matchedNodeGroups = nodeGroupConfigs.filter((group) => group.regex.test(proxyName));
  nodeGroupMatchCache.set(proxyName, matchedNodeGroups);

  return matchedNodeGroups;
}

// 国旗 emoji（两个区域指示符）
const flagRegex = /[\u{1F1E6}-\u{1F1FF}]{2}/u;

/**
 * 标准化节点名称：剥离零宽/不可见字符、补全地区国旗、折叠多余空格，并预缓存匹配结果
 * 剥离后为空白（如名称仅含零宽/不可见字符）时保留原名兜底，避免空节点名进入配置
 *
 * @param {object} proxy 代理节点配置对象（需含 name 字段）
 */
function normalizeProxyName(proxy) {
  const originalName = proxy.name;
  const strippedName = toMatchableName(originalName);
  if (!strippedName.trim()) return proxy;

  const flag = strippedName.match(flagRegex)?.[0];

  const nameWithoutFlag = (flag ? strippedName.replace(flag, '') : strippedName).replace(/\s+/g, ' ').trim();

  const matchedNodeGroups = getMatchedNodeGroups(strippedName);

  const regionFlag = flag || matchedNodeGroups.find((group) => group.flag)?.flag;

  const normalizedName = regionFlag
    ? nameWithoutFlag
      ? `${regionFlag} ${nameWithoutFlag}`
      : regionFlag
    : nameWithoutFlag;

  if (normalizedName !== originalName) {
    nodeGroupMatchCache.set(normalizedName, matchedNodeGroups);
  }

  return normalizedName === originalName ? proxy : { ...proxy, name: normalizedName };
}

/**
 * 修复 dialer-proxy 引用：目标被重命名则更新，为空、被移除、不存在或指向自身则删除引用
 *
 * @param {object} proxy 代理节点配置对象
 * @param {Map<string, string>} renameMap 旧名称到标准化后新名称的映射
 * @param {Set<string>} normalizedProxyNames 标准化后仍保留的节点名称集合
 */
function fixDialerProxy(proxy, renameMap, normalizedProxyNames) {
  const rawTarget = proxy['dialer-proxy'];
  if (rawTarget === undefined) return proxy;

  if (typeof rawTarget === 'string') {
    const target = rawTarget.trim();
    if (target.length > 0) {
      const mapped = renameMap.get(target) ?? renameMap.get(rawTarget);
      const resolved = mapped ?? target;
      if ((mapped !== undefined || normalizedProxyNames.has(target)) && resolved !== proxy.name) {
        if (mapped === undefined && target === rawTarget) return proxy;
        return { ...proxy, 'dialer-proxy': resolved };
      }
    }
  }

  const copy = { ...proxy };
  delete copy['dialer-proxy'];
  return copy;
}

/**
 * 读取代理 IP 版本偏好：仅其中一个开关开启时返回对应偏好，
 * 同时开启或同时关闭时返回 null（不应用任何偏好，节点保持原样）
 */
function getIpVersionPreference() {
  const ipv4PreferEnabled = ruleOptionsEnable.代理IPV4优先;
  const ipv6PreferEnabled = ruleOptionsEnable.代理IPV6优先;

  if (ipv4PreferEnabled && !ipv6PreferEnabled) return 'ipv4-prefer';
  if (ipv6PreferEnabled && !ipv4PreferEnabled) return 'ipv6-prefer';
  return null;
}

/**
 * 过滤并标准化节点：剔除缺少有效 name 及 direct/reject/rematch/dns 类型节点，按配置过滤低/高倍率节点与非地区信息节点，去重、修复 dialer-proxy 引用，空列表时抛错
 *
 * @param {object} config 机场订阅原始配置（读取 proxies 列表）
 */
function filterAndNormalizeProxies(config) {
  nodeGroupMatchCache.clear();

  const filterLowRateProxiesEnabled = ruleOptionsEnable.过滤低倍率节点;
  const filterHighRateProxiesEnabled = ruleOptionsEnable.过滤高倍率节点;
  const filterNonRegionProxiesEnabled = ruleOptionsEnable.过滤非地区节点;

  const originalProxies = Array.isArray(config.proxies) ? config.proxies : [];

  const normalizedCandidates = [];

  for (const proxy of originalProxies) {
    if (typeof proxy?.name !== 'string' || !proxy.name.trim()) continue;

    const type = String(proxy.type ?? '').toLowerCase();
    if (type === 'direct' || type === 'reject' || type === 'rematch' || type === 'dns') continue;

    normalizedCandidates.push({ rawName: proxy.name, proxy: normalizeProxyName(proxy) });
  }

  const filteredCandidates = normalizedCandidates.filter(({ proxy }) => {
    const matchedNodeGroups = getMatchedNodeGroups(proxy.name);
    const isRateFiltered =
      (filterLowRateProxiesEnabled && matchedNodeGroups.some((group) => group.name === lowRateGroupName)) ||
      (filterHighRateProxiesEnabled && matchedNodeGroups.some((group) => group.name === highRateGroupName));

    if (isRateFiltered) return false;

    if (!filterNonRegionProxiesEnabled) return true;

    const isRegionProxy = matchedNodeGroups.some((group) => group.type === 'region');

    return isRegionProxy || !excludeRegex.test(proxy.name);
  });

  const renameMap = new Map();
  const normalizedProxies = [];
  const uniqueNames = new Set();

  for (const { rawName, proxy: normalized } of filteredCandidates) {
    if (normalized.name !== rawName) {
      renameMap.set(rawName, normalized.name);
    }
    if (!uniqueNames.has(normalized.name)) {
      uniqueNames.add(normalized.name);
      normalizedProxies.push(normalized);
    }
  }

  const normalizedProxyNames = new Set(normalizedProxies.map((proxy) => proxy.name));

  const filteredProxies = normalizedProxies.map((proxy) => fixDialerProxy(proxy, renameMap, normalizedProxyNames));

  if (!filteredProxies.length) {
    throw new Error('配置文件中未找到任何代理节点，请使用机场提供的配置文件进行覆写');
  }

  const ipVersionPreference = getIpVersionPreference();
  if (ipVersionPreference) {
    return filteredProxies.map((proxy) =>
      proxy['ip-version'] === ipVersionPreference ? proxy : { ...proxy, 'ip-version': ipVersionPreference },
    );
  }

  return filteredProxies;
}

// ---构建节点策略组（地区/倍率/家宽/其他）---

/**
 * 构建单个节点策略组（地区/倍率/家宽/其他），可附带“名称-自动选择”组
 *
 * @param {string} name 策略组名称
 * @param {string} icon 策略组图标 URL
 * @param {string[]} proxyNames 组内代理节点名称列表
 */
function createNodeGroup(name, icon, proxyNames) {
  const generateAutoSelectEnabled = ruleOptionsEnable.生成节点自动选择组;
  const hideManualSelectGroupEnabled = ruleOptionsEnable.隐藏节点手动选择组;

  if (generateAutoSelectEnabled) {
    const urlTestName = `${name}-自动选择`;
    return [
      {
        ...selectBaseOption,
        name,
        icon,
        proxies: [urlTestName, ...proxyNames],
        hidden: hideManualSelectGroupEnabled,
      },
      {
        ...urlTestBaseOption,
        name: urlTestName,
        proxies: proxyNames,
      },
    ];
  }
  return [
    {
      ...selectBaseOption,
      name,
      icon,
      proxies: proxyNames,
      hidden: hideManualSelectGroupEnabled,
    },
  ];
}

/**
 * 将节点按地区/倍率/家宽归类，构建对应节点策略组与“其他节点”组
 *
 * @param {object[]} filteredProxies 过滤并标准化后的订阅节点列表
 * @param {object[]} customProxies 标准化后的自定义节点列表
 */
function buildNodeGroups(filteredProxies, customProxies) {
  const isNodeGroupEnabled = (group) => Boolean(ruleOptionsEnable[group.name]);

  const proxyNamesByNodeGroup = Object.fromEntries(nodeGroupConfigs.map(({ name }) => [name, []]));
  const otherProxyNames = [];

  for (const proxy of [...filteredProxies, ...customProxies]) {
    const matchedNodeGroups = getMatchedNodeGroups(proxy.name);
    const isRegionProxy = matchedNodeGroups.some((group) => group.type === 'region' && isNodeGroupEnabled(group));

    for (const group of matchedNodeGroups) {
      proxyNamesByNodeGroup[group.name].push(proxy.name);
    }

    if (!isRegionProxy) {
      otherProxyNames.push(proxy.name);
    }
  }

  const generatedNodeGroups = nodeGroupConfigs
    .filter((group) => proxyNamesByNodeGroup[group.name].length > 0 && isNodeGroupEnabled(group))
    .flatMap((group) => createNodeGroup(group.name, group.icon, proxyNamesByNodeGroup[group.name]));

  if (otherProxyNames.length > 0) {
    generatedNodeGroups.push(...createNodeGroup('其他节点', `${iconBaseUrl}WorldMap.svg`, otherProxyNames));
  }

  return generatedNodeGroups;
}

// ---构建自定义节点组---

/**
 * 处理自定义节点：校验并标准化名称（缺少有效 name 时抛错）、与已有节点重名时添加“自建-”前缀、内部去重，
 * 并构建自定义节点组（启用“链式代理”时名为“链式落地”，否则为“自建节点”）。
 * 自定义节点不参与订阅节点过滤，也不参与 hosts 改写及 DNS 域名处理。
 * 未启用“链式代理”时移除自定义节点的 dialer-proxy 参数（启用时统一指向“链式中转”）。
 *
 * @param {object[]} filteredProxies 过滤并标准化后的订阅节点列表（用于重名判断）
 * @param {object[]} [customProxyList=customProxyConfigs] 自定义节点配置列表，默认取脚本顶部的静态配置
 */
function buildCustomGroup(filteredProxies, customProxyList = customProxyConfigs) {
  const chainEnabled = ruleOptionsEnable.链式代理;

  if (!customProxyList.length) {
    if (chainEnabled) {
      throw new Error('启用失败，请在脚本中添加自定义节点后尝试');
    }
    return { customProxies: [], customProxyNames: [], customNodeGroup: null };
  }

  const usedNames = new Set(filteredProxies.map((proxy) => proxy.name));
  const customPrefix = '自建-';
  const customProxies = [];

  for (const [index, proxy] of customProxyList.entries()) {
    if (typeof proxy?.name !== 'string' || !proxy.name.trim()) {
      throw new Error(`自定义节点配置无效：第 ${index + 1} 个节点缺少有效的 name`);
    }

    const normalized = normalizeProxyName(proxy);
    let name = normalized.name;
    while (usedNames.has(name)) {
      const flag = name.match(flagRegex)?.[0];
      name = flag ? `${flag} ${customPrefix}${name.slice(flag.length).trim()}` : `${customPrefix}${name}`;
    }
    usedNames.add(name);

    let customProxy = name === normalized.name ? normalized : { ...normalized, name };
    if (chainEnabled) {
      if (customProxy['dialer-proxy'] !== dialerProxyName) {
        customProxy = { ...customProxy, 'dialer-proxy': dialerProxyName };
      }
    } else if ('dialer-proxy' in customProxy) {
      customProxy = { ...customProxy };
      delete customProxy['dialer-proxy'];
    }
    customProxies.push(customProxy);
  }

  const customProxyNames = customProxies.map((proxy) => proxy.name);

  const customNodeGroup = {
    ...selectBaseOption,
    name: chainEnabled ? '链式落地' : '自建节点',
    proxies: customProxyNames,
    icon: `${iconBaseUrl}Server.svg`,
  };

  return {
    customProxies,
    customProxyNames,
    customNodeGroup,
  };
}

// ---构建基础策略组和分流策略组---

/**
 * 构建极简国内外分流模式下的基础策略组与 GLOBAL（默认代理、自动选择、直连）
 *
 * @param {string[]} allProxyNames 全部订阅节点与自定义节点名称列表
 * @param {string[]} customNodeGroupNames 自定义节点策略组名称列表
 * @param {object|null} chainGroup 链式中转策略组（未启用链式代理时为 null）
 */
function buildMinimalFunctionalGroups(allProxyNames, customNodeGroupNames, chainGroup) {
  const autoSelectGroupEnabled = ruleOptionsEnable.自动选择;

  const defaultGroup = {
    ...selectBaseOption,
    name: '默认代理',
    proxies: [...allProxyNames, ...(autoSelectGroupEnabled ? ['自动选择'] : [])],
    icon: `${iconBaseUrl}Proxy.svg`,
  };

  const autoSelectGroup = {
    ...urlTestBaseOption,
    name: '自动选择',
    proxies: allProxyNames,
    hidden: true,
  };

  const directGroup = {
    ...selectBaseOption,
    name: '直连',
    proxies: directProxyConfigs.map((proxy) => proxy.name),
    icon: `${iconBaseUrl}China.svg`,
    hidden: true,
  };

  const globalGroup = {
    ...selectBaseOption,
    name: 'GLOBAL',
    proxies: [
      defaultGroup.name,
      ...customNodeGroupNames,
      ...(chainGroup ? [chainGroup.name] : []),
      ...(autoSelectGroupEnabled ? [autoSelectGroup.name] : []),
      directGroup.name,
    ],
    icon: `${iconBaseUrl}Global.svg`,
  };

  return {
    globalGroup,
    functionalGroups: [defaultGroup, ...(autoSelectGroupEnabled ? [autoSelectGroup] : [])],
    functionalRules: [],
    functionalIpRules: [],
    priorityRules: [],
    finalRuleProviders: { ...baseRuleProviders },
    ruleSetDnsPolicy: {},
    chainGroup,
    directGroup,
  };
}

/**
 * 构建已启用的基础策略组（手动选择 / 自动选择 或 手动选择 / 智能选择），成员为全部节点
 *
 * @param {string[]} allProxyNames 全部订阅节点与自定义节点名称列表
 */
function buildBaseGroups(allProxyNames) {
  return baseGroupConfigs
    .filter((group) => ruleOptionsEnable[group.name])
    .map((group) => ({
      ...group.baseOption,
      name: group.name,
      ...(group.icon && { icon: group.icon }),
      proxies: [...allProxyNames],
    }));
}

/**
 * 构建基础/分流策略组与默认代理、漏网之鱼、直连、GLOBAL 等策略组（链式代理时含“链式中转”），并汇总分流规则、规则集与分流组域名规则集的 DNS 策略
 *
 * @param {object[]} filteredProxies 过滤并标准化后的订阅节点列表
 * @param {object[]} generatedNodeGroups 已生成的地区/倍率/家宽等节点策略组列表
 * @param {object} customInfo 自定义节点汇总信息（customProxyNames、customNodeGroup）
 */
function buildFunctionalGroups(filteredProxies, generatedNodeGroups, customInfo) {
  const minimalModeEnabled = ruleOptionsEnable.极简国内外分流模式;
  const chainEnabled = ruleOptionsEnable.链式代理;

  const { customProxyNames = [], customNodeGroup = null } = customInfo || {};
  const filteredProxyNames = filteredProxies.map((proxy) => proxy.name);
  const allProxyNames = [...filteredProxyNames, ...customProxyNames];
  const customNodeGroupNames = customNodeGroup ? [customNodeGroup.name] : [];

  const chainGroup =
    chainEnabled && customNodeGroup
      ? {
          ...selectBaseOption,
          name: dialerProxyName,
          proxies: filteredProxyNames,
          icon: `${iconBaseUrl}Bypass.svg`,
        }
      : null;

  if (minimalModeEnabled) {
    return buildMinimalFunctionalGroups(allProxyNames, customNodeGroupNames, chainGroup);
  }

  const selectNodeGroupNames = generatedNodeGroups
    .filter((group) => group.type === 'select')
    .map((group) => group.name);
  const baseGroupNames = baseGroupConfigs.filter((group) => ruleOptionsEnable[group.name]).map((group) => group.name);
  const hideManualSelectGroupEnabled = ruleOptionsEnable.隐藏节点手动选择组;
  const addAllNodesToFunctionalGroupsEnabled = ruleOptionsEnable.分流组添加所有节点;

  const functionalGroups = [];
  const functionalRules = [];
  const functionalIpRules = [];
  const priorityRules = [];
  const finalRuleProviders = { ...baseRuleProviders };
  const ruleSetDnsPolicy = {};
  const foreignDnsWithoutSuffix = normalizeDnsList(foreignDns);

  functionalGroups.push({
    ...selectBaseOption,
    name: '默认代理',
    proxies: [...selectNodeGroupNames, ...baseGroupNames, ...customNodeGroupNames],
    icon: `${iconBaseUrl}Proxy.svg`,
  });

  functionalGroups.push(...buildBaseGroups(allProxyNames));

  for (const group of functionalGroupConfigs) {
    if (!ruleOptionsEnable[group.name]) continue;

    (group.priority ? priorityRules : functionalRules).push(...(group.rules || []));
    functionalIpRules.push(...(group.ipRules || []));
    Object.assign(finalRuleProviders, group.providers || {});

    if (!group.reject && !group.direct && group.providers) {
      // 已启用分流组的域名规则集写入 nameserver-policy，DNS 后缀指向该分流组
      const groupDns = foreignDnsWithoutSuffix.map((dns) => `${dns}#${group.name}`);
      for (const [providerName, provider] of Object.entries(group.providers)) {
        if (provider.behavior === 'domain') ruleSetDnsPolicy[`rule-set:${providerName}`] = groupDns;
      }
    }

    const functionalGroupProxyNames = group.reject
      ? ['REJECT', 'REJECT-DROP', 'PASS']
      : [
          '默认代理',
          ...customNodeGroupNames,
          ...baseGroupNames,
          ...selectNodeGroupNames,
          ...(addAllNodesToFunctionalGroupsEnabled ? allProxyNames : []),
          ...(group.direct ? ['直连'] : []),
        ];

    const defaultSelected = functionalGroupProxyNames.includes(group.defaultSelected)
      ? group.defaultSelected
      : undefined;

    functionalGroups.push({
      ...group.baseOption,
      name: group.name,
      ...(group.icon && { icon: group.icon }),
      proxies: functionalGroupProxyNames,
      ...(defaultSelected !== undefined && { 'default-selected': defaultSelected }),
    });
  }

  functionalGroups.push({
    ...selectBaseOption,
    name: '漏网之鱼',
    proxies: ['默认代理', '直连', ...selectNodeGroupNames],
    icon: `${iconBaseUrl}Stack.svg`,
  });

  const directGroup = {
    ...selectBaseOption,
    name: '直连',
    proxies: [...directProxyConfigs.map((proxy) => proxy.name)],
    icon: `${iconBaseUrl}China.svg`,
    hidden: hideManualSelectGroupEnabled,
  };

  const globalGroup = {
    ...selectBaseOption,
    name: 'GLOBAL',
    proxies: [
      ...functionalGroups.map((group) => group.name),
      ...customNodeGroupNames,
      ...(chainGroup ? [chainGroup.name] : []),
      directGroup.name,
      ...generatedNodeGroups.map((group) => group.name),
    ],
    icon: `${iconBaseUrl}Global.svg`,
  };

  return {
    globalGroup,
    functionalGroups,
    functionalRules,
    functionalIpRules,
    priorityRules,
    finalRuleProviders,
    ruleSetDnsPolicy,
    chainGroup,
    directGroup,
  };
}

// ---dns和hosts相关处理---

// 常见的公共 DNS，用于过滤订阅中的公共 DNS：按 IP 与域名关键字分开维护，避免运行时逐条判断
// 公共 DNS 的 IP 列表（IPv4 / IPv6）；IPv6 经 canonicalIp 归一化后精确匹配
const commonDnsIps = new Set(
  [
    // ==================== 国内 ====================

    // 阿里 AliDNS（阿里云）
    '223.5.5.5',
    '223.6.6.6',
    '2400:3200::1',
    '2400:3200:baba::1',

    // 腾讯 DNSPod（腾讯云）
    '119.29.29.29',
    '119.28.28.28',
    '182.254.116.116',
    '182.254.118.118',
    '1.12.12.12',
    '120.53.53.53',
    '2402:4e00::',
    '2402:4e00:1::',

    // 114DNS（南京信风）
    '114.114.114.114',
    '114.114.115.115',
    '114.114.114.119',
    '114.114.115.119',
    '114.114.114.110',
    '114.114.115.110',

    // 百度 BaiduDNS
    '180.76.76.76',
    '2400:da00::6666',

    // CNNIC SDNS（中国互联网络信息中心）
    '1.2.4.8',
    '210.2.4.8',
    '2001:dc7:1000::1',

    // 360 安全 DNS
    '101.226.4.6',
    '218.30.118.6',
    '123.125.81.6',
    '140.207.198.6',
    '2400:8800:1::6',
    '2400:8800:2::6',

    // 火山引擎（字节跳动）
    '180.184.1.1',
    '180.184.2.2',

    // OneDNS（微步在线，拦截版/纯净版/家庭版）
    '117.50.11.11',
    '117.50.22.22',
    '52.80.66.66',
    '117.50.10.10',
    '52.80.52.52',
    '117.50.60.30',
    '52.80.60.30',
    '2400:7fc0:849e:200::4',
    '2404:c2c0:85d8:901::4',
    '2400:7fc0:849e:200::8',
    '2404:c2c0:85d8:901::8',

    // 清华大学 TUNA
    '101.6.6.6',
    '2001:da8::666',

    // 下一代互联网国家工程中心（IPv6 公共 DNS）
    '240c::6666',
    '240c::6644',

    // 中国科学技术大学（教育网防污染）
    '202.141.162.123',
    '202.141.178.13',

    // Quad101（TWNIC，中国台湾）
    '101.101.101.101',
    '101.102.103.104',
    '2001:de4::101',
    '2001:de4::102',

    // ==================== 国外 ====================

    // Cloudflare
    '1.1.1.1',
    '1.0.0.1',
    '1.1.1.2',
    '1.0.0.2',
    '1.1.1.3',
    '1.0.0.3',
    '2606:4700:4700::1111',
    '2606:4700:4700::1001',
    '2606:4700:4700::1112',
    '2606:4700:4700::1002',
    '2606:4700:4700::1113',
    '2606:4700:4700::1003',

    // Google Public DNS
    '8.8.8.8',
    '8.8.4.4',
    '2001:4860:4860::8888',
    '2001:4860:4860::8844',
    '2001:4860:4860::6464',
    '2001:4860:4860::64',

    // Quad9（推荐 Secure / Secured / Unsecured / ECS）
    '9.9.9.9',
    '9.9.9.10',
    '9.9.9.11',
    '149.112.112.9',
    '149.112.112.10',
    '149.112.112.11',
    '149.112.112.112',
    '2620:fe::fe',
    '2620:fe::9',
    '2620:fe::10',
    '2620:fe::11',

    // Cisco OpenDNS（含 FamilyShield/DoH）
    '208.67.222.222',
    '208.67.220.220',
    '208.67.222.123',
    '208.67.220.123',
    '146.112.41.2',
    '146.112.41.3',
    '146.112.41.4',
    '146.112.41.5',
    '2620:119:35::35',
    '2620:119:53::53',
    '2620:119:35::123',
    '2620:119:53::123',
    '2620:119:fc::2',
    '2620:119:fc::3',
    '2620:119:fc::4',
    '2620:119:fc::5',
    '2620:0:ccc::2',
    '2620:0:ccd::2',

    // AdGuard DNS（含家庭版/无过滤版）
    '94.140.14.14',
    '94.140.15.15',
    '94.140.14.15',
    '94.140.15.16',
    '94.140.14.140',
    '94.140.14.141',
    '2a10:50c0::ad1:ff',
    '2a10:50c0::ad2:ff',
    '2a10:50c0::bad1:ff',
    '2a10:50c0::bad2:ff',
    '2a10:50c0::1:ff',
    '2a10:50c0::2:ff',

    // Control D（免费解析 0-5 档 + DoH/DoT 引导端点）
    '76.76.2.0',
    '76.76.2.1',
    '76.76.2.2',
    '76.76.2.3',
    '76.76.2.4',
    '76.76.2.5',
    '76.76.2.11',
    '76.76.10.0',
    '76.76.10.1',
    '76.76.10.2',
    '76.76.10.3',
    '76.76.10.4',
    '76.76.10.5',
    '76.76.10.11',
    '76.76.19.19',
    '76.223.122.150',
    '2606:1a40::',
    '2606:1a40::1',
    '2606:1a40::2',
    '2606:1a40::3',
    '2606:1a40::4',
    '2606:1a40::5',
    '2606:1a40::11',
    '2606:1a40:1::',
    '2606:1a40:1::1',
    '2606:1a40:1::2',
    '2606:1a40:1::3',
    '2606:1a40:1::4',
    '2606:1a40:1::5',
    '2606:1a40:1::11',

    // CleanBrowsing（安全/家庭/成人版 IPv6）
    '185.228.168.9',
    '185.228.169.9',
    '185.228.168.10',
    '185.228.169.11',
    '185.228.168.168',
    '185.228.169.168',
    '2a0d:2a00:1::',
    '2a0d:2a00:1::1',
    '2a0d:2a00:1::2',
    '2a0d:2a00:2::',
    '2a0d:2a00:2::1',
    '2a0d:2a00:2::2',

    // Yandex DNS（Basic/Safe/Family）
    '77.88.8.8',
    '77.88.8.1',
    '77.88.8.88',
    '77.88.8.2',
    '77.88.8.7',
    '77.88.8.3',
    '2a02:6b8::feed:0ff',
    '2a02:6b8:0:1::feed:0ff',
    '2a02:6b8::feed:bad',
    '2a02:6b8:0:1::feed:bad',
    '2a02:6b8::feed:a11',
    '2a02:6b8:0:1::feed:a11',

    // Neustar UltraDNS
    '156.154.70.1',
    '156.154.71.1',
    '156.154.70.2',
    '156.154.71.2',
    '2610:a1:1018::1',
    '2610:a1:1019::1',

    // Mullvad DNS（无过滤/广告/base/extended/family/all，公共服务已于 2026-11 关停，保留历史条目）
    '194.242.2.2',
    '194.242.2.3',
    '194.242.2.4',
    '194.242.2.5',
    '194.242.2.6',
    '194.242.2.9',
    '2a07:e340::2',
    '2a07:e340::3',
    '2a07:e340::4',
    '2a07:e340::5',
    '2a07:e340::6',
    '2a07:e340::9',

    // Hurricane Electric
    '74.82.42.42',
    '2001:470:20::2',

    // DNS.SB
    '185.222.222.222',
    '45.11.45.11',
    '2a09::',
    '2a11::',

    // Level3 / Lumen
    '4.2.2.1',
    '4.2.2.2',
    '4.2.2.3',
    '4.2.2.4',
    '4.2.2.5',
    '4.2.2.6',

    // Comodo Secure DNS
    '8.26.56.26',
    '8.20.247.20',

    // Neustar UltraDNS（原 Verisign Public DNS，2020-12 转让至 Neustar）
    '64.6.64.6',
    '64.6.65.6',

    // Oracle OCI Recursive DNS（原 Dyn）
    '216.146.35.35',
    '216.146.36.36',
  ].map(canonicalIp),
);

// 公共 DNS 的域名关键字列表；host 包含任一关键字即视为公共 DNS（大小写不敏感）
const commonDnsKeywords = [
  // ==================== 国内 ====================

  // 阿里 AliDNS（阿里云）
  'alidns',

  // 腾讯 DNSPod（腾讯云）
  'doh.pub',
  'dot.pub',
  'dns.pub',
  'dnspod',

  // 百度 BaiduDNS
  'dns.baidu',

  // CNNIC SDNS（中国互联网络信息中心）
  'cnnic',

  // 360 安全 DNS
  'doh.360',
  'dot.360',
  'dns.360',

  // OneDNS（微步在线，拦截版/纯净版/家庭版）
  'onedns.net',

  // Quad101（TWNIC，中国台湾）
  'quad101',
  'twnic',

  // ==================== 国外 ====================

  // Cloudflare
  'dns.cloudflare',
  'cloudflare-dns',
  'one.one.one.one',

  // Google Public DNS
  'dns.google',

  // Quad9（推荐 Secure / Secured / Unsecured / ECS）
  'quad9',

  // Cisco OpenDNS（含 FamilyShield/DoH）
  'opendns',

  // AdGuard DNS（含家庭版/无过滤版）
  'adguard',

  // Control D（免费解析 0-5 档 + DoH/DoT 引导端点）
  'controld',

  // CleanBrowsing（安全/家庭/成人版 IPv6）
  'cleanbrowsing',

  // Yandex DNS（Basic/Safe/Family）
  'yandex',

  // Mullvad DNS（无过滤/广告/base/extended/family/all，公共服务已于 2026-11 关停，保留历史条目）
  'mullvad',

  // Hurricane Electric
  'ordns.he.net',

  // DNS.SB
  'dns.sb',
  'doh.sb',

  // Comodo Secure DNS
  'comodo',

  // NextDNS
  'nextdns',

  // Apple
  'dns.apple',
];

// 国内外 DNS 定义
const chinaDns = ['223.5.5.5#DIRECT', '119.29.29.29#DIRECT'];
const foreignDns = ['1.1.1.1#默认代理', 'https://dns.google/dns-query#默认代理'];
const defaultDns = ['114.114.114.114#DIRECT', 'tls://223.5.5.5#DIRECT', 'https://1.12.12.12/dns-query#DIRECT'];
const proxyServerDns = ['114.114.114.114#DIRECT', 'tls://223.5.5.5#DIRECT', 'https://doh.pub/dns-query#DIRECT'];

/**
 * hosts 匹配优先级：精确 > +. > . > *（同级按出现顺序）
 *
 * @param {string} pattern hosts 域名匹配模式
 */
function hostSpecificity(pattern) {
  if (pattern.startsWith('+.')) return 2;
  if (pattern.startsWith('.')) return 1;
  if (pattern.includes('*')) return 0;
  return 3;
}

/**
 * 判断域名规则（精确/通配）是否匹配节点域名集合，忽略大小写
 *
 * @param {string} pattern 域名规则（精确、+. 后缀、. 后缀或 * 通配）
 * @param {string|Set<string>} domains 节点域名集合（单个域名或集合）
 */
function matchDomainPattern(pattern, domains) {
  pattern = pattern.toLowerCase();

  // 精确匹配
  if (!pattern.includes('*') && !pattern.startsWith('+.') && !pattern.startsWith('.')) {
    return typeof domains === 'string'
      ? domains.toLowerCase() === pattern
      : [...domains].some((domain) => domain.toLowerCase() === pattern);
  }

  const domainList =
    typeof domains === 'string' ? [domains.toLowerCase()] : [...domains].map((domain) => domain.toLowerCase());

  // +.example.com
  if (pattern.startsWith('+.')) {
    const suffix = pattern.slice(2);
    return domainList.some((domain) => domain === suffix || domain.endsWith(`.${suffix}`));
  }

  // .example.com
  if (pattern.startsWith('.')) {
    const suffix = pattern.slice(1);
    return domainList.some((domain) => domain !== suffix && domain.endsWith(`.${suffix}`));
  }

  // *.example.com、example.*.com 等
  const patternParts = pattern.split('.');
  return domainList.some((domain) => {
    const domainParts = domain.split('.');
    return (
      patternParts.length === domainParts.length &&
      patternParts.every((part, index) => part === '*' || part === domainParts[index])
    );
  });
}

/**
 * 预编译节点域名集合，返回「规则模式 → 是否命中」的匹配函数。
 * 精确 / `+.` / `.` 三类模式查预建集合；通配模式按「段数 + 通配位之后的固定后缀」分组后逐段比对，
 * 避免每个模式都遍历一遍整个域名集合（节点多时由 O(模式 × 域名) 降为近似 O(模式)）
 *
 * @param {Iterable<string>} domains 节点域名集合
 */
function createDomainMatcher(domains) {
  const exact = new Set();
  const suffixes = new Set();
  const properSuffixes = new Set();
  const splitDomains = [];

  for (const raw of domains) {
    const domain = raw.toLowerCase();
    if (exact.has(domain)) continue;
    exact.add(domain);
    const parts = domain.split('.');
    splitDomains.push(parts);
    suffixes.add(domain);
    for (let i = 1; i < parts.length; i++) {
      const suffix = parts.slice(i).join('.');
      suffixes.add(suffix);
      properSuffixes.add(suffix);
    }
  }

  let wildcardIndex = null;
  const candidatesOf = (key) => {
    if (!wildcardIndex) {
      wildcardIndex = new Map();
      for (const parts of splitDomains) {
        for (let i = 0; i <= parts.length; i++) {
          const indexKey = `${parts.length}:${parts.slice(i).join('.')}`;
          const list = wildcardIndex.get(indexKey);
          if (list) list.push(parts);
          else wildcardIndex.set(indexKey, [parts]);
        }
      }
    }
    return wildcardIndex.get(key) || [];
  };

  return (rawPattern) => {
    const pattern = String(rawPattern).toLowerCase();
    if (pattern.startsWith('+.')) return suffixes.has(pattern.slice(2));
    if (pattern.startsWith('.')) return properSuffixes.has(pattern.slice(1));
    if (!pattern.includes('*')) return exact.has(pattern);

    const patternParts = pattern.split('.');
    const key = `${patternParts.length}:${patternParts.slice(patternParts.lastIndexOf('*') + 1).join('.')}`;
    return candidatesOf(key).some((parts) =>
      patternParts.every((part, index) => part === '*' || part === parts[index]),
    );
  };
}

/**
 * 预编译 hosts 条目，返回「域名 → 命中条目」的查找函数。
 * 精确 / `+.` / `.` 三类按模式建索引，通配模式保底逐个比对；
 * 同类型命中时取 hosts 中靠前者，与「按优先级排序后线性查找」的结果保持一致。
 * 入参需已按 hostSpecificity 降序排列（同一键只保留最先出现的一条）
 *
 * @param {Array<[string, string|string[]]>} hostEntries 按 hostSpecificity 降序排列的 hosts 条目列表
 */
function createHostFinder(hostEntries) {
  const exact = new Map();
  const plus = new Map();
  const dot = new Map();
  const wildcards = [];

  hostEntries.forEach((entry, index) => {
    const pattern = entry[0].toLowerCase();
    const level = hostSpecificity(pattern);
    if (level === 0) {
      wildcards.push(entry);
      return;
    }
    const [map, key] =
      level === 3 ? [exact, pattern] : level === 2 ? [plus, pattern.slice(2)] : [dot, pattern.slice(1)];
    if (!map.has(key)) map.set(key, { entry, index });
  });

  const firstOf = (map, keys) => {
    let found = null;
    for (const key of keys) {
      const item = map.get(key);
      if (item && (!found || item.index < found.index)) found = item;
    }
    return found?.entry;
  };

  return (domain) => {
    const exactEntry = exact.get(domain)?.entry;
    if (exactEntry) return exactEntry;

    const parts = domain.split('.');
    const suffixes = parts.map((_, i) => parts.slice(i).join('.'));
    return (
      firstOf(plus, suffixes) ??
      firstOf(dot, suffixes.slice(1)) ??
      wildcards.find(([pattern]) => matchDomainPattern(pattern, domain))
    );
  };
}

/**
 * 根据订阅 hosts 映射改写节点 server，改写后无需再复制 hosts 进新配置。
 * 支持链式映射（如 a: b、b: c 时节点 a 改写为 c）；
 * 回环映射（a: b、b: a）由内核校验拒绝，此处仅以已访问集合防御性终止
 *
 * @param {object[]} proxies 代理节点列表
 * @param {object} hosts 订阅配置中的 hosts 映射
 */
function applyHostsToProxies(proxies, hosts) {
  if (!hosts || typeof hosts !== 'object') return proxies;

  const hostEntries = Object.entries(hosts)
    .filter(
      ([, value]) => (typeof value === 'string' && value.length > 0) || (Array.isArray(value) && value.length > 0),
    )
    .sort((a, b) => hostSpecificity(b[0]) - hostSpecificity(a[0]));

  if (hostEntries.length === 0) return proxies;

  const targetOf = (value) => {
    if (Array.isArray(value)) value = value.find((item) => typeof item === 'string' && item.length > 0);
    return typeof value === 'string' && value.length > 0 ? value : null;
  };

  const findHost = createHostFinder(hostEntries);
  const resolveCache = new Map();
  const resolve = (server) => {
    const cached = resolveCache.get(server);
    if (cached !== undefined) return cached;

    const seen = new Set();
    let current = server.toLowerCase();
    let result = server;
    while (!seen.has(current)) {
      seen.add(current);
      const entry = findHost(current);
      const target = entry && targetOf(entry[1]);
      if (!target) break;
      result = target;
      current = target.toLowerCase();
    }
    resolveCache.set(server, result);
    return result;
  };

  return proxies.map((proxy) => {
    if (typeof proxy.server !== 'string') return proxy;
    const server = resolve(proxy.server);
    if (server === proxy.server) return proxy;

    return { ...proxy, server };
  });
}

/**
 * 剥离 DNS 地址的 # 策略组后缀；
 * 后缀包含 direct 或 直连 时，强制改为 #DIRECT；
 * 前缀为空（如仅写了 #DIRECT）时返回空串，避免无效条目被当成私有 DNS 保留
 *
 * @param {string} dns 带 #策略组 后缀的 DNS 地址
 */
function stripDnsSuffix(dns) {
  const value = String(dns);
  const hashIndex = value.indexOf('#');
  if (hashIndex === -1) return value;

  const prefix = value.slice(0, hashIndex).trim();
  if (prefix.length === 0) return '';

  const suffix = value
    .slice(hashIndex + 1)
    .toLowerCase()
    .trim();

  if (suffix.includes('direct') || suffix.includes('直连')) return prefix + '#DIRECT';

  return prefix;
}

/**
 * 判断节点 server 是否为 IP 地址（IPv4 / IPv6），用于从节点域名集合中排除 IP 类型的 server。
 * 严格校验：IPv4 每段 0-255 且不允许前导零；IPv6 支持压缩写法、方括号、zone id 与内嵌 IPv4。
 *
 * @param {string} server 节点 server 值（IP 或域名）
 */
function isIpAddress(server) {
  if (typeof server !== 'string') return false;
  const value = server.trim();
  if (value.length === 0) return false;

  const isIpv4 = (str) => {
    const octets = str.split('.');
    return octets.length === 4 && octets.every((octet) => /^(?:0|[1-9]\d{0,2})$/.test(octet) && Number(octet) <= 255);
  };

  if (isIpv4(value)) return true;

  let candidate = value;
  if (candidate.startsWith('[') && candidate.endsWith(']')) {
    candidate = candidate.slice(1, -1);
  }
  const zoneIndex = candidate.indexOf('%');
  if (zoneIndex !== -1) {
    const zone = candidate.slice(zoneIndex + 1);
    if (zone.length === 0 || /[\s%]/.test(zone)) return false;
    candidate = candidate.slice(0, zoneIndex);
  }
  if (!candidate.includes(':')) return false;

  const sections = candidate.split('::');
  if (sections.length > 2) return false;

  const countGroups = (section, allowIpv4Tail) => {
    if (section.length === 0) return 0;

    const tokens = section.split(':');
    let groups = 0;

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (i === tokens.length - 1 && allowIpv4Tail && token.includes('.')) {
        if (!isIpv4(token)) return null;
        groups += 2;
      } else if (/^[0-9a-fA-F]{1,4}$/.test(token)) {
        groups += 1;
      } else {
        return null;
      }
    }

    return groups;
  };

  if (sections.length === 2) {
    const headGroups = countGroups(sections[0], false);
    const tailGroups = countGroups(sections[1], true);
    return headGroups !== null && tailGroups !== null && headGroups + tailGroups <= 7;
  }

  return countGroups(candidate, true) === 8;
}

/**
 * 简化节点域名策略：按标签树把同后缀且 DNS 相同的多个节点域名压缩为一条 . 后缀规则。
 * 规则：同后缀下 ≥2 个子域且 DNS 一致才合并；. 后缀只覆盖子域，后缀本身（apex）若为节点域名会单独保留精确条目；
 * 两段后缀的末段为 2 字母 ccTLD 时不在该层合并（如不会把 a.foo.io 压成 .foo.io，也不会压成 .com.cn），
 * 三级及以上后缀（如 foo.com.cn）正常合并；显式写出的 +. / . / * 规则原样保留且不会被同名 . 后缀覆盖
 *
 * @param {Object<string, string|string[]>} policy 域名到 DNS（单个或列表）的策略映射
 */
function simplifyDomainPolicy(policy) {
  const result = {};
  const patternKeys = new Set();
  const root = { suffix: '', depth: 0, tld: '', leaf: null, children: new Map() };

  for (const [domain, dns] of Object.entries(policy)) {
    if (domain.startsWith('+.') || domain.startsWith('.') || domain.includes('*')) {
      patternKeys.add(domain);
      result[domain] = dns;
      continue;
    }

    const dnsKey = JSON.stringify(Array.isArray(dns) ? [...dns].sort() : dns);
    const labels = domain.split('.');
    let node = root;

    for (let i = labels.length - 1; i >= 0; i--) {
      const label = labels[i];
      let child = node.children.get(label);
      if (!child) {
        child = {
          suffix: node.depth === 0 ? label : `${label}.${node.suffix}`,
          depth: node.depth + 1,
          tld: node.depth === 0 ? label : node.tld,
          leaf: null,
          children: new Map(),
        };
        node.children.set(label, child);
      }
      node = child;
    }

    node.leaf = { domain, dns, dnsKey };
  }

  /**
   * 合并多个子树汇总：累加域名数量，并标记 DNS 是否不一致
   *
   * @param {Array<{ count: number, key: string|null, dns: string|string[]|undefined, mixed: boolean }>} summaries 子树汇总列表
   * @returns {{ count: number, key: string|null, dns: string|string[]|undefined, mixed: boolean }} 合并后的子树汇总
   */
  const mergeSummaries = (summaries) => {
    let count = 0;
    let key = null;
    let dns;
    let mixed = false;

    for (const summary of summaries) {
      if (summary.count === 0) continue;
      if (count === 0) {
        count = summary.count;
        key = summary.key;
        dns = summary.dns;
        mixed = summary.mixed;
      } else {
        mixed = mixed || summary.mixed || key !== summary.key;
        count += summary.count;
      }
    }

    return { count, key, dns, mixed };
  };

  /**
   * 统计子树内节点域名的数量及 DNS 是否一致
   *
   * @param {object} node 树节点
   * @returns {{ count: number, key: string|null, dns: string|string[]|undefined, mixed: boolean }} 子树汇总
   */
  const summarize = (node) => {
    const childSummaries = [];
    for (const child of node.children.values()) {
      childSummaries.push(summarize(child));
    }
    node.childrenSummary = mergeSummaries(childSummaries);

    const ownSummary = node.leaf
      ? { count: 1, key: node.leaf.dnsKey, dns: node.leaf.dns, mixed: false }
      : { count: 0, key: null, dns: undefined, mixed: false };
    node.summary = mergeSummaries([ownSummary, node.childrenSummary]);

    return node.summary;
  };

  /**
   * 递归输出节点域名策略：满足条件时合并为 . 后缀规则，否则继续向下拆分
   *
   * @param {object} node 树节点
   */
  const emit = (node) => {
    if (node.leaf) {
      result[node.leaf.domain] = node.leaf.dns;
    }

    const { count, mixed, dns } = node.childrenSummary;
    const suffixKey = `.${node.suffix}`;
    const canMerge =
      count >= 2 &&
      !mixed &&
      (node.depth >= 3 || (node.depth === 2 && node.tld.length !== 2)) &&
      !patternKeys.has(suffixKey);

    if (canMerge) {
      result[suffixKey] = dns;
      return;
    }

    for (const child of node.children.values()) emit(child);
  };

  summarize(root);
  for (const child of root.children.values()) emit(child);

  return result;
}

/**
 * IPv6 地址归一化：展开压缩写法、统一小写，便于等价比较（如 2A09:: 与 2a09:0:0:0:0:0:0:0）；
 * 非 IPv6 或非法写法原样返回
 *
 * @param {string} ip IPv6 地址字符串
 */
function canonicalIp(ip) {
  if (typeof ip !== 'string' || !ip.includes(':')) return ip;

  const halves = ip.trim().toLowerCase().split('::');
  if (halves.length > 2) return ip;

  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const fill = 8 - head.length - tail.length;
  if (halves.length === 2 ? fill < 1 : fill !== 0) return ip;

  const groups = [...head, ...Array(halves.length === 2 ? fill : 0).fill('0'), ...tail];
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))) return ip;

  const parts = groups.map((group) => parseInt(group, 16).toString(16));
  let bestStart = -1;
  let bestLength = 1;
  for (let i = 0; i < 8;) {
    if (parts[i] !== '0') {
      i++;
      continue;
    }
    let end = i;
    while (end < 8 && parts[end] === '0') end++;
    if (end - i > bestLength) {
      bestStart = i;
      bestLength = end - i;
    }
    i = end;
  }

  if (bestStart < 0) return parts.join(':');
  return `${parts.slice(0, bestStart).join(':')}::${parts.slice(bestStart + bestLength).join(':')}`;
}

/**
 * 统一列表字段写法：数组与单值统一为列表，剔除空白项并去除字符串首尾空白，空值返回空列表
 *
 * @param {string|string[]|null|undefined} raw 原始字段值（数组、单值或空值）
 */
function toNonEmptyList(raw) {
  return (Array.isArray(raw) ? raw : raw === undefined || raw === null ? [] : [raw])
    .filter((value) => String(value ?? '').trim() !== '')
    .map((value) => (typeof value === 'string' ? value.trim() : value));
}

/**
 * 归一化 DNS 字段：统一单值与数组为列表，去除首尾空白，剥离 #策略组后缀并剔除空项
 *
 * @param {string|string[]|null|undefined} dnsValue DNS 字段原始值（单个、数组或空值）
 */
function normalizeDnsList(dnsValue) {
  return toNonEmptyList(dnsValue)
    .map(stripDnsSuffix)
    .filter((dns) => dns.length > 0);
}

/**
 * 解析 DNS 地址的 host 与端口，兼容 scheme / userinfo / 方括号 IPv6 / 端口 / 路径 / 查询，
 * 并忽略 #策略组后缀；未写端口时统一按 53 处理
 *
 * @param {string} dns DNS 地址（可带 scheme、端口、路径与 #策略组 后缀）
 */
function parseDnsAddress(dns) {
  const value = String(dns ?? '')
    .trim()
    .toLowerCase()
    .split('#', 1)[0]
    .trim();
  if (value.length === 0) return { host: '', port: '' };

  const schemeMatch = value.match(/^([a-z][a-z0-9+.-]*):\/\//);

  let rest = (schemeMatch ? value.slice(schemeMatch[0].length) : value).split(/[/?]/, 1)[0];
  rest = rest.slice(rest.lastIndexOf('@') + 1);
  if (rest.length === 0) return { host: '', port: '' };

  const bracketed = rest.match(/^\[([^\]]*)\](?::(\d+))?$/);
  if (bracketed) return { host: canonicalIp(bracketed[1]), port: bracketed[2] || '53' };

  if (rest.indexOf(':') === rest.lastIndexOf(':')) {
    const [host, port] = rest.split(':');
    return { host: canonicalIp(host), port: port || '53' };
  }

  return { host: canonicalIp(rest), port: '53' };
}

/**
 * 解析 listen 值（如 127.0.0.1:7874、[::1]:7874），返回归一化后的 { host, port }
 *
 * @param {string} listenValue 配置中的 listen 值（如 127.0.0.1:7874、[::1]:7874）
 */
function parseListenValue(listenValue) {
  if (typeof listenValue !== 'string') return { host: '', port: '' };

  const value = listenValue.trim().toLowerCase();
  if (value.length === 0) return { host: '', port: '' };

  const match = value.match(/^(?:\[([^\]]*)\]|([^:\]]*))(?::(\d+))?$/);
  if (!match) return { host: '', port: '' };

  return { host: canonicalIp((match[1] ?? match[2] ?? '').trim()), port: match[3] ?? '' };
}

/**
 * 回环地址：localhost、127.0.0.0/8、::1、IPv4 映射回环（::ffff:127.0.0.0/104）
 * 与 mihomo 判定对齐（netip.ParseAddr + Unmap + IsLoopback）：
 * - listen 的 preResolve 只精确特判 "localhost"，其余 host 必须是合法 IP；
 * 带点分 IPv4 尾部时先转成两组十六进制，使展开 / 混合压缩写法都能归一到 ::ffff:7fxx:yyyy。
 *
 * @param {string} host 主机名或 IP 地址（可带 zone id）
 */
function isLoopbackHost(host) {
  if (host === 'localhost') return true;

  const isLoopbackIpv4 = (address) => address.startsWith('127.') && isIpAddress(address);
  if (isLoopbackIpv4(host)) return true;
  if (!host.includes(':')) return false;

  const zoneIndex = host.indexOf('%');
  if (zoneIndex !== -1) {
    if (zoneIndex === host.length - 1) return false;
    host = host.slice(0, zoneIndex);
  }

  const lastColon = host.lastIndexOf(':');
  const tail = host.slice(lastColon + 1);
  let normalized = host;
  if (tail.includes('.')) {
    if (!isLoopbackIpv4(tail)) return false;
    const octets = tail.split('.').map(Number);
    const hexTail = `${((octets[0] << 8) | octets[1]).toString(16)}:${((octets[2] << 8) | octets[3]).toString(16)}`;
    normalized = `${host.slice(0, lastColon + 1)}${hexTail}`;
  }

  normalized = canonicalIp(normalized);
  return normalized === '::1' || /^::ffff:7f[0-9a-f]{2}:[0-9a-f]{1,4}$/.test(normalized);
}

/**
 * 判断已解析的 DNS 目标是否指向本地 listen 监听：
 * 1. listen 必须写出端口，未写端口时一律不判定为本地监听（host 可为空）；
 * 2. DNS 端口需与 listen 端口一致（DNS 未写端口时按 53）；
 * 3. host 与 listen 的 host 相同；或 DNS 为回环地址且 listen 为通配（空 host / 0.0.0.0 / ::）或回环地址。
 *
 * @param {{ host: string, port: string }} target parseDnsAddress 解析出的 DNS 目标
 * @param {{ host: string, port: string }} listen parseListenValue 解析出的本地监听地址
 */
function isLocalListenTarget(target, listen) {
  if (!listen || listen.port.length === 0) return false;
  if (target.host.length === 0 || target.port !== listen.port) return false;
  if (target.host === listen.host) return true;

  const listenHost = listen.host;
  return (
    isLoopbackHost(target.host) &&
    (listenHost.length === 0 || listenHost === '0.0.0.0' || listenHost === '::' || isLoopbackHost(listenHost))
  );
}

/**
 * 判断 DNS 字段是否「有且仅有一条非空配置且指向本地 listen 监听」，用于 hosts 改写判定
 *
 * @param {string|string[]|null|undefined} dnsValue 待判断的 DNS 字段原始值（单个或列表）
 * @param {{ host: string, port: string }} listen parseListenValue 解析出的本地监听地址
 */
function isSingleLocalListenDns(dnsValue, listen) {
  const dnsList = toNonEmptyList(dnsValue);
  if (dnsList.length !== 1) return false;

  return isLocalListenTarget(parseDnsAddress(dnsList[0]), listen);
}

/**
 * 判断 DNS 是否应被过滤：system、本地回环地址、指向本地监听、常见公共 DNS
 *
 * @param {string} dns 待判断的 DNS 地址
 * @param {{ host: string, port: string }} listen parseListenValue 解析出的本地监听地址
 */
function shouldFilterDns(dns, listen) {
  const value = String(dns ?? '')
    .trim()
    .toLowerCase();
  if (value.length === 0) return false;
  if (value === 'system' || value === 'system://') return true;

  const target = parseDnsAddress(value);
  if (isLoopbackHost(target.host) || isLocalListenTarget(target, listen)) return true;

  return (
    target.host.length > 0 &&
    (commonDnsIps.has(target.host) || commonDnsKeywords.some((keyword) => target.host.includes(keyword)))
  );
}

/**
 * 收集节点域名集合：仅保留字符串 server，排除 IP 地址并统一转为小写
 *
 * @param {object[]} proxies 节点列表
 */
function collectProxyDomains(proxies) {
  return new Set(
    proxies
      .filter((proxy) => typeof proxy.server === 'string')
      .map((proxy) => proxy.server.toLowerCase())
      .filter((server) => !isIpAddress(server)),
  );
}

/**
 * 构建 DNS 与 hosts：保留私有 DNS、节点域名 policy/fake-ip-filter，并按 hosts 改写节点 server
 * hosts 改写条件（满足任意一个即可）：
 * 1. proxy-server-nameserver 不存在或为空
 * 2. proxy-server-nameserver 有且仅有一个 DNS，且该 DNS 指向本地监听（listen 需写出端口且端口一致；
 *    host 相同，或 DNS 为回环地址且 listen 为通配（空 host / 0.0.0.0 / ::）或回环地址）
 * 3. 节点域名的 policy 条目有且仅有一条 DNS，且该 DNS 指向本地监听
 *
 * @param {object} config 机场订阅原始配置（读取 dns 与 hosts）
 * @param {object[]} filteredProxies 过滤并标准化后的订阅节点列表
 * @param {Object<string, string[]>} ruleSetDnsPolicy 已启用分流组域名规则集对应的 DNS 策略映射
 */
function buildDnsAndHostsConfig(config, filteredProxies, ruleSetDnsPolicy) {
  const minimalModeEnabled = ruleOptionsEnable.极简国内外分流模式;

  const originalDnsConfig = config.dns || {};
  const listen = parseListenValue(originalDnsConfig['listen']);
  const proxyServerNameservers = toNonEmptyList(originalDnsConfig['proxy-server-nameserver']);
  const policyEntries = Object.entries({
    ...originalDnsConfig['nameserver-policy'],
    ...originalDnsConfig['proxy-server-nameserver-policy'],
  });

  const originalProxyDomains = collectProxyDomains(filteredProxies);
  const isOriginalProxyDomain = createDomainMatcher(originalProxyDomains);

  const shouldRewriteByProxyNameserver = isSingleLocalListenDns(proxyServerNameservers, listen);
  const shouldRewriteByPolicy = policyEntries.some(
    ([domain, dns]) => isOriginalProxyDomain(domain) && isSingleLocalListenDns(dns, listen),
  );
  const shouldRewriteByHosts =
    proxyServerNameservers.length === 0 || shouldRewriteByProxyNameserver || shouldRewriteByPolicy;

  const mappedProxies = shouldRewriteByHosts ? applyHostsToProxies(filteredProxies, config.hosts) : filteredProxies;

  const proxyDomains = collectProxyDomains(mappedProxies);
  const matchProxyDomain = createDomainMatcher(proxyDomains);

  const privateDns = [
    ...new Set(
      [...normalizeDnsList(originalDnsConfig['nameserver']), ...normalizeDnsList(proxyServerNameservers)].filter(
        (dns) => !shouldFilterDns(dns, listen),
      ),
    ),
  ];

  const nodeDomainPolicies = {};

  for (const [domain, dns] of policyEntries) {
    if (!matchProxyDomain(domain) || dns == null) continue;

    const dnsList = normalizeDnsList(dns);
    if (dnsList.length === 0 || dnsList.some((item) => isLocalListenTarget(parseDnsAddress(item), listen))) continue;

    nodeDomainPolicies[domain] = Array.isArray(dns) ? dnsList : dnsList[0];
  }

  if (privateDns.length > 0) {
    const coveredPatterns = Object.keys(nodeDomainPolicies);
    for (const domain of proxyDomains) {
      if (!coveredPatterns.some((pattern) => matchDomainPattern(pattern, domain))) {
        nodeDomainPolicies[domain] = privateDns;
      }
    }
  }

  const matchedPolicyDomains = Object.keys(nodeDomainPolicies);
  const isAllProxyDomainsCovered =
    proxyDomains.size === matchedPolicyDomains.length &&
    matchedPolicyDomains.every((domain) => proxyDomains.has(domain.toLowerCase()));
  const proxyServerPolicy = isAllProxyDomainsCovered ? simplifyDomainPolicy(nodeDomainPolicies) : nodeDomainPolicies;

  const originalFakeIpFilter = toNonEmptyList(originalDnsConfig['fake-ip-filter']);
  const proxyFakeIpFilter = originalFakeIpFilter.filter((pattern) => matchProxyDomain(pattern));

  const dns = {
    enable: true,
    ipv6: true,
    'use-hosts': true,
    'cache-algorithm': 'arc',
    'use-system-hosts': true,
    'enhanced-mode': 'fake-ip',
    'fake-ip-range': '198.18.0.1/15',
    'fake-ip-range6': '2001:2::1/48',
    'fake-ip-filter': [
      'rule-set:private',
      'rule-set:fakeip_filter',
      'rule-set:cn',
      ...(minimalModeEnabled ? [] : ruleOptionsEnable['FCM'] ? ['rule-set:googlefcm'] : []),
      ...proxyFakeIpFilter,
    ],
    'default-nameserver': defaultDns,
    'proxy-server-nameserver': proxyServerDns,
    ...(Object.keys(proxyServerPolicy).length > 0 && {
      'proxy-server-nameserver-policy': proxyServerPolicy,
    }),
    nameserver: foreignDns,
    'nameserver-policy': {
      '*': 'system',
      'rule-set:private': 'system',
      ...ruleSetDnsPolicy,
      'rule-set:cn': chinaDns,
    },
    'direct-nameserver': chinaDns,
    'direct-nameserver-follow-policy': true,
  };

  const hosts = {
    'doh.pub': ['1.12.12.12', '120.53.53.53'],
    'dns.google': ['8.8.8.8', '8.8.4.4'],

    // 解决谷歌商店无法下载的问题
    'services.googleapis.cn': 'services.googleapis.com',
  };

  return { dns, hosts, proxies: mappedProxies };
}

/**
 * 校验节点与策略组名称唯一性：重名或与内置目标同名会导致内核拒绝配置或引用歧义
 *
 * @param {object[]} proxies 最终输出的代理节点列表
 * @param {object[]} proxyGroups 最终输出的策略组列表
 */
function validateUniqueNames(proxies, proxyGroups) {
  const usedNames = new Set(['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS']);
  const conflicts = new Set();

  for (const { name } of proxies) {
    if (usedNames.has(name)) conflicts.add(name);
    else usedNames.add(name);
  }
  for (const { name } of proxyGroups) {
    if (usedNames.has(name)) conflicts.add(name);
    else usedNames.add(name);
  }

  if (conflicts.size > 0) {
    throw new Error(`节点或策略组名称冲突：${[...conflicts].join('、')}，请修改订阅节点或自定义节点名称`);
  }
}

// --- 主入口 ---

/**
 * 主入口：覆写机场订阅配置，生成完整 mihomo 配置
 *
 * @param {object} config 机场订阅原始配置
 */
function main(config) {
  const newConfig = {};

  const filteredProxies = filterAndNormalizeProxies(config);

  const { customProxies, customProxyNames, customNodeGroup } = buildCustomGroup(filteredProxies);

  const generatedNodeGroups = ruleOptionsEnable.极简国内外分流模式
    ? []
    : buildNodeGroups(filteredProxies, customProxies);

  const {
    globalGroup,
    functionalGroups,
    functionalRules,
    functionalIpRules,
    priorityRules,
    finalRuleProviders,
    ruleSetDnsPolicy,
    chainGroup,
    directGroup,
  } = buildFunctionalGroups(filteredProxies, generatedNodeGroups, { customProxyNames, customNodeGroup });

  const { dns, hosts, proxies: mappedProxies } = buildDnsAndHostsConfig(config, filteredProxies, ruleSetDnsPolicy);

  newConfig['dns'] = dns;
  newConfig['hosts'] = hosts;

  newConfig['rules'] = [
    ...priorityRules,
    ...prefixRules,
    ...(ruleOptionsEnable.屏蔽代理QUIC流量 ? blockForeignQuicRules : []),
    ...functionalRules,
    'RULE-SET,geolocation-!cn,默认代理',
    'RULE-SET,cn_ip,直连',
    'RULE-SET,private_ip,DIRECT',
    ...functionalIpRules,
    `MATCH,${ruleOptionsEnable.极简国内外分流模式 ? '默认代理' : '漏网之鱼'}`,
    // 当代理 UDP 流量没有匹配上支持 UDP 的节点时，会继续往 MATCH 后面匹配，内核默认行为是 DIRECT，此处做拒绝处理
    'NETWORK,UDP,REJECT',
  ];

  newConfig['mixed-port'] = 7890;
  newConfig['allow-lan'] = false;
  newConfig['ipv6'] = true;
  newConfig['mode'] = 'rule';
  newConfig['log-level'] = 'info';
  newConfig['bind-address'] = '*';
  newConfig['unified-delay'] = true;
  newConfig['tcp-concurrent'] = true;
  newConfig['keep-alive-interval'] = 60;
  newConfig['find-process-mode'] = 'strict';

  newConfig['external-controller'] = '127.0.0.1:9090';
  newConfig['external-ui'] = 'ui';
  newConfig['external-ui-url'] = 'https://github.com/Zephyruso/zashboard/releases/latest/download/dist.zip';

  newConfig['profile'] = {
    'store-selected': true,
    'store-fake-ip': true,
  };

  newConfig['ntp'] = {
    enable: true,
    'write-to-system': false,
    server: 'ntp.aliyun.com',
    port: 123,
    interval: 360,
  };

  newConfig['tun'] = {
    enable: true,
    stack: 'mips',
    'auto-route': true,
    'strict-route': true,
    'auto-redirect': true,
    'auto-detect-interface': true,
    'congestion-controller': 'bbr3',
    'dns-hijack': ['any:53', 'tcp://any:53'],
  };

  const proxies = [...mappedProxies, ...customProxies, ...directProxyConfigs];
  const proxyGroups = [
    globalGroup,
    ...functionalGroups,
    ...(customNodeGroup ? [customNodeGroup] : []),
    ...(chainGroup ? [chainGroup] : []),
    directGroup,
    ...generatedNodeGroups,
  ];
  validateUniqueNames(proxies, proxyGroups);

  newConfig['proxies'] = proxies;
  newConfig['proxy-groups'] = proxyGroups;
  newConfig['rule-providers'] = finalRuleProviders;

  return newConfig;
}
