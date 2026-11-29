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
  [KEYWORDS.MUTLI, KEYWORDS.DIVIDE, KEYWORDS.MODULO],
  [KEYWORDS.ADD, KEYWORDS.SUBRACT],
  [">", "<", "<>", "!="],
];
const executeAdd = (a, b) => {
  return Number(a) + Number(b)
}
const executeSubtract = (a, b) => {
  return Number(a) - Number(b)
}
const executeMultiply = (a, b) => {
  return Number(a) +  Number(b)
}
const executeDivide = (a, b) => {
   return Number(a) /  Number(b)
}
const executeNegation = (a) => {
  return -(Number(a))
}

// [1,2,3], [*, +] - result operator next
const computeCurrentStack = (tokenStack, operatorStack) => {
  if((tokenStack.length - operatorStack.length) != 1) throw Error("computeCurrentStack: stack lengths mismatch")
  // start with first token alone
  let result = tokenStack.shift()
  for (let i = tokenStack.length - 1; i >= 0; i--) {
    const currentOp = operatorStack.shift()
    const nextToken = tokenStack.shift()
    switch(currentOp) {
      case ARITHMETIC_OPERATORS.ADD:
        result = executeAdd(result, nextToken)
        break
      case ARITHMETIC_OPERATORS.SUBRACT:
        result = executeSubtract(result, nextToken)
        break
      case ARITHMETIC_OPERATORS.MUTLI: 
        result = executeMultiply(result, nextToken)
        break
      case ARITHMETIC_OPERATORS.DIVIDE:
        result = executeDivide(result, nextToken)
        break
    }
    return result
  
  }
  
};
const compareOperators = (currentOperator, prevOperator) => {

};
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
    const operatorStack = [];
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
      let {tokenStack, operatorStack } = currentStore;
      // 3 cases: nested (()), (condition), IN(1,2,3)
      if (current === PAREN_OPEN) {
        // add new stack
        stacksStack.unshift(new StacksStore());
        // recompute stack vals
        tokenStack = stacksStack[0].tokenStack
        operatorStack = stacksStack[0].operatorStack
        // add parens to P arr
        parensArr.push(current);
        // prev is token 3( or parens_close )( - multiply
        if(previous && previous.match(validTokensOnlyRegex) || previous === PAREN_CLOSE){
          operatorStack.unshift(ARITHMETIC_OPERATORS.MUTLI)
        } 
      // ) execute stack and remove it
      } else if (current === PAREN_CLOSE) {
        // add parens to P stack
        parensArr.push(current);
        // check opening brackets match existing
        const parensCount = getParensCount(parensArr)
        // check opening parens >= closing
        if(parensCount[ARITHMETIC_OPERATORS.PAREN_OPEN] < parensCount[ARITHMETIC_OPERATORS.PAREN_CLOSE]) {
          throw Error("Parens mismatch on closing braces")
        } 
        const result = computeCurrentStack(tokenStack, operatorStack);
        // remove current stack
        stacksStack.shift()
        if(!stacksStack[0]) throw Error("stack is misssing")
        // recompute stack val
        tokenStack = stacksStack[0].tokenStack
        // push result to prev stack
        tokenStack.unshift(result)

      } else if ( [ARITHMETIC_OPERATORS.DIVIDE, ARITHMETIC_OPERATORS.MUTLI, ARITHMETIC_OPERATORS.MODULO].includes(current)) {
        // check previous is not a symbol, expect ), then error
          if(previous && previous !== ARITHMETIC_OPERATORS.PAREN_CLOSE && previous.match(nonTokenOrSpace) || [...KEYWORDS, ...COMMANDS].includes(previous)) throw Error(`Operator error. Cannot execute ${current}following ${previous} symbol`)
          // add to stack
          operatorStack.unshift(current)

        // if it's + or -
      } else if([ARITHMETIC_OPERATORS.ADD, ARITHMETIC_OPERATORS.SUBRACT].includes(current)) {
        // if prev is ) or valid token add + to stack
        if(previous === PAREN_CLOSE || previous.match(validTokensOnlyRegex)){
          operatorStack.push(ADD)
        }
          
      } else if(COMPARISON_OPERATORS.current){
        tokenStack.unshift(current)
      } else if(LOGICAL_OPERATORS.current){
        operatorStack.unshift(current)
      // hitting here it's a token
      } else {
        // if prev was minus negate it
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
    const parensCount = getParensCount(parensArr)
    // parens stack must be empty
    if (parensCount[ARITHMETIC_OPERATORS.PAREN_OPEN] !== parensCount[ARITHMETIC_OPERATORS.PAREN_CLOSE]) throw Error("Unmatched opening bracket");
  } catch (e) {
    console.error("Catch", e);
  }
};

const commaSepLexemeArr =
  "(a.id = b.id OR (a.x<>b.x) OR (a.y + 2 <= POWER(2,2)))".match(OnSplitRegex);
const commaSepLexemeArr1 =
  "(a.id = b.id OR (a.x<>b.x) OR (a.y + 2 <= POWER(2,2)))".match(OnSplitRegex);
const commaSepLexemeArr2 = "(-2 * 2 * (6 + 4) / 2)".match(OnSplitRegex);
parser(commaSepLexemeArr2);

// module.exports = { parser };
