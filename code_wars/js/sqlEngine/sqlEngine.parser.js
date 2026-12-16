const { ARITHMETIC_OPERATORS, COMMANDS, commandsMap, KEYWORDS, keywordsMap, keywordBoundaries, validTokensOnlyRegex, selectFromRegex, fromJoinRegex, joinOnRegex, onAsStrArgsRegex, nonTokenOrSpace, COMPARISON_OPERATORS, LOGICAL_OPERATORS, OnSplitRegex, BOOLEANS, extractInParens } = require('./sqlEngine.utils.js')
const { PAREN_CLOSE, PAREN_OPEN, MODULO, MUTLI, DIVIDE, ADD, SUBRACT } = ARITHMETIC_OPERATORS
const { StacksStore, exectuteIN, exectuteBETWEEN, executeNOT, executeAND, executeOR, executeAdd, executeSubtract, executeMultiply, executeDivide, executeModulo, executeLessThanEqualTo, executeLessThan, executeGreaterThanEqualTo, executeGreaterThan, executeEqualTo, executeInequalTo, computeInputStacks, isCurrentOperatorLower, computeAllOperatorPrecedence, getParensCount, checkParensMatch } = require('./sqlEngine.utils.js')

const PRECEDENCE_GROUPS = [
  [ARITHMETIC_OPERATORS.MUTLI, ARITHMETIC_OPERATORS.DIVIDE, ARITHMETIC_OPERATORS.MODULO],
  [ARITHMETIC_OPERATORS.ADD, ARITHMETIC_OPERATORS.SUBRACT], //1
  [...Object.values(COMPARISON_OPERATORS),keywordsMap.IN, keywordsMap.BETWEEN,keywordsMap.LIKE, keywordsMap.IS], //2
  ...Object.values(LOGICAL_OPERATORS).map(op => [op]) //3

];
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


