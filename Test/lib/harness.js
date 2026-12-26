'use strict';

const util = require('util');
const isDeepStrictEqual = util.isDeepStrictEqual;

/**
 * 将值格式化为便于错误提示的字符串
 *
 * @param {*} value 待格式化的值
 */
function fmt(value) {
  if (typeof value === 'string') return `'${value}'`;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * 轻量测试执行器：记录通过/失败、输出 ✓/✗，并汇总打印到控制台。
 */
class Harness {
  /**
   * @param {string} [label='测试'] 测试套件显示名称
   */
  constructor(label = '测试') {
    this.label = label;
    this.passed = 0;
    this.failed = 0;
    this.failures = [];
    this.currentSection = '';
  }

  /**
   * 输出分组标题
   *
   * @param {string} title 分组标题
   */
  section(title) {
    this.currentSection = title;
    console.log(`\n  ▸ ${title}`);
  }

  /**
   * 运行单个用例并记录结果
   *
   * @param {string} name 用例名称
   * @param {() => void} fn 用例函数
   */
  test(name, fn) {
    try {
      fn();
      this.passed += 1;
      console.log(`    ✓ ${name}`);
    } catch (err) {
      this.failed += 1;
      this.failures.push({ section: this.currentSection, name, error: err });
      console.log(`    ✗ ${name}`);
      console.log(`        └ 失败: ${err.message}`);
    }
  }

  /**
   * 断言条件为真
   *
   * @param {*} cond 断言条件
   * @param {string} [msg='断言失败'] 失败时的错误信息
   */
  assert(cond, msg = '断言失败') {
    if (!cond) throw new Error(msg);
  }

  /**
   * 断言两个值严格相等
   *
   * @param {*} actual 实际值
   * @param {*} expected 期望值
   * @param {string} [msg='值不相等'] 失败时的错误信息
   */
  assertEqual(actual, expected, msg = '值不相等') {
    if (actual !== expected) {
      throw new Error(`${msg} | 期望 ${fmt(expected)}，实际 ${fmt(actual)}`);
    }
  }

  /**
   * 断言两个值深度相等（先做 JSON 归一化以忽略跨 realm 的原型差异）
   *
   * @param {*} actual 实际值
   * @param {*} expected 期望值
   * @param {string} [msg='深度不相等'] 失败时的错误信息
   */
  assertDeep(actual, expected, msg = '深度不相等') {
    // 脚本在 vm 沙箱中执行，其产出的对象属于不同 V8 realm、原型不同，
    // isDeepStrictEqual 会误判；先 JSON 归一化再比较即可忽略原型差异。
    let a, e;
    try {
      a = JSON.parse(JSON.stringify(actual));
      e = JSON.parse(JSON.stringify(expected));
    } catch {
      a = actual;
      e = expected;
    }
    if (!isDeepStrictEqual(a, e)) {
      throw new Error(`${msg} | 期望 ${fmt(expected)}，实际 ${fmt(actual)}`);
    }
  }

  /**
   * 断言函数抛出异常，并可校验异常信息
   *
   * @param {() => void} fn 预期抛错的函数
   * @param {RegExp} [pattern] 期望的异常信息正则
   * @param {string} [msg=''] 断言失败时的附加说明
   */
  assertThrows(fn, pattern, msg = '') {
    try {
      fn();
    } catch (err) {
      if (pattern && !pattern.test(String(err.message))) {
        throw new Error(`${msg} | 异常信息不匹配，实际: ${err.message}`);
      }
      return;
    }
    throw new Error(`${msg} | 未抛出预期异常`);
  }

  /**
   * 输出测试结果汇总并返回统计
   *
   * @returns {{ passed: number, failed: number }} 通过/失败用例数
   */
  summary() {
    console.log(`\n  ── ${this.label} 测试结果 ──`);
    console.log(`     通过: ${this.passed}  失败: ${this.failed}`);
    if (this.failures.length) {
      console.log(`     失败用例:`);
      for (const f of this.failures) {
        console.log(`       ✗ [${f.section}] ${f.name} → ${f.error.message}`);
      }
    }
    return { passed: this.passed, failed: this.failed };
  }
}

module.exports = { Harness };
