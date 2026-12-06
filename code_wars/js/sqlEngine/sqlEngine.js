const { selectFromRegex, fromJoinRegex, joinOnRegex, onAsStrArgsRegex, OnSplitRegex, whereTerminalRegex, wordWithParts } = require('./sqlEngine.utils.js')
const { parser } = require('./sqlEngine.parser.js')

function SQLEngine(database, parser) {
  this.execute = function (query) {
    try {
      const selectArgs = query?.match(selectFromRegex)
      console.log('select', selectArgs)
      // only sinlge from arg allowed 
    const singleFromArg = query?.match(fromJoinRegex)?.[0]
    const joinTableNameArgs = query?.match(joinOnRegex)
    const selectAllTables = [...joinTableNameArgs, singleFromArg].reduce((acc, joinTable) => {
        if(!database[joinTable]) throw Error(`table lookup error: ${joinTable}`)
        acc[joinTable] ? acc[joinTable].push(database[joinTable]) : acc[joinTable] = [database[joinTable]]
        return acc
      }, {})
      const joinOnStrArgs = query.match(onAsStrArgsRegex)
      console.log('joinOnStrArgs', joinOnStrArgs)
      // match each arg arr to the join table  
      const onSplitStrsObj = joinOnStrArgs?.reduce((acc, onFullStr, i) => {
        // split each onArg into sep arr 
        const splitStr = onFullStr?.trim().match(OnSplitRegex)
        // args should match by index
        const matchingJoinTable = joinTableNameArgs[i]
        if(!matchingJoinTable) throw Error(`join table index match error: ${i}`)
        acc[matchingJoinTable] = splitStr
        return acc
      }, {})
      const stripDotArgs = Object.entries(onSplitStrsObj).map(([joinTblName, joinArgsTemplateArr]) => {
        const builtArrs = []
        const arrToUse = () => builtArrs.length ? builtArrs : joinArgsTemplateArr
        const queries = joinArgsTemplateArr.map((strPart, i) => {
          if(wordWithParts.test(strPart)){
            const [tblName, colName] = strPart.split(".")
            const colQueryResults = Object.values(database[tblName]).map(col => col[colName])
            colQueryResults.forEach((result,j) => {
              const copyJoinArgs = [...arrToUse()]
              // splice value into str
              copyJoinArgs.splice(i, 1, result)
              builtArrs.push(copyJoinArgs)
              
            })
            return builtArrs
          } else {
            return strPart
          }
        })
        console.log(queries)
        return queries
      })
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
new SQLEngine(movieDatabase, parser).execute(`SELECT movies.name, movie.id, directorID FROM movie JOIN actor_to_movie ON actor_to_movie.movieID = movie.id  JOIN director ON id = movie.directorID JOIN actor ON actor_to_movie.actorID <> actor.id AND actor.id = 1 WHERE movie.directorID = 1 AND 1=2`)

module.exports = {
  SQLEngine,
}