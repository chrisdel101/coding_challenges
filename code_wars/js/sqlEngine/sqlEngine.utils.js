const { ARITHMETIC_OPERATORS, COMMANDS, commandsMap, KEYWORDS, keywordsMap, keywordBoundaries, validTokensOnlyRegex, selectFromRegex, fromJoinRegex, joinOnRegex, onAsStrArgsRegex, nonTokenOrSpace, COMPARISON_OPERATORS, LOGICAL_OPERATORS, wordAndParts, OnSplitRegex, BOOLEANS } = require('./sqlEngine.js')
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
  ...Object.values(LOGICAL_OPERATORS).map(op => [op])

];
// NOT is applied to the right - takes a condition or boolean
const executeNOT = (a) => {
  if(typeof a !== 'boolean' && BOOLEANS[a?.toUpperCase()] === undefined) throw Error('executeNOT: notCondition is not correct bool')
  return !(a)
}
// takes AND two stack values to compare
const executeAND = (a, b) => {
  if(![a,b].every(val => typeof val === 'boolean' ||  BOOLEANS[val?.toUpperCase()] !== undefined)) throw Error('executeAND: bool input is not correct')
  // handle bools or strs
  a = typeof a === 'boolean' ? a :  BOOLEANS[a.toUpperCase()]
  b = typeof b === 'boolean' ? b :  BOOLEANS[b.toUpperCase()]
  return a && b
}
// takes OR two stack values to compare
const executeOR = (a, b) => {
  if(![a,b].every(val => typeof val === 'boolean' ||  BOOLEANS[val?.toUpperCase()] !== undefined)) throw Error('executeOR: bool input is not correct')
     // handle bools or strs
  a = typeof a === 'boolean' ? a :  BOOLEANS[a.toUpperCase()]
  b = typeof b === 'boolean' ? b :  BOOLEANS[b.toUpperCase()]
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
  return String(a) === String(b)
}
const executeInequalTo = (a, b) => {
  return String(a) !== String(b)
}
const comparisonExecutionMap = {
  [COMPARISON_OPERATORS.GREATER_EQUAL]: executeGreaterThanEqualTo,
  [COMPARISON_OPERATORS.GREATER]: executeGreaterThan,
  [COMPARISON_OPERATORS.LESS_EQUAL]: executeLessThanEqualTo,
  [COMPARISON_OPERATORS.LESS]: executeLessThan,
  [COMPARISON_OPERATORS.EQUAL]: executeEqualTo,
  [COMPARISON_OPERATORS.BANG_INEQUAL]: executeInequalTo,
  [COMPARISON_OPERATORS.INEQUAL]: executeInequalTo,
}
const arithmeticExecutionMap = {
  [ARITHMETIC_OPERATORS.ADD]: executeAdd,
  [ARITHMETIC_OPERATORS.DIVIDE]: executeDivide,
  [ARITHMETIC_OPERATORS.MUTLI]: executeMultiply,
  [ARITHMETIC_OPERATORS.MODULO]: executeModulo,
  [ARITHMETIC_OPERATORS.SUBRACT]: executeSubtract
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
};
// run only after GE prev operator is true- takes stacks by reference 
const computeAllOperatorPrecedence = (currentOperator, tokenStack, operatorStack, precedenceMap) => {
    while(isCurrentOperatorLower(currentOperator, operatorStack[0], precedenceMap)) {
      // filter out any undefined - if single bool only
      const stackValues = [tokenStack.shift(), tokenStack.shift()].filter(val => val !== undefined)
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
    if(!commaSepLexemeArr) return
    // manually wrap with parens - handles final calculation on last parens
    commaSepLexemeArr.unshift(ARITHMETIC_OPERATORS.PAREN_OPEN)
    commaSepLexemeArr.push(ARITHMETIC_OPERATORS.PAREN_CLOSE)
    // arr of stacks- need push to end and pop off end
    const stacksStack = []; // add init stack
    const parensArr = [];
    const precedenceMap = new Map();
    [...PRECEDENCE_GROUPS].reverse().forEach((group, level) => {
      for (const op of group) {
        precedenceMap.set(op, level);
      }
    });
    let result
    for (let i = 0; i < commaSepLexemeArr.length; i++) {
      if (!stacksStack) throw Error("Stacks cannot be empty");
      const current = commaSepLexemeArr[i];
      const next = commaSepLexemeArr[i+1];
      const previous = commaSepLexemeArr[i-1];
      // 3 cases: nested (()), (condition), IN(1,2,3)
      if (current === PAREN_OPEN) {
        // MULTIPLY  - prev is token '10(..' or parens_close '..)(..'
        if(previous && previous.match(validTokensOnlyRegex) || previous === PAREN_CLOSE){ 
          // add multiply to parent stack - vals not recomputed
          stacksStack[0].operatorStack.unshift(ARITHMETIC_OPERATORS.MUTLI)
        } 
        // add new stack
        stacksStack.unshift(new StacksStore());
        // add parens to P arr
        parensArr.push(current);
      // ) execute stack and remove it
      } else if (current === PAREN_CLOSE) {
        // add parens to P stack
        parensArr.push(current);
        // check opening brackets match existing
        const { [PAREN_OPEN]: open,[PAREN_CLOSE]: close } = getParensCount(parensArr)
        // check opening parens >= closing at this point
        if(open < close) {
          throw Error("Parens mismatch on closing braces")
        } 
        result = computeInputStacks(stacksStack[0].tokenStack, stacksStack[0].operatorStack);
        // remove current stack
        stacksStack?.shift()
        // if(!stacksStack[0]) throw Error("stack is misssing")
        if(stacksStack[0]){
          // recompute stack val
        stacksStack[0].tokenStack.unshift(result)
        // push result to prev stack
        }

      } else if ( [ARITHMETIC_OPERATORS.DIVIDE, ARITHMETIC_OPERATORS.MUTLI, ARITHMETIC_OPERATORS.MODULO].includes(current)) {
        //  check previous is not a symbol (<=, =, etc), expect parens ')' - then error
          if(previous && previous !== ARITHMETIC_OPERATORS.PAREN_CLOSE && previous.match(nonTokenOrSpace) || [...KEYWORDS, ...COMMANDS].includes(previous)) {
            throw Error(`Operator error. Cannot execute ${current}following ${previous} symbol`)
          }
         
          if(isCurrentOperatorLower(current, stacksStack[0].operatorStack[0], precedenceMap)) {
            computeAllOperatorPrecedence(current, stacksStack[0].tokenStack, stacksStack[0].operatorStack, precedenceMap)
          }
          // add to stack
          stacksStack[0].operatorStack.unshift(current)
          // if it's + or -
        } else if([ARITHMETIC_OPERATORS.ADD, ARITHMETIC_OPERATORS.SUBRACT].includes(current)) {
          if(isCurrentOperatorLower(current, stacksStack[0].operatorStack[0], precedenceMap)) {
            computeAllOperatorPrecedence(current, stacksStack[0].tokenStack, stacksStack[0].operatorStack, precedenceMap)
          } else if(previous === PAREN_CLOSE || previous.match(validTokensOnlyRegex)) {
            // always push the plus sign
            if(current === ARITHMETIC_OPERATORS.ADD){
              stacksStack[0].operatorStack.push(ADD) 
            else it's minus sign - push if 
            } else {

            }
          } else if(current === ARITHMETIC_OPERATORS.SUBRACT){ 
            // current & prev are minus it's double negative --2, add + to stack
            if(previous === ARITHMETIC_OPERATORS.SUBRACT){
              stacksStack[0]. operatorStack.push(ADD)
            }
             // if next is ( then  - (...) add minus to stack and zero
            if(next === ARITHMETIC_OPERATORS.PAREN_OPEN){
              !stacksStack[0].tokenStack.length && stacksStack[0].tokenStack.push(0)
              stacksStack[0].operatorStack.push(SUBRACT)
              // if prev is ) or valid token add + to stack
          }
        } 
      } else if(Object.values(COMPARISON_OPERATORS).includes(current)){
        // if current op is located execute the prev operator
        if(isCurrentOperatorLower(current, stacksStack[0].operatorStack[0], precedenceMap)) {
          computeAllOperatorPrecedence(current, stacksStack[0].tokenStack, stacksStack[0].operatorStack, precedenceMap)
        }
        stacksStack[0].operatorStack.unshift(current)
      } else if(LOGICAL_OPERATORS[current]){
         if(isCurrentOperatorLower(current, stacksStack[0].operatorStack[0], precedenceMap)) {
          computeAllOperatorPrecedence(current, stacksStack[0].tokenStack, stacksStack[0].operatorStack, precedenceMap)
        }
        stacksStack[0].operatorStack.unshift(current)
      // hitting here it's a token
      } else {
        // ADD NEGATIVE - if prev was minus negate it
        if(previous === ARITHMETIC_OPERATORS.SUBRACT){
          const negateCurrent = executeNegation(current)
          stacksStack[0].tokenStack.unshift(negateCurrent)
        // prev is closing parens ex (2)3 - multiply
        } else if(previous === PAREN_CLOSE){
          stacksStack[0].operatorStack.unshift(ARITHMETIC_OPERATORS.MUTLI)
        } else {
          stacksStack[0].tokenStack.unshift(current)
        }
      }
    }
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
// const commaSepLexemeArr7 = "NOT true AND true".match(OnSplitRegex);
const commaSepLexemeArr6 = "(((1+ (2* 3))))".match(OnSplitRegex)
const commaSepLexemeArr8 = "10 - (2 - 3)".match(OnSplitRegex)
// parser(testArr)
parser(commaSepLexemeArr8);

module.exports = { parser };


