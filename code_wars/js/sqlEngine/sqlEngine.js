const { selectFromRegex, fromJoinRegex, joinOnRegex, onAsStrArgsRegex, OnSplitRegex, whereTerminalRegex, wordAndReqPartsRegex, wordValueOnlyRegex, isDigitsAndJunkRegex, startsWithDigitRegex, startEndWithQuotes } = require('./sqlEngine.utils.js')
const { parser } = require('./sqlEngine.parser.js')

function SQLEngine(database, parser) {
  this.execute = function (query) {
    try {
      const SELECTargs = query?.match(selectFromRegex)
      console.log('select', SELECTargs)
      // only sinlge from arg allowed 
    const singleFROMarg = query?.match(fromJoinRegex)?.[0]
    const joinTableNameArgsArr = query?.match(joinOnRegex)
    const selectAllTablesData = [...joinTableNameArgsArr, singleFROMarg].reduce((acc, joinTable) => {
        if(!database[joinTable]) throw Error(`table lookup error: ${joinTable}`)
        acc[joinTable] ? acc[joinTable].push(database[joinTable]) : acc[joinTable] = [database[joinTable]]
        return acc
      }, {}) 
      // ['actor_to_movie.movieID = movie.id  ', 'director.id = movie.directorID ', 'actor_to_movie.actorID <> actor.id AND actor.id = 1 ']
      const joinONstrArgs = query.match(onAsStrArgsRegex)
      console.log('joinONstrArgs', joinONstrArgs)
      // match each arg arr to the join table  
      const onSplitStrsObj = joinONstrArgs?.reduce((acc, ONcondExpr, i) => {
        // full ON expr str split into sep args
        // ['actor_to_movie.movieID', '=', 'movie.id']
        const onSplitExprArr = ONcondExpr?.trim().match(OnSplitRegex)
        // LHS cond should match table name by index, ex actor_to_movie
        const matchingJoinTable = joinTableNameArgsArr[i]
        if(!matchingJoinTable) throw Error(`join table index match error: ${i}`)
        // table names before the dot in this ON, e.g. ['actor_to_movie', 'movie']
        const ONtableNames = []
        for (const exprPart of onSplitExprArr) {
          // if digits and junk outside of quotes it's error 
          if(isDigitsAndJunkRegex.test(exprPart)){
             throw Error(`ON arg ${exprPart} cannot be digits and non-digits. It must be in quotes.`)
          }
          // if expr condition matches && not matches word dot word - invalid chars or shape error
          if (wordValueOnlyRegex.test(exprPart) && !wordAndReqPartsRegex.test(exprPart)) {
            throw Error(`ON arg ${exprPart} is not dot seperated. Only dot sep'd allowed.`)
          }
          // if expr starts w digit it's num (passed isDigitsAndJunkRegex above) || it's enclosed in quotes
          if(startsWithDigitRegex.test(exprPart) || startEndWithQuotes.test(exprPart)) {
            // it's hardcoded value not a variable
            console.log(exprPart)
          }
          // if not expr condition matches (above) and not matches word dot word format, it's an operator ex AND - skip
          else if (!wordAndReqPartsRegex.test(exprPart)) continue
          const tblName = exprPart.split(".")[0]
          if (!ONtableNames.includes(tblName)) ONtableNames.push(tblName)
        }

        // every pairing of one row from each of those tables, e.g. { actor_to_movie: row, movie: row }
        let rowCombos = [{}]
        // let rowCombos = ONtableNames.map(tblName => database[tblName])
        for (const tblName of ONtableNames) {
          const nextRowCombos = []
          for (const combo of rowCombos) {
            for (const row of database[tblName]) {
              nextRowCombos.push({ ...combo, [tblName]: row })
            }
          }
          rowCombos = nextRowCombos
        }

        // the ON with each tbl.col replaced by its value from one pairing, e.g. [1, '=', 1]
        const valueMappedArrs = []
        for (const rows of rowCombos) {
          const valueMappedArr = []
          for (const exprPart of onSplitExprArr) {
            if (wordAndReqPartsRegex.test(exprPart)) {
              const [tblName, colName] = exprPart.split(".")
              valueMappedArr.push(rows[tblName][colName])
            } else {
              valueMappedArr.push(exprPart)
            }
          }
          console.log(i)
          valueMappedArrs.push(valueMappedArr)
        }
        acc[matchingJoinTable] = valueMappedArrs
        return acc
      }, {})
      const whereArgs = query.match(whereTerminalRegex)
      // split each onArg into sep arr
      const whereSplitStrs = whereArgs?.map(whereFullStr => {
        return whereFullStr?.match(OnSplitRegex)
      })
      parser(whereSplitStrs[0])
      parser(onSplitStrsObj[0])
      // console.log(onSplitStrsObj)
      
    } catch(e){
      console.error("SQLEngine execute", e)
    }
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
// new SQLEngine(movieDatabase, parser).execute(`SELECT movies.name, movie.id, directorID FROM movie JOIN NOT actor_to_movie ON actor_to_movie.movieID = movie.id  JOIN director ON director.id = movie.directorID JOIN actor ON actor_to_movie.actorID <> actor.id AND actor.id = 1 WHERE movie.directorID = 1 AND 1=2`)

new SQLEngine(movieDatabase, parser).execute(`SELECT movies.name, movie.id, directorID FROM movie JOIN NOT actor_to_movie ON 1 = movie.id  JOIN director ON director.id = movie.directorID JOIN actor ON actor_to_movie.actorID <> actor.id AND actor.id = 1 WHERE movie.directorID = 1 AND 1=2`)

module.exports = {
  SQLEngine,
}