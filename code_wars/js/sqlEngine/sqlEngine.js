const { selectFromRegex, fromJoinRegex, joinOnRegex, onAsStrArgsRegex, OnSplitRegex } = require('./sqlEngine.utils.js')
const { parser } = require('./sqlEngine.parser.js')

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
new SQLEngine(movieDatabase, parser).execute("SELECT")

module.exports = {
  SQLEngine,
}