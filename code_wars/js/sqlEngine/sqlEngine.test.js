const { parser } = require('./sqlEngine.utils')
const { OnSplitRegex } = require('./sqlEngine')
const assert = require('assert').strict


const testArr1 = "(1+ (2* 3))".match(OnSplitRegex)
const testArr2 = "1 + (2 * 3)".match(OnSplitRegex)
const testArr3 = "1 + 2 * 3".match(OnSplitRegex)
const testArr6 = "(((1 + 2 * 3)))".match(OnSplitRegex)

const testArr4 = "1 - 2 * 3".match(OnSplitRegex)
const testArr5 = "(1 - 2) * 3".match(OnSplitRegex)

const testArr7 = "NOT 1<=2 OR (0<1 OR 3>2)".match(OnSplitRegex)
[not]
[false]
not false
[true]
[true,true]
[Or, or]
const test1 = parser(testArr1)
const test2 = parser(testArr2)
const test3 = parser(testArr3)
const test6 = parser(testArr6)

const test4 = parser(testArr4)
const test5 = parser(testArr5)

const test7 = parser(testArr7)

assert.strictEqual(test1, 7, 'test1 should equal 7') 
assert.strictEqual(test2, 7, 'test2 should equal 7') 
assert.strictEqual(test3, 7, 'test3 should equal 7') 
assert.strictEqual(test6, 7, 'test6 should equal 7') 
assert.strictEqual(test4, -5, 'test4 should equal -5') 
assert.strictEqual(test5, -3, 'test5 should equal -3') 
assert.strictEqual(test7, true, 'test7 should equal true') 