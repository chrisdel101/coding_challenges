// ?= lookahead - matches if followed by
// ?<= lookbehind - matches if preceded by
// ?! - negative lookahead - matches if not followed by
// ?: non-capturing group - match all instances

// validTokensOnlyRegex  - match only valid tokens - exclude keywords and symbols
// match if prev is not boundary KEYWORD boundary
// /(\b(?!(?:AND|OR|NOT|BETWEEN|IS NOT NULL|NULL|LIKE|NOT LIKE|POWER|ON))\b)\w+(?:\.\w+)*/gi

// nonTokenOrSpace - match any non-word spaces excluded
// (?!\s)\W

// wordAndParts word w dot operator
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
// (?<=\join\s+(?:\w+(?:\.\w+)*\s*)*)\w+(?:\.\w+)*(?=\s*,|\s+on\b)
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
// word 0+ word parts like
const wordAndParts = /\w+(?:\.\w+)*/.source
// all non-words, non-spaces
const nonTokenOrSpace = /(?!\s)\W/.source
// get all word tokens except excluded
const validTokensOnlyRegex = new RegExp(String.raw`(\b(?!(?:${[...KEYWORDS, ...Object.values(LOGICAL_OPERATORS)].join('|')}))\b)\w+(?:\.\w+)*`, 'gi')
// IN get all comma-sep values inside IN(1,2,3)
const extractInParens = new RegExp(String.raw`(?<=\b${keywordsMap.IN}\s*\([^()]*)(?:\w+|[${ARITHMETIC_OPERATORS.ADD}${ARITHMETIC_OPERATORS.MUTLI}${ARITHMETIC_OPERATORS.DIVIDE}${ARITHMETIC_OPERATORS.SUBRACT}])(?=[^()]*\))`, 'gi')
// SElECT -> FROM args -  comma sep wordAndParts list, if preceded by 'select'
const selectFromRegex = new RegExp(String.raw`(?<=\b${commandsMap.SELECT}\s+(?:${wordAndParts}\s*,\s*)*)${wordAndParts}(?=\s*,|\s+${commandsMap.SELECT}\b)`, 'gi')
// FROM -> JOIN args - comma sep wordAndParts list, if preceded by 'from'
const fromJoinRegex = new RegExp(
  String.raw`(?<=\b${commandsMap.FROM}\s+(?:${wordAndParts}\s*,\s*)*)${wordAndParts}(?=\s*,|\s+${commandsMap.JOIN}\b|\s*$)`,
  'gi',
)
// JOIN -> ON
const joinOnRegex = new RegExp(
  String.raw`(?<=\b${commandsMap.JOIN}\s+(?:${wordAndParts}\s*)*)${wordAndParts}(?=\s*,|\s+${keywordsMap.ON}\b)`,
  'gi',
)
const onAsStrArgsRegex = new RegExp(
  String.raw`(?<=\b${keywordsMap.ON}\s+(?:(?!(?:${keywordBoundaries.join('|')})\b)\S+\s+)*)(?:(?!(?:${keywordBoundaries.join('|')})\b)\S+|\s+)+`, 'gi'
)

// // ON -> to next JOIN as sep chars
// // follwing ON word != join
// const onSepArgsRegex = new RegExp(
//   String.raw`(?<=\b\s+(?:(?!join\b)\S+\s+)*)(?!join\b)\S+`, 'gi'
// )
// takes the args for a single ON and splits it
const OnSplitRegex = new RegExp(String.raw`${wordAndParts}|(=|>=|<=|<>|>|<|!=|%|\)|\(|\*|\/|\+|\-|\'.*?\'|\,)`, 'gi')

function SQLEngine(database, parser) {
  this.execute = function (query) {
    const selectArgs = query?.match(selectFromRegex)
    console.log('select', selectArgs)
    const fronArgs = query?.match(fromJoinRegex)
    console.log('fronArgs', fronArgs)
    const joinArgs = query?.match(joinOnRegex)
    console.log('joinArgs', joinArgs)
    // const onSepArgs = query.match(onSepArgsRegex)
    // console.log('onSepArgs', onSepArgs)
    const onStrArgs = query.match(onAsStrArgsRegex)
    console.log('onStrArgs', onStrArgs)
    // split each onArg into sep arr
    const onSplitStrs = onStrArgs?.map(onFullStr => {
      return onFullStr?.match(OnSplitRegex)
    })
    parser(onSplitStrs[0])
    // console.log(onSplitStrs)
  }
}
const movieDatabase = {
  movie: [
    { id: 1, name: 'Avatar', directorID: 1 },
    { id: 2, name: 'Titanic', directorID: 1 },
    { id: 3, name: 'Infamous', directorID: 2 },
    { id: 4, name: 'Skyfall', directorID: 3 },
    { id: 5, name: 'Aliens', directorID: 1 },
  ],
  actor: [
    { id: 1, name: 'Leonardo DiCaprio' },
    { id: 2, name: 'Sigourney Weaver' },
    { id: 3, name: 'Daniel Craig' },
  ],
  director: [
    { id: 1, name: 'James Cameron' },
    { id: 2, name: 'Douglas McGrath' },
    { id: 3, name: 'Sam Mendes' },
  ],
  actor_to_movie: [
    { movieID: 1, actorID: 2 },
    { movieID: 2, actorID: 1 },
    { movieID: 3, actorID: 2 },
    { movieID: 3, actorID: 3 },
    { movieID: 4, actorID: 3 },
    { movieID: 5, actorID: 2 },
  ],
}
module.exports = {
  SQLEngine,
  movieDatabase,
  nonTokenOrSpace,
  ARITHMETIC_OPERATORS,
  COMPARISON_OPERATORS,
  LOGICAL_OPERATORS,
  COMMANDS,
  commandsMap,
  KEYWORDS,
  keywordsMap,
  keywordBoundaries,
  wordAndParts,
  validTokensOnlyRegex,
  selectFromRegex,
  fromJoinRegex,
  joinOnRegex,
  onAsStrArgsRegex,
  OnSplitRegex,
  wordAndParts,
  BOOLEANS,
  extractInParens
}