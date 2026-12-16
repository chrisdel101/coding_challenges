// ?= lookahead - matches if followed by
// ?<= lookbehind - matches if preceded by
// ?! - negative lookahead - matches if not followed by
// ?: non-capturing group - match all instances

// validTokensOnlyRegex  - match only valid tokens - exclude keywords and symbols
// match if prev is not boundary KEYWORD boundary
// /(\b(?!(?:AND|OR|NOT|BETWEEN|IS NOT NULL|NULL|LIKE|NOT LIKE|POWER|ON))\b)\w+(?:\.\w+)*/gi

// startsWithDigitRegex - /^\d+/
// startEndWithQuotes  - /^'[^']+(?=')/ - ' followed by not ' matches all inner - lookhead for end ' 
// isDigitsAndJunkRegex - ^\d+(?:\D+) 1aaa, 1+1
// - match anything that starts with a digit with a non-digit anywhehere

// nonTokenOrSpace - match any non-word spaces excluded
// (?!\s)\W

// wordAndOptPartsRegex word w dot operator
// /\w+(?:\.\w+)*/

// extractInParens - get all values from IN(1,2,3)
// (?<=\bIN\s*\([^()]*)(?:\w+|[+\-*\/])(?=[^()]*\))

 // - any word if preceded by 'select' them 0+space word 0+space comma 0+space
  // any 0+space if followed by comma or 1+space 'from' no match after
// SELECT -> FROM /(?<=\bselect\s+(?:\w+(?:\.\w+)*\s*,\s*)*)\w+(?:\.\w+)*(?=\s*,|\s+from\b)/gi

 // - any word if preceded by 'from' 0+space word 0+space comma 0+space
  // any 0space+ if followed by comma or 1space+ 'join' or end of line $
// FROM -> JOIN /(?<=\bfrom\s+(?:\w+(?:\.\w+)*\s*,\s*)*)\w+(?:\.\w+)*(?=\s*,|\s+join\b|\s*$)/gi

// JOIN -> ON
// joinOnRegex - get wordAndOptPartsRegex followed by space btw join and ON 
// (?<=\join\s+(?:\w+(?:\.\w+)*\s+)*)\w+(?:\.\w+)*(?=\s*,|\s+on\b)
//
// ON -> as full string JOIN|WHERE
// (?<=\bon\s+((?!join\b)\S+\s+))((?!join\b)\S+|\s+)*
//
// ON -> JOIN|WHERE
// match - not join word+1
// lookbehind - ON 0+space not join word+1 space+1
// - (?<=\bon\s+(?:(?!join\b)\S+\s+)*)(?!join\b)\S+

