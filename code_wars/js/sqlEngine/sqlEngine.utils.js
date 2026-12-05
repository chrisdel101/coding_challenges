const { ARITHMETIC_OPERATORS, LOGICAL_OPERATORS, BOOLEANS, OnSplitRegex  } = require('./sqlEngine.js')
const { PAREN_CLOSE, PAREN_OPEN } = ARITHMETIC_OPERATORS
class StacksStore {
  tokenStack;
  operatorStack;
  constructor() {
    this.tokenStack = [];
    this.operatorStack = [];
  }
}   
// argsList is sed'd args that are split by literal inline comma
const exectuteIN = (val, argsList, parser) => {
    // split into string arguments by inline commas
    const splitArgs = argsList.join(' ')
    .split(' , ')
    // split into parsable strs and run
    const parsedResults = splitArgs.map(arg => {
        return parser(arg.match(OnSplitRegex))
    })
    // 2 IN(1, 2) is 2 = 1 or 2 = 2 or..
    // check if val = any results
    return parsedResults.some(result => executeEqualTo(val, result))  
}
// NOT is applied to the right - takes a condition or boolean
const executeNOT = (a) => {
  if(typeof a !== 'boolean' && BOOLEANS[a?.toUpperCase?.()] === undefined) throw Error('executeNOT: notCondition is not correct bool')
  a = typeof a === 'boolean' ? a :  BOOLEANS[a?.toUpperCase?.()]
  return !(a)
}
// takes AND two stack values to compare
const executeAND = (a, b) => {
  if(![a,b].every(val => typeof val === 'boolean' ||  BOOLEANS[val?.toUpperCase?.()] !== undefined)) throw Error('executeAND: bool input is not correct')
  // handle bools or strs
  a = typeof a === 'boolean' ? a :  BOOLEANS[a.toUpperCase()]
  b = typeof b === 'boolean' ? b :  BOOLEANS[b.toUpperCase()]
  return a && b
}
// takes OR two stack values to compare
const executeOR = (a, b) => {
  if(![a,b].every(val => typeof val === 'boolean' ||  BOOLEANS[val?.toUpperCase?.()] !== undefined)) throw Error('executeOR: bool input is not correct')
     // handle bools or strs
  a = typeof a === 'boolean' ? a :  BOOLEANS[a.toUpperCase()]
  b = typeof b === 'boolean' ? b :  BOOLEANS[b.toUpperCase()]
  return a || b
}
// exprArrs is arr or arrs - each arr is expression to parse  - only handles numbers
const exectuteBETWEEN = (val, exprArrs, parser) => {
    // split into parsable strs and run
    const [low, high] = exprArrs.map(exprArr => parser(exprArr))
    // get the value is between low and high
    return executeAND(executeGreaterThanEqualTo(val, low), executeLessThanEqualTo(val, high))
}
const executeAdd = (a, b) => {
  return Number(a) + Number(b)
}
const executeSubtract = (a, b) => {
  return Number(a) - Number(b)
}
const executeMultiply = (a, b) => {
  return Number(a) * Number(b)
}
const executeDivide = (a, b) => {
   return Number(a) / Number(b)
}
const executeModulo = (a, b) => {
   return Number(a) % Number(b)
}
const executeLessThanEqualTo = (a, b) => {
  return Number(a) <= Number(b)
}
const executeLessThan = (a, b) => {
  return Number(a) < Number(b)
}
const executeGreaterThanEqualTo = (a, b) => {
  return Number(a) >= Number(b)
}
const executeGreaterThan = (a, b) => {
  return Number(a) > Number(b)
}
const executeEqualTo = (a, b) => {
  return String(a) === String(b)
}
const executeInequalTo = (a, b) => {
  return String(a) !== String(b)
}

// [1,2,3], [*, +] - inputs can be full stacks or segments
const computeInputStacks = (tokenStack, operatorStack, allOperatorsExecutionMap) => {
    // start with first token alone
    let result = tokenStack.shift()
    while (operatorStack.length) {
      const currentOp = operatorStack.shift()
      const executor = allOperatorsExecutionMap[currentOp]
      if(currentOp === LOGICAL_OPERATORS.NOT) result = executor(result)
      // shift off token inline as next token
      else executor && (result = executor(tokenStack.shift(), result))
    }
    return result
  
};
// if current is LE prev operator execute the prev since its GE
const isCurrentOperatorLower = (currentOperator, prevOperator, precedenceMap) => {
  if(!prevOperator) return
  const currentValue = precedenceMap.get(currentOperator)
  const prevValue = precedenceMap.get(prevOperator)
  return currentValue <= prevValue ? true : false 
}
// run only after GE prev operator is true- takes stacks by reference 
const computeAllOperatorPrecedence = (currentOperator, tokenStack, operatorStack, precedenceMap, allOperatorsExecutionMap) => {
    while(isCurrentOperatorLower(currentOperator, operatorStack[0], precedenceMap)) {
      const operatorValues = [operatorStack.shift()]
      const result = computeInputStacks(tokenStack, operatorValues, allOperatorsExecutionMap)
      tokenStack.unshift(result)
    }
}
// get count of each parens
const getParensCount = (parensArr) => {
  return parensArr.reduce((acc, paren) => { 
    acc[paren] = (acc[paren] || 0) + 1
    return acc; }, {})
}
const checkParensMatch = (parensArr) => {
//   no parens is a fail
  if(!parensArr?.length) return false
  // total should be zero if matches balance 
  let totalOpen = 0
  let totalClose = 0
  parensArr.forEach(paren => {
    if(paren === PAREN_CLOSE) totalClose++
    else if(paren === PAREN_OPEN) totalOpen++
  })
  return totalOpen === totalClose
}

module.exports = {
  StacksStore,
  exectuteIN,
  executeNOT,
  executeAND,
  executeOR,
  executeAdd,
  executeSubtract,
  executeMultiply,
  executeDivide,
  executeModulo,
  executeLessThanEqualTo,
  executeLessThan,
  executeGreaterThanEqualTo,
  executeGreaterThan,
  executeEqualTo,
  executeInequalTo,
  computeInputStacks,
  isCurrentOperatorLower,
  computeAllOperatorPrecedence,
  getParensCount,
  checkParensMatch,
  exectuteBETWEEN
}

