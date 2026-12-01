const { ARITHMETIC_OPERATORS, COMMANDS, commandsMap, KEYWORDS, keywordsMap, keywordBoundaries, validTokensOnlyRegex, selectFromRegex, fromJoinRegex, joinOnRegex, onAsStrArgsRegex, nonTokenOrSpace, COMPARISON_OPERATORS, LOGICAL_OPERATORS, wordAndParts, OnSplitRegex } = require('./sqlEngine.js')
const { PAREN_CLOSE, PAREN_OPEN, MODULO, MUTLI, DIVIDE, ADD, SUBRACT } = ARITHMETIC_OPERATORS
class StacksStore {
  tokenStack;
  operatorStack;
  constructor() {
    this.tokenStack = [];
    this.operatorStack = [];
  }
}
const PRECEDENCE_GROUPS = [
  [ARITHMETIC_OPERATORS.MUTLI, ARITHMETIC_OPERATORS.DIVIDE, ARITHMETIC_OPERATORS.MODULO],
  [ARITHMETIC_OPERATORS.ADD, ARITHMETIC_OPERATORS.SUBRACT],
  Object.values(COMPARISON_OPERATORS),
  Object.values(LOGICAL_OPERATORS)

];
// NOT is applied to the right - takes a condition or boolean
const executeNOT = (a) => {
  if(typeof a !== 'boolean') throw Error('executeNOT: notCondition is not correct bool')
  return !(a)
}
// takes AND two stack values to compare
const executeAND = (a, b) => {
  if(![a,b].every(isBool => typeof andConditionsToCheck === 'boolean')) throw Error('executeAND: bool input is not correct')
  return a && b
}
// takes OR two stack values to compare
const executeOR = (a, b) => {
  if(![a,b].every(isBool => typeof tokenStackbool === 'boolean')) throw Error('executeOR: bool input is not correct')
  return a || b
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
const executeNegation = (a) => {
  return -(Number(a))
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
  return Number(a) === Number(b)
}
const executeInequalTo = (a, b) => {
  return Number(a) !== Number(b)
}
const comparisonExecutionMap = {
  [COMPARISON_OPERATORS.GREATER_EQUAL]: executeGreaterThanEqualTo,
  [COMPARISON_OPERATORS.GREATER]: executeGreaterThan,
  [COMPARISON_OPERATORS.LESS_EQUAL]: executeLessThanEqualTo,
  [COMPARISON_OPERATORS.LESS]: executeLessThan,
  [COMPARISON_OPERATORS.EQUAL]: executeEqualTo,
  [COMPARISON_OPERATORS.INEQUAL]: executeInequalTo,
}
const arithmeticExecutionMap = {
  [ARITHMETIC_OPERATORS.ADD]: executeAdd,
  [ARITHMETIC_OPERATORS.DIVIDE]: executeDivide,
  [ARITHMETIC_OPERATORS.MUTLI]: executeMultiply,
  [ARITHMETIC_OPERATORS.MODULO]: executeModulo,
}
const logicalExecutionMap = {
  [LOGICAL_OPERATORS.AND]: executeAND,
  [LOGICAL_OPERATORS.OR]: executeOR,
  [LOGICAL_OPERATORS.NOT]: executeNOT,
}
const allOperatorsExecutionMap = {
  ...comparisonExecutionMap,
  ...arithmeticExecutionMap,
  ...logicalExecutionMap
}


// [1,2,3], [*, +] - inputs can be full stacks or segments
const computeInputStacks = (tokenStack, operatorStack) => {
  // check if logical operation
  // if((tokenStack.length - operatorStack.length) != 1) throw Error("computeInputStacks: stack lengths mismatch")
  let isNotOperator = operatorStack[0]
  // start with first token alone
  let result = tokenStack.shift()
  for (let i = tokenStack.length - 1; i >= 0; i--) {
    currentOp = operatorStack.shift()
    const nextToken = tokenStack.shift()
    const executor = allOperatorsExecutionMap[currentOp]
    if(currentOp === LOGICAL_OPERATORS.NOT) result = executeNOT(result)
    else executor && (result = executor(nextToken, result))
  }
  return result
  
};
// if current is LE prev operator execute the prev since its GE
const isCurrentOperatorLower = (currentOperator, prevOperator, precedenceMap) => {
  if(!prevOperator) return
  const currentValue = precedenceMap.get(currentOperator)
  const prevValue = precedenceMap.get(prevOperator)
  return currentValue <= prevValue ? true : false 
};
// run only after GE prev operator is true- takes stacks by reference 
const computeAllOperatorPrecedence = (currentOperator, tokenStack, operatorStack, precedenceMap) => {
    while(isCurrentOperatorLower(currentOperator, operatorStack[0], precedenceMap)) {
      // filter out any undefined - if single bool only
      const stackValues = [tokenStack.shift(), tokenStack.shift()].filter(val => !!val)
      const operatorValues = [operatorStack.shift()]
      const result = computeInputStacks(stackValues, operatorValues)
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
  // total should be zero if matches balance 
  let total = 0
  parensArr.forEach(paren => {
    if(paren === PAREN_CLOSE) total++
    else if(paren === PAREN_OPEN) total--
  })
  return total <= 0 ? false : true
}
const parser = (commaSepLexemeArr) => {
  try {
    // arr of stacks- need push to end and pop off end
    const stacksStack = [new StacksStore()]; // add init stack
    const parensArr = [];
    const precedenceMap = new Map();
    [...PRECEDENCE_GROUPS].reverse().forEach((group, level) => {
      for (const op of group) {
        precedenceMap.set(op, level);
      }
    });
    for (let i = 0; i < commaSepLexemeArr.length; i++) {
      if (!stacksStack) throw Error("Stacks cannot be empty");
      const current = commaSepLexemeArr[i];
      const next = commaSepLexemeArr[i+1];
      const currentStore = stacksStack[0];
      const previous = commaSepLexemeArr[i-1];
      let { tokenStack, operatorStack } = currentStore;
      // 3 cases: nested (()), (condition), IN(1,2,3)
      if (current === PAREN_OPEN) {
        // add new stack
        stacksStack.unshift(new StacksStore());
        // add parens to P arr
        parensArr.push(current);
        // MULTIPLY  - prev is token '10(..' or parens_close '..)(..'
        if(previous && previous.match(validTokensOnlyRegex) || previous === PAREN_CLOSE){ 
          // add multiply to parent stack - vals not recomputed
          operatorStack.unshift(ARITHMETIC_OPERATORS.MUTLI)
        } 
        //  // recompute stack vals
        // tokenStack = stacksStack[0].tokenStack
        // operatorStack = stacksStack[0].operatorStack
      // ) execute stack and remove it
      } else if (current === PAREN_CLOSE) {
        // add parens to P stack
        parensArr.push(current);
        // check opening brackets match existing
        const { 
          [PAREN_OPEN]: open,[PAREN_CLOSE]: close
        } = getParensCount(
          parensArr
        )
        // check opening parens >= closing at this point
        if(open < close) {
          throw Error("Parens mismatch on closing braces")
        } 
        const result = computeInputStacks(tokenStack, operatorStack);
        // remove current stack
        stacksStack.shift()
        if(!stacksStack[0]) throw Error("stack is misssing")
        // recompute stack val
        tokenStack = stacksStack[0].tokenStack
        // push result to prev stack
        tokenStack.unshift(result)

      } else if ( [ARITHMETIC_OPERATORS.DIVIDE, ARITHMETIC_OPERATORS.MUTLI, ARITHMETIC_OPERATORS.MODULO].includes(current)) {
        //  check previous is not a symbol (<=, =, etc), expect parens ')' - then error
          if(previous && previous !== ARITHMETIC_OPERATORS.PAREN_CLOSE && previous.match(nonTokenOrSpace) || [...KEYWORDS, ...COMMANDS].includes(previous)) {
            throw Error(`Operator error. Cannot execute ${current}following ${previous} symbol`)
          }
          if(isCurrentOperatorLower(current, operatorStack[0], precedenceMap)) {
            computeAllOperatorPrecedence(current, tokenStack, operatorStack, precedenceMap)
            // const stackValues = [tokenStack.shift(), tokenStack.shift()]
            // const operatorValues = [operatorStack.shift()]
            // const result = computeInputStacks(stackValues, operatorValues)
            // tokenStack.unshift(result)
          }
          // add to stack
          operatorStack.unshift(current)

          
          // if it's + or -
        } else if([ARITHMETIC_OPERATORS.ADD, ARITHMETIC_OPERATORS.SUBRACT].includes(current)) {
          if(isCurrentOperatorLower(current, operatorStack[0], precedenceMap)) {
            computeAllOperatorPrecedence(current, tokenStack, operatorStack, precedenceMap)
          }
          // if prev is ) or valid token add + to stack
          if(previous === PAREN_CLOSE || previous.match(validTokensOnlyRegex)){
            operatorStack.push(ADD) 
          }
          
      } else if(Object.values(COMPARISON_OPERATORS).includes(current)){
        // if current op is located execute the prev operator
        if(isCurrentOperatorLower(current, operatorStack[0], precedenceMap)) {
          computeAllOperatorPrecedence(current, tokenStack, operatorStack, precedenceMap)
        }
        operatorStack.unshift(current)
      } else if(LOGICAL_OPERATORS[current]){
         if(isCurrentOperatorLower(current, operatorStack[0], precedenceMap)) {
          computeAllOperatorPrecedence(current, tokenStack, operatorStack, precedenceMap)
        }
        operatorStack.unshift(current)
      // hitting here it's a token
      } else {
        // ADD NEGATIVE - if prev was minus negate it
        if(previous === ARITHMETIC_OPERATORS.SUBRACT){
          const negateCurrent = executeNegation(current)
          tokenStack.unshift(negateCurrent)
        // prev is closing parens ex (2)3 - multiply
        } else if(previous === PAREN_CLOSE){
          operatorStack.unshift(ARITHMETIC_OPERATORS.MUTLI)
        } else {
          tokenStack.unshift(current)
        }
      }
    }
    const { tokenStack, operatorStack } = stacksStack[0]
    const result = computeInputStacks(tokenStack, operatorStack)
    const { 
      [PAREN_OPEN]: open,[PAREN_CLOSE]: close
    } = getParensCount(
      parensArr
    )
    // parens stack must be empty
    if (open !== close)
      throw Error("Unmatched opening bracket at end");
    return result
  } catch (e) {
    console.error("Catch", e);
  }
};

const commaSepLexemeArr =
  "(a.id = b.id OR (a.x<>b.x) OR (a.y + 2 <= POWER(2,2)))".match(OnSplitRegex);
const commaSepLexemeArr1 =
  "(a.id = b.id OR (a.x<>b.x) OR (a.y + 2 <= POWER(2,2)))".match(OnSplitRegex);
const commaSepLexemeArr2 = "NOT (-2 * 2 * (6 + 4) / 2)".match(OnSplitRegex);
const commaSepLexemeArr3 = "3 (-2 * 2 != (6 + 4) / 2) OR NOT FALSE".match(OnSplitRegex);
const commaSepLexemeArr4 = "NOT (-2 >= 3) OR NOT false".match(OnSplitRegex);
const commaSepLexemeArr5 = "NOT 1<=2 OR (0<1 OR 3>2)".match(OnSplitRegex);
const commaSepLexemeArr7 = "NOT true OR true".match(OnSplitRegex);
// const testArr = "(((1+ (2* 3))))".match(OnSplitRegex)
// parser(testArr)
parser(commaSepLexemeArr7);

module.exports = { parser };