// [NOT] x IS [NOT] y
// [NOT] x [NOT] IN (list)
// [NOT] x [NOT] BETWEEN a AND b
// [NOT] x [NOT] LIKE pattern 
// [NOT] x NOT NULL
const parser = (commaSepArr) => {
  try {
    if(!commaSepArr) return
    let commaSepArrCopy = [...commaSepArr]
    // manually wrap with parens - handles final calculation on last parens
    commaSepArrCopy.unshift(ARITHMETIC_OPERATORS.PAREN_OPEN)
    commaSepArrCopy.push(ARITHMETIC_OPERATORS.PAREN_CLOSE)
    const stacksStack = []; //stack of stacks
    const parensArrs = [[]] //stack of stacks - add bottom stack 
    const precedenceMap = new Map();
    [...PRECEDENCE_GROUPS].reverse().forEach((group, level) => {
      for (const op of group) {
        precedenceMap.set(op, level);
      }
    });
    let result
    for (let i = 0; i < commaSepArrCopy.length; i++) {
      if (!stacksStack) throw Error("Stacks cannot be empty");
      const current = commaSepArrCopy[i];
      const next = commaSepArrCopy[i+1];
      const previous = commaSepArrCopy[i-1];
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
        parensArrs[0].push(current);
      // ) execute stack and remove it
      } else if (current === PAREN_CLOSE) {
        // add parens to P stack
        parensArrs[0].push(current);
        // check opening brackets match existing
        const { [PAREN_OPEN]: open,[PAREN_CLOSE]: close } = getParensCount(parensArrs[0])
        // check opening parens >= closing at this point
        if(open < close) {
          throw Error("Parens mismatch on closing braces")
        } 
        result = computeInputStacks(stacksStack[0].tokenStack, stacksStack[0].operatorStack, allOperatorsExecutionMap);
        // remove current stack
        stacksStack?.shift()
        // if(!stacksStack[0]) throw Error("stack is misssing")
        if(stacksStack[0]){
          // recompute stack val
        stacksStack[0].tokenStack.unshift(result)
        // push result to prev stack
        }

      } else if ([ARITHMETIC_OPERATORS.DIVIDE, ARITHMETIC_OPERATORS.MUTLI, ARITHMETIC_OPERATORS.MODULO].includes(current)) {
        //  check previous is not a symbol (<=, =, etc), expect parens ')' - then error
          if(previous && previous !== ARITHMETIC_OPERATORS.PAREN_CLOSE && previous.match(nonTokenOrSpace) || [...KEYWORDS, ...COMMANDS].includes(previous)) {
            throw Error(`Operator error. Cannot execute ${current}following ${previous} symbol`)
          }
         
          if(isCurrentOperatorLower(current, stacksStack[0].operatorStack[0], precedenceMap)) {
            computeAllOperatorPrecedence(current, stacksStack[0].tokenStack, stacksStack[0].operatorStack, precedenceMap, allOperatorsExecutionMap)
          }
          // add to stack
          stacksStack[0].operatorStack.unshift(current)
          // if it's + or -
        } else if([ARITHMETIC_OPERATORS.ADD, ARITHMETIC_OPERATORS.SUBRACT].includes(current)) {
          // if prev is ) or valid token add + to stack
          if(previous === PAREN_CLOSE || previous.match(validTokensOnlyRegex)){
            computeAllOperatorPrecedence(current, stacksStack[0].tokenStack, stacksStack[0].operatorStack, precedenceMap,allOperatorsExecutionMap)
            stacksStack[0].operatorStack.unshift(ADD)
          }
          // every minus is -1 * whatever comes next
          if(current === SUBRACT){
            stacksStack[0].tokenStack.unshift(-1)
            stacksStack[0].operatorStack.unshift(MUTLI)
          }
      } else if(Object.values(COMPARISON_OPERATORS).includes(current)){
        // if current op is located execute the prev operator
        if(isCurrentOperatorLower(current, stacksStack[0].operatorStack[0], precedenceMap)) {
          computeAllOperatorPrecedence(current, stacksStack[0].tokenStack, stacksStack[0].operatorStack, precedenceMap, allOperatorsExecutionMap)
        }
        stacksStack[0].operatorStack.unshift(current)
      } else if(LOGICAL_OPERATORS[current] || keywordsMap[current]){
          if (previous === PAREN_CLOSE ||previous.match(validTokensOnlyRegex)) {
            computeAllOperatorPrecedence(current, stacksStack[0].tokenStack, stacksStack[0].operatorStack, precedenceMap, allOperatorsExecutionMap)
            
          }
          if(current === keywordsMap.IN){
            let j = i+1 //first IN parens
            const tempParensArr = []
            while(!checkParensMatch(tempParensArr)){
              let tempCurent = commaSepArrCopy[j]
              if(tempCurent === ARITHMETIC_OPERATORS.PAREN_CLOSE || tempCurent === ARITHMETIC_OPERATORS.PAREN_OPEN){
                tempParensArr.push(tempCurent)
              }
              j++
            }
            // j is end of IN parens - we need all this
            const inArgs = commaSepArrCopy.slice(i+2, j-1)
            const result = exectuteIN(stacksStack[0].tokenStack.shift(), inArgs, parser)
            stacksStack[0].tokenStack.unshift(result)
            // jump ahead to the end of the IN
            i = j - 1 
          } else if(current === keywordsMap.BETWEEN){
            let j = i+1 //first after BETWEEN
            let tempParensArr = []
            // find next operator LE current BETWEEN
            const tempOpertatorStack = []
            const lhs = []
            const rhs = []
            const condition = () => {
              return commaSepArrCopy[j]!== undefined && !isCurrentOperatorLower(commaSepArrCopy[j], current, precedenceMap) && 
              // add extra ( to start - will break on any wrong ended )
              !checkParensMatch([PAREN_OPEN, ...tempParensArr, commaSepArrCopy[j]]) || tempOpertatorStack[0] !== LOGICAL_OPERATORS.AND 
            }
            
            while(condition())
            {
              // store AND operator
              let current = commaSepArrCopy[j]
              if(current === ARITHMETIC_OPERATORS.PAREN_CLOSE || current === ARITHMETIC_OPERATORS.PAREN_OPEN){
                tempParensArr.push(current)
              }
              // temp tempParensArr when AND is hit
              current === LOGICAL_OPERATORS.AND && tempOpertatorStack.push(current) && (tempParensArr = [])
              // push to rhs after AND
              if(current !== LOGICAL_OPERATORS.AND && tempOpertatorStack[0] === LOGICAL_OPERATORS.AND){
                rhs.push(current)
                // lhs before AND``
              } else if(current !== LOGICAL_OPERATORS.AND && tempOpertatorStack[0] !== LOGICAL_OPERATORS.AND) {
                lhs.push(current)
              }
              j++
            }
            // expression for a AND b
            const btwExpressionArr = commaSepArrCopy.slice(i+1,j)
           
            const result = exectuteBETWEEN(stacksStack[0].tokenStack.shift(),[lhs, rhs], parser)
            stacksStack[0].tokenStack.unshift(result)
            // move cursor past between
            i = j - 1 
          } else {
            stacksStack[0].operatorStack.unshift(current)

        } 
      // hitting here it's a token
      } else {
        // prev is closing parens ex (2)3 - multiply
        if(previous === PAREN_CLOSE){
          stacksStack[0].operatorStack.unshift(ARITHMETIC_OPERATORS.MUTLI)
        } else {
          stacksStack[0].tokenStack.unshift(current)
        }
      }
    }
    const { [PAREN_OPEN]: open, [PAREN_CLOSE]: close } = getParensCount(parensArrs[0])
    // parens stack must be empty
    if (open !== close)
      throw Error("Unmatched opening bracket at end");
    return result
  } catch (e) {
    console.error("Catch", e);
  }
};

