'use strict';

/**
 * 待测试/验证的脚本及差异元信息（单一来源）。
 * run-tests.js（Node 测试）、quickjs-check.js 共用，
 * 避免脚本列表在多处重复维护导致不同步。
 *
 * suites 声明每个脚本参与的测试范围：
 * - 'node'：Node 单元/集成测试。四个脚本共用同一套断言，脚本只作为参数传入；
 *   版本差异（Bettbox 图形化注册、韩国地区组等）由脚本能力与 meta 决定用例是否注册；
 * - 'quickjs'：QuickJS 引擎兼容性验证（语法解析 + 顶层执行 + 实际调用 main）。
 */
const SCRIPTS = [
  {
    file: 'Script/mihomoScriptLite.js',
    label: '精简版 mihomoScriptLite.js',
    suites: ['node', 'quickjs'],
    meta: {
      regions: ['香港', '日本', '美国', '新加坡', '台湾'],
    },
  },
  {
    file: 'Script/mihomoScript.js',
    label: '全量版 mihomoScript.js',
    suites: ['node', 'quickjs'],
    meta: {
      regions: [
        '香港',
        '日本',
        '美国',
        '新加坡',
        '台湾',
        '韩国',
        '英国',
        '法国',
        '德国',
        '加拿大',
        '澳大利亚',
        '俄罗斯',
        '印度',
        '马来西亚',
      ],
    },
  },
  {
    file: 'Script/concordScript.js',
    label: 'Concord 全量版 concordScript.js',
    suites: ['node', 'quickjs'],
    meta: {
      regions: [
        '香港',
        '日本',
        '美国',
        '新加坡',
        '台湾',
        '韩国',
        '英国',
        '法国',
        '德国',
        '加拿大',
        '澳大利亚',
        '俄罗斯',
        '印度',
        '马来西亚',
      ],
      smart: true,
      filterTailscale: true,
    },
  },
  {
    file: 'Script/concordScriptLite.js',
    label: 'Concord 精简版 concordScriptLite.js',
    suites: ['node', 'quickjs'],
    meta: {
      regions: ['香港', '日本', '美国', '新加坡', '台湾'],
      smart: true,
      filterTailscale: true,
    },
  },
];

/** 仅参与 Node 单元/集成测试的脚本 */
const NODE_TEST_SCRIPTS = SCRIPTS.filter((s) => s.suites.includes('node'));

/** 脚本文件路径列表（供兼容性检查模块使用，覆盖全部脚本） */
const SCRIPT_FILES = SCRIPTS.map((s) => s.file);

module.exports = { SCRIPTS, NODE_TEST_SCRIPTS, SCRIPT_FILES };
