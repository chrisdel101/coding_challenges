const { OPERATORS, COMMANDS, commandsMap, KEYWORDS, keywordsMap, keywordBoundaries, validTokensOnlyRegex, selectFromRegex, fromJoinRegex, joinOnRegex, onAsStrArgsRegex nonTokenOrSpace, } = require('./sqlEngine.js')
const { PAREN_CLOSE, PAREN_OPEN, MODULO, MUTLI, DIVIDE, ADD, SUBRACT } = OPERATORS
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

// [1,2,3], [*, +] - result operator next
const computeCurrentStack = (tokenStack, operatorStack) => {
  if((tokenStack.length - operatorStack.length) != 1) throw Error("computeCurrentStack: stack lengths mismatch")
  // start with first token alone
  let result = tokenStack.shift()
  for (let i = tokenStack.length - 1; i > 0; i--) {
    const currentOp = operatorStack.shift()
    const nextToken = tokenStack.shift()
    switch(currentOp) {
      case OPERATORS.ADD:
        result = executeAdd(result, nextToken)
        break
      case OPERATORS.SUBRACT:
        result = executeSubtract(result, nextToken)
        break
      case OPERATORS.MUTLI: 
        result = executeMultiplyexecuteSubtract(result, nextToken)
        break
      case OPERATORS.DIVIDE:
        result = executeDivideexecuteSubtract(result, nextToken)
        break
    }
    return result
  
  }
  
};
const compareOperators = (currentOperator, prevOperator) => {

};
const checkParensMatch = (parensArr) => {
  let total = 0
  parensArr.forEach(paren => {
    if(paren === PAREN_CLOSE) total++
    else if(paren === PAREN_OPEN) total--
  })
  return !!total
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
      const currentStack = stacksStack[0];
      if (!currentStack.length) throw Error("Stacks cannot be empty");
      const current = commaSepLexemeArr[i];
      const next = commaSepLexemeArr[i+1];
      const previous = commaSepLexemeArr[i-1];
      const [tokenStack, operatorStack] = currentStack;
      // 3 cases: nested (()), (condition), IN(1,2,3)
      if (current === PAREN_OPEN) {
        // add new stack
        stacksStack.unshift(new StacksStore());
        // add parens to P stack
        parensArr.push(current);
        // * - check if previous is token, add '*' to OP stack
        if(commaSepLexemeArr[i-1] && commaSepLexemeArr[i-1].match(validTokensOnlyRegex) || commaSepLexemeArr[i-1] || PAREN_CLOSE){
          operatorStack.push(OPERATORS.MUTLI)
        } 
      // ) execute stack and remove it
      } else if (current === PAREN_CLOSE) {
        // add parens to P stack
        parensArr.push(current);
        // check opening brackets match existing
        if(!checkParensMatch()) throw Error("Parens mismatch")
        const result = computeCurrentStack(tokenStack, operatorStack);
        // remove current stack
        stacksStack.shift()
        if(!stacksStack[0]) throw Error("stack is misssing")
        // push result to prev stack
        stacksStack[0].tokenStack.shift(result)

      } else if (current in [OPERATORS.DIVIDE, OPERATORS.MUTLI, OPERATORS.MODULO]) {
        // check previous is not a symbol error
          if(previous && previous.match(nonTokenOrSpace) || [...KEYWORDS, ...COMMANDS].includes(previous)) throw Error(`Operator error. Cannot execute ${current}following ${previous} symbol`)
          // add to stack
          operatorStack.unshift(current)

        // if it's + or -
      } else if (current in [OPERATORS.ADD, OPERATORS.SUBRACT]) {
        // if prev is ) or valid token add + to stack
        if(previous === PAREN_CLOSE || previous.match(validTokensOnlyRegex)){
          operatorStack.push(ADD)
        }
          
      } else if(current === keywordsMap.NOT){
        
      } else if (PRECEDENCE_GROUPS[1].includes(current)) {
            
      }
        if(commaSepLexemeArr[i-i] === ')' || typeof )

        // // check next value isntoken in stack
        // if(!tokenStack.length)
        //     throw Error(`Invalid operator ${current}`)
        operatorStack.unshift(current);
      } else if (current === OPERATORS.MUTLI || current === OPERATORS.DIVIDE) {
        operatorStack.unshift(current);
      } else {
        tokenStack.unshift(current);
      }
    
    // parens stack must be empty
    if (parensArr.length) throw Error("Unmatched opening bracket");
  } catch (e) {
    console.error("Catch", e);
  }
};
const wordAndParts = /\w+(?:\.\w+)*/.source;
const OnSplitRegex = new RegExp(
  String.raw`${wordAndParts}|(=|>=|<=|<>|>|<|!=|\)|\(|\*|\/|\+|\-|\'.*?\'|\,)`,
  "gi",
);
const commaSepLexemeArr =
  "(a.id = b.id OR (a.x<>b.x) OR (a.y + 2 <= POWER(2,2)))".match(OnSplitRegex);
const commaSepLexemeArr1 =
  "(a.id = b.id OR (a.x<>b.x) OR (a.y + 2 <= POWER(2,2)))".match(OnSplitRegex);
const commaSepLexemeArr2 = "(-2 * 2 * (6 + 4) / 2".match(OnSplitRegex);
parser(commaSepLexemeArr2);

module.exports = { parser };