const commaSepArrCopy =
  "(a.id = b.id OR (a.x<>b.x) OR (a.y + 2 <= POWER(2,2)))".match(OnSplitRegex);
const commaSepLexemeArr1 =
  "(a.id = b.id OR (a.x<>b.x) OR (a.y + 2 <= POWER(2,2)))".match(OnSplitRegex);
const commaSepLexemeArr2 = "NOT (-2 * 2 * (6 + 4) / 2)".match(OnSplitRegex);
const commaSepLexemeArr3 = "3 (-2 * 2 != (6 + 4) / 2) OR NOT FALSE".match(OnSplitRegex);
const commaSepLexemeArr4 = "NOT (-2 >= 3) OR NOT false".match(OnSplitRegex);
const commaSepLexemeArr5 = "NOT 1<=2 OR (0<1 OR 3>2)".match(OnSplitRegex);
// const commaSepLexemeArr7 = "NOT true AND true".match(OnSplitRegex);
const commaSepLexemeArr6 = "(((1+ (2* 3))))".match(OnSplitRegex)
const commaSepLexemeArr8 = "10 - - - (2 - 3)".match(OnSplitRegex)
const commaSepLexemeArr9 = "(2 + 2) - + - (2 + 2)".match(OnSplitRegex)
const commaSepLexemeArr10 = "(1 = 2 OR (1 <> 2 ))AND 2!=3 OR (0<1 OR   1>1) AND 2<=4 AND 4>=5 AND NOT false BETWEEN 1 AND 10 AND 1 NOT IN(1,2, 3) AND 'hello' IS NOT NULL AND 1 IS NULL AND LOWER('a') NOT LIKE 'a b%' AND 'x' LIKE'x' AND POWER(2,2) == -4".match(OnSplitRegex)
const commaSepLexemeArr11 = "2 * 2 NOT IN(2,(4+4)*3, 8--7)".match(OnSplitRegex)
const commaSepLexemeArr12 = "2 * 2 BETWEEN (2 + 2) AND (4 * 2) OR 1=2".match(OnSplitRegex)
const commaSepLexemeArr13 = "2 * 2 BETWEEN (2 + 2) AND (4 * 2)".match(OnSplitRegex)
const commaSepLexemeArr14 = "NOT 1<=2 OR (0<1 OR 3>2)".match(OnSplitRegex)
const commaSepLexemeArr15 = "5 BETWEEN 1 AND 10".match(OnSplitRegex)
const commaSepLexemeArr16 = "actor_to_movie.movieID = movie.id".match(OnSplitRegex)

parser(OnSplitRegex);

module.exports = { parser };