// ON full str  - (?<=\bon\s+(?:(?!(?:join|where)\b)\S+\s+)*)(?:(?!(?:join|where)\b)\S+|\s+)+
// ON split all chars \w+(?:\.\w+)*|(=|>=|<=|<>|>|<|!=|\)|\(|\*|\\|\+|\-|\'.*?\'|\,)
const ARITHMETIC_OPERATORS = {
  PAREN_OPEN: "(",
  PAREN_CLOSE: ")",
  MODULO: "%",
  MUTLI: "*",
  DIVIDE: "/",
  ADD: "+",
  SUBRACT: "-",
};
const COMPARISON_OPERATORS = {
  EQUAL: "=",
  BANG_INEQUAL: "!=",
  INEQUAL: "<>",
  GREATER: ">",
  LESS: "<",
  GREATER_EQUAL: ">=",
  LESS_EQUAL: "<=",
}
const LOGICAL_OPERATORS = {
  NOT: 'NOT',
  AND: 'AND',
  OR: 'OR'
}
const BOOLEANS = {
  TRUE: true,
  FALSE: false
}
const COMMANDS = ["SELECT", "FROM", "JOIN", "WHERE"]
var commandsMap = Object.fromEntries(COMMANDS.map(v => [v, v]));
const KEYWORDS = ["BETWEEN", "IS NOT NULL", "NULL", "LIKE", "NOT LIKE", "POWER", "ON", "IN", "IS"]
var keywordsMap = Object.fromEntries(KEYWORDS.map(v => [v, v]));
const keywordBoundaries = [
  commandsMap.JOIN, commandsMap.WHERE
]
const startsWithDigitRegex =  /^\d+/
const startEndWithQuotes  = /^'[^']+(?=')/
// check value is all digits - for number vs string,  like w nums inside ex '1hello' - plain 1hello is error
const isDigitsAndJunkRegex = /^\d+(?:\D+)/
// word dot word like movie or movie.id - dot  NOT required
const wordAndOptPartsRegex = /\w+(?:\.\w+)*/
// word dot word - dot required
const wordAndReqPartsRegex = /\w+(?:\.\w+)+/
// str source for wordAndOptPartsRegex
const wordAndOptPartsREstr = wordAndOptPartsRegex.source
// check args are full words not operator or num but allow dot - starts with letter or underscore 
// /^(?!(?:NOT|AND|OR)$)[a-z_]\w*(?:\.\w+)*$/i
const wordValueOnlyRegex = new RegExp(String.raw`^(?!(?:${Object.values(LOGICAL_OPERATORS).join('|')})$)[a-z_]\w*(?:\.\w+)*$`, 'i')
// all non-words, non-spaces
const nonTokenOrSpace = /(?!\s)\W/
// get all word tokens except excluded
const validTokensOnlyRegex = new RegExp(String.raw`(\b(?!(?:${[...KEYWORDS, ...Object.values(LOGICAL_OPERATORS)].join('|')}))\b)\w+(?:\.\w+)*`, 'gi')
// IN get all comma-sep values inside IN(1,2,3)
const extractInParens = new RegExp(String.raw`(?<=\b${keywordsMap.IN}\s*\([^()]*)(?:\w+|[${ARITHMETIC_OPERATORS.ADD}${ARITHMETIC_OPERATORS.MUTLI}${ARITHMETIC_OPERATORS.DIVIDE}${ARITHMETIC_OPERATORS.SUBRACT}])(?=[^()]*\))`, 'gi')
// SElECT -> FROM args -  comma sep wordAndOptPartsRegex list, if preceded by 'select'
const selectFromRegex = new RegExp(String.raw`(?<=\b${commandsMap.SELECT}\s+(?:${wordAndOptPartsREstr}\s*,\s*)*)${wordAndOptPartsREstr}(?=\s*,|\s+${commandsMap.FROM}\b)`, 'gi')
// FROM -> JOIN args - comma sep wordAndOptPartsREstr list, if preceded by 'from'
const fromJoinRegex = new RegExp(
  String.raw`(?<=\b${commandsMap.FROM}\s+(?:${wordAndOptPartsREstr}\s*,\s*)*)${wordAndOptPartsREstr}(?=\s*,|\s+${commandsMap.JOIN}\b|\s*$)`,
  'gi',
)
// JOIN -> ON
const joinOnRegex = new RegExp(
  String.raw`(?<=\b${commandsMap.JOIN}\s+(?:${wordAndOptPartsREstr}\s+)*)${wordAndOptPartsREstr}(?=\s*,|\s+${keywordsMap.ON}\b)`,
  'gi',
)
// ON -> next JOIN/WHERE - each ON clause as one string, e.g. 'a.id = b.id '
// lookbehind: 'ON' + whitespace, then 0+ space-sep tokens that aren't JOIN/WHERE (match starts inside an ON clause)
// main: greedy run of non-JOIN/WHERE tokens or whitespace, so it eats the whole clause and stops before the next JOIN/WHERE
// 'ON' itself is in the lookbehind, so it is not in the match; trailing space is kept
const onAsStrArgsRegex = new RegExp(
  String.raw`(?<=\b${keywordsMap.ON}\s+(?:(?!(?:${keywordBoundaries.join('|')})\b)\S+\s+)*)(?:(?!(?:${keywordBoundaries.join('|')})\b)\S+|\s+)+`, 'gi'
)

// // ON -> to next JOIN as sep chars
// // follwing ON word != join
// const onSepArgsRegex = new RegExp(
//   String.raw`(?<=\b\s+(?:(?!join\b)\S+\s+)*)(?!join\b)\S+`, 'gi'
// )
// takes the args for a single ON and splits it
const OnSplitRegex = new RegExp(String.raw`${wordAndOptPartsREstr}|(=|>=|<=|<>|>|<|!=|%|\)|\(|\*|\/|\+|\-|\'.*?\'|\,)`, 'gi')

const whereTerminalRegex = new RegExp(String.raw`(?<=\b${commandsMap.WHERE}\s+).+?(?=\s*$)`, 'gi')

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
  nonTokenOrSpace,
  ARITHMETIC_OPERATORS,
  COMPARISON_OPERATORS,
  LOGICAL_OPERATORS,
  COMMANDS,
  commandsMap,
  KEYWORDS,
  keywordsMap,
  keywordBoundaries,
  startsWithDigitRegex,
  startEndWithQuotes,
  isDigitsAndJunkRegex,
  wordAndReqPartsRegex,
  validTokensOnlyRegex,
  selectFromRegex,
  fromJoinRegex,
  joinOnRegex,
  onAsStrArgsRegex,
  OnSplitRegex,
  BOOLEANS,
  extractInParens,
  whereTerminalRegex,
  wordValueOnlyRegex,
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

