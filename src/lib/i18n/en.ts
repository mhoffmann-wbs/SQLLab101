export default {
	'site.title': 'SQLLab101',
	'site.tagline': 'SQL you can see and try',
	'site.intro':
		'Watch step by step what a query does to your tables, then write and run your own SQL right in the browser, in PostgreSQL or SQLite.',
	'nav.home': 'Home',
	'nav.menu': 'Menu',
	'nav.chapters': 'Chapters',
	'nav.language': 'Language',
	'nav.prev': 'Previous',
	'nav.next': 'Next',
	'nav.showModules': 'Modules in {chapter}',
	'theme.toggle': 'Switch colour theme',
	'chapter.label': 'Chapter {n}',
	'chapter.modules': 'Modules',
	'chapter.comingSoon': 'Coming soon',
	'chapter.count': '{n} modules',
	'chapter.countOne': '1 module',
	'module.tryThis': 'Try this',
	'module.content': 'Interactive explanation',
	'module.related': 'Related modules',
	'dialect.label': 'SQL dialect',
	'sql.editorLabel': 'SQL editor',
	'sql.run': 'Run',
	'sql.shortcut': 'Ctrl + Enter',
	'sql.running': 'Running…',
	'sql.starting': 'Starting {engine} in your browser. The first time takes a few seconds…',
	'sql.resetQuery': 'Reset query',
	'sql.resetDb': 'Reset database',
	'sql.fresh': 'Every run starts from the original data.',
	'sql.dbReset': 'The database is back to its original state.',
	'sql.rows': '{n} rows',
	'sql.rowsOne': '1 row',
	'sql.affected': '{command}: {n} rows changed',
	'sql.affectedOne': '{command}: 1 row changed',
	'sql.done': '{command}: done',
	'sql.noRows': 'The query returned no rows.',
	'sql.error': '{engine} reported an error',
	'sql.errorOf': '{engine} reported an error in statement {n}',
	'sql.txOpen':
		'A transaction is still open. Its changes are visible only to this session until COMMIT; ROLLBACK undoes them.',
	'sql.txFailed':
		'The transaction failed. {engine} refuses every statement until it ends: ROLLBACK (a COMMIT rolls back too).',
	'sql.txFresh': ' The next run starts from the original data anyway.',
	'sql.truncated': 'Showing the first {shown} of {n} rows.',
	'sql.ranOn': 'Ran on {engine} in {ms} ms',
	'sql.result': 'Result',
	'sql.resultOf': 'Result of statement {n}',
	'sql.differs': 'Differs between dialects',
	'sql.compare': 'Compare dialects',
	'sql.mysqlEquivalent':
		"MySQL can't run in the browser. You see the MySQL version; the PostgreSQL equivalent ran instead.",
	'sql.mysqlSame':
		"MySQL can't run in the browser, so this ran on PostgreSQL. The query is the same in MySQL.",
	'sql.mysqlEdited': "MySQL can't run in the browser, so your query ran on PostgreSQL.",
	'step.from': 'FROM',
	'step.where': 'WHERE',
	'step.select': 'SELECT',
	'step.distinct': 'DISTINCT',
	'step.orderBy': 'ORDER BY',
	'step.limit': 'LIMIT',
	'step.result': 'Result',
	'step.steps': 'Steps of the query',
	'step.prev': 'Previous step',
	'step.next': 'Next step',
	'step.play': 'Play all steps',
	'step.pause': 'Pause',
	'step.edit': 'Change the query',
	'step.done': 'Done',
	'step.reset': 'Original query',
	'step.explainFrom': 'The query starts with all {n} rows of the table {table}.',
	'step.explainWhere':
		'The condition is checked for every row. {t} rows give TRUE and stay; {f} give FALSE and are removed.',
	'step.explainWhereNull':
		'{u} rows give NULL (unknown). They are removed too: WHERE keeps only TRUE.',
	'step.explainWhereNullOne':
		'1 row gives NULL (unknown). It is removed too: WHERE keeps only TRUE.',
	'step.explainWhereOne':
		'The condition is checked for every row. TRUE rows stay, FALSE rows are removed: {t} TRUE, {f} FALSE.',
	'step.explainSelect':
		'SELECT reads the highlighted columns and builds the result columns from them.',
	'step.explainSelectStar': '* means: all columns, in table order.',
	'step.explainDistinct':
		'DISTINCT removes rows that repeat an earlier row exactly: {d} duplicates go.',
	'step.explainDistinctOne':
		'DISTINCT removes rows that repeat an earlier row exactly: 1 duplicate goes.',
	'step.explainDistinctNone': 'DISTINCT finds no duplicates here; every row stays.',
	'step.explainOrder': 'ORDER BY sorts the rows.',
	'step.explainOrderExtra':
		'Columns marked “sort key” are only used for sorting and are not part of the result.',
	'step.explainOrderNulls':
		'NULL counts as larger than every value in PostgreSQL and as smaller in SQLite and MySQL.',
	'step.explainLimit': 'LIMIT keeps {k} of the {n} rows.',
	'step.explainOffset': 'OFFSET first skips {o} rows.',
	'step.values': 'VALUES',
	'step.insert': 'INSERT INTO',
	'step.set': 'SET',
	'step.delete': 'DELETE',
	'step.conflict': 'ON CONFLICT',
	'step.returning': 'RETURNING',
	'step.explainConflictTarget':
		'ON CONFLICT ({key}) checks each new row: is its {key} already taken in {table}?',
	'step.explainConflictAny':
		'Without a column list, ON CONFLICT checks each new row against every key of {table}: the primary key and each UNIQUE column.',
	'step.explainIgnore':
		'INSERT IGNORE checks each new row against every key of {table} and skips a row whose key is taken. It also turns other errors (a NULL in a NOT NULL column, a text too long) into warnings, so it can hide mistakes.',
	'step.explainDuplicateKey':
		'ON DUPLICATE KEY checks each new row against every key of {table}: the primary key and each UNIQUE column.',
	'step.explainConflictCounts':
		'Key free, so the row gets inserted: {i}. Key taken, so the existing row gets updated: {u}. Skipped: {s}.',
	'step.explainConflictNothing': 'DO NOTHING leaves the existing row alone and drops the new one.',
	'step.explainConflictSkipCounts':
		'Key free, so the row gets inserted: {i}. Key taken, so the row gets skipped: {s}.',
	'step.explainConflictUpdate':
		'DO UPDATE SET changes the existing row instead. In it, excluded is the new row you tried to insert.',
	'step.explainDuplicateUpdate':
		'UPDATE changes the existing row instead. In it, {alias} is the new row you tried to insert.',
	'step.explainUpsert':
		'INSERT adds the new rows ({i}) and updates the existing ones ({u}): {k} rows changed. {table} now has {n} rows.',
	'step.explainUpsertMysql':
		'MySQL reports {m} affected rows here: 1 per inserted row and 2 per updated row (0 if the update changes nothing).',
	'step.explainReturning.insert':
		'RETURNING hands back the rows INSERT added or updated ({k}), with their values now. Handy for ids the database chose.',
	'step.explainReturning.update':
		'RETURNING hands back the rows UPDATE changed ({k}), with their new values.',
	'step.explainReturning.delete':
		'RETURNING hands back the rows DELETE removed ({k}), with the values they had.',
	'step.tableAfter': 'Table after',
	'step.explainFromUpdate':
		'UPDATE works on the table {table}. It starts with all {n} rows; WHERE then picks the ones to change.',
	'step.explainFromDelete':
		'DELETE works on the table {table}. It starts with all {n} rows; WHERE then picks the ones to delete.',
	'step.explainNoWhere.update': 'There is no WHERE: every row will be changed.',
	'step.explainNoWhere.delete': 'There is no WHERE: every row will be deleted.',
	'step.explainWhereDml.update':
		'The condition is checked for every row. The {t} rows with TRUE will be changed; the other {f} stay as they are.',
	'step.explainWhereDml.delete':
		'The condition is checked for every row. The {t} rows with TRUE will be deleted; the other {f} stay.',
	'step.explainWhereDmlNull.update':
		'{u} of them give NULL (unknown). Like FALSE, NULL leaves a row unchanged: only TRUE counts.',
	'step.explainWhereDmlNull.delete':
		'{u} of them give NULL (unknown). Like FALSE, NULL keeps a row: only TRUE counts.',
	'step.explainSet':
		'SET writes the new values into the {k} rows WHERE picked. Each new value is computed from the row’s old values; the old value is shown struck through.',
	'step.explainSetOne':
		'SET writes the new values into the 1 row WHERE picked. The new value is computed from the row’s old values; the old value is shown struck through.',
	'step.explainFromUpdateJoin':
		'UPDATE works on the table {table}. It starts with all {n} rows; then the other table is joined to them, so that each row can read values from a matching row there.',
	'step.explainWhereUpdateJoin':
		'The condition is checked for every combined row. The {t} rows with TRUE decide which rows of {table} change and which values they read; the other {f} are dropped.',
	'step.explainSetJoin':
		'SET writes the new values into the {k} rows of {table} that found a matching row. The new values can use the columns of both tables; the old value is shown struck through.',
	'step.explainSetJoinOne':
		'SET writes the new values into the 1 row of {table} that found a matching row. The new values can use the columns of both tables; the old value is shown struck through.',
	'step.explainSetAmbiguous':
		'Careful: {a} rows of {table} matched several rows. Each row is changed only once, with one of its matches, and the databases don’t define which one. Make the join match at most one row.',
	'step.explainSetAmbiguousOne':
		'Careful: 1 row of {table} matched several rows. It is changed only once, with one of its matches, and the databases don’t define which one. Make the join match at most one row.',
	'step.explainSetUnchanged':
		'{u} of these rows get the value they already had. PostgreSQL and SQLite count them as changed anyway; MySQL reports only rows whose values really change.',
	'step.explainSetAll':
		'There is no WHERE, so SET writes the new values into all {k} rows. The old value is shown struck through.',
	'step.explainSetUnchangedOne':
		'1 of these rows gets the value it already had. PostgreSQL and SQLite count it as changed anyway; MySQL reports only rows whose values really change.',
	'step.explainDeleteAllRows': 'There is no WHERE, so DELETE removes all {k} rows.',
	'step.explainDelete': 'DELETE removes the {k} rows WHERE picked. {n} rows remain.',
	'step.explainDeleteOne': 'DELETE removes the 1 row WHERE picked. {n} rows remain.',
	'step.explainDeleteAll': 'The table itself stays: it is empty now, with all its columns.',
	'step.explainValues': 'VALUES builds {k} new rows, one per pair of parentheses.',
	'step.explainValuesOne': 'VALUES builds 1 new row from the values in parentheses.',
	'step.explainValuesNull': 'Columns that aren’t in the column list get NULL.',
	'step.explainInsert':
		'INSERT INTO appends the {k} new rows to {table}. The table now has {n} rows.',
	'step.explainInsertOne':
		'INSERT INTO appends the new row to {table}. The table now has {n} rows.',
	'step.explainAfter':
		'This is the table {table} after the change: {n} rows. The statement itself returns no rows, only how many it changed.',
	'step.explainAfterOne':
		'This is the table {table} after the change: 1 row. The statement itself returns no rows, only how many it changed.',
	'step.explainAfterReturning':
		'This is the table {table} after the change: {n} rows. What the statement hands back are the rows of the RETURNING step.',
	'step.explainAfterReturningOne':
		'This is the table {table} after the change: 1 row. What the statement hands back are the rows of the RETURNING step.',
	'step.cascade': 'ON DELETE',
	'step.create': 'CREATE TABLE',
	'step.alter': 'ALTER TABLE',
	'step.drop': 'DROP TABLE',
	'step.explainCascade':
		'ON DELETE CASCADE: {k} rows of {table} pointed to the deleted rows, so the database deletes them too.',
	'step.explainSetNull':
		'ON DELETE SET NULL: {k} rows of {table} pointed to the deleted rows. They stay, but their reference is now NULL.',
	'step.explainCreate':
		'CREATE TABLE makes the new table {table} with {c} columns. It has no rows yet.',
	'step.explainCreateAs':
		'CREATE TABLE … AS stores the query’s result as the new table {table}: {n} rows, {c} columns. Each column takes its name and type from the query; rules such as PRIMARY KEY or NOT NULL are not copied.',
	'step.explainAddConstraint':
		'ADD gives the table {table} a new rule: {rule}. The database first checks every row already in the table; a single row that breaks the rule makes the whole statement fail. From now on every INSERT and UPDATE is checked as well.',
	'step.explainAlterType':
		'The column {column} gets the type {type}. Every value already in it is converted to the new type.',
	'step.explainModify':
		'MODIFY replaces the whole definition of {column}: type {type}. A NOT NULL or DEFAULT you don’t write again is gone. Every value already in the column is converted.',
	'step.explainAlterTypeChanged':
		'{k} values look different after the conversion; the old value is shown struck through.',
	'step.explainAlterTypeChangedOne':
		'1 value looks different after the conversion; the old value is shown struck through.',
	'step.explainCreateBadges':
		'Under each column name you see its type and its rules (constraints). The database checks these rules for every row you insert or change later.',
	'step.explainCreateExists':
		'A table {table} already exists. IF NOT EXISTS leaves it as it is, without an error: the columns you wrote are not used.',
	'step.explainDrop':
		'DROP TABLE removes the table {table}: all {n} rows, its columns and its rules.',
	'step.explainDropMissing': 'There is no table {table}. IF EXISTS turns the error into nothing.',
	'step.explainDropped': 'The table {table} is gone. A query on it now gives an error.',
	'step.explainAddColumn': 'ADD COLUMN appends the column {column} to {table}.',
	'step.explainAddColumnNull': 'The rows that are already there get NULL in it.',
	'step.explainAddColumnValue': 'The rows that are already there get its default value, {v}.',
	'step.explainDropColumn':
		'DROP COLUMN removes the column {column} from {table}, together with its value in every row.',
	'step.explainRenameColumn':
		'RENAME COLUMN gives the column {from} the new name {to}. The values stay.',
	'step.explainRenameTable':
		'RENAME TO renames the table {from} to {to}. Foreign keys that point to it follow the new name.',
	'step.explainResult': 'The result has {n} rows and {c} columns.',
	'step.explainResultOne': 'The result has 1 row and {c} columns.',
	'step.order':
		'Written order differs from run order: the database runs FROM first and SELECT late.',
	'step.syntaxError': 'This is not valid SQL yet',
	'step.unsupported':
		'The visualiser can’t show this query yet. You can still run it in a SQL panel.',
	'step.runtimeError': '{engine} would report an error',
	'step.mysqlRules': 'Using MySQL’s rules (simulated)',
	'step.join': 'JOIN',
	'step.groupBy': 'GROUP BY',
	'step.having': 'HAVING',
	'step.explainJoin':
		'JOIN puts each row next to every row of {table} for which the ON condition is TRUE: {k} rows.',
	'step.explainCross':
		'CROSS JOIN pairs every row with every row of {table}: {n} × {m} = {k} rows.',
	'step.explainJoinDropped': 'Rows without a partner: {d}. This join drops them (struck through).',
	'step.explainJoinPadded':
		'Rows without a partner: {p}. This outer join keeps them and fills the missing side with NULL.',
	'step.explainGroup':
		'GROUP BY puts rows with the same values into one group: {g} groups. The Group column shows where each row belongs.',
	'step.explainGroupOne':
		'GROUP BY puts rows with the same values into one group. Here all rows land in 1 group.',
	'step.explainHaving':
		"HAVING checks its condition once per group, with that group's aggregate values. {t} of {n} groups stay.",
	'step.explainSelectGroups':
		'SELECT now builds one row per group: a grouped column has the same value in the whole group, and an aggregate such as COUNT(*) sums up its rows.',
	'step.explainSelectAll':
		'Without GROUP BY, the aggregates sum up all rows into a single result row.',
	'step.subResult': 'Result',
	'step.scopeSubquery': 'Subquery',
	'step.scopeDerived': 'Subquery {name}',
	'step.scopeBranch': 'Query {n}',
	'step.theSubquery': 'the subquery',
	'step.enterCte': 'First the CTE {name} is computed, like a query of its own.',
	'step.enterSubquery': 'The subquery runs first, like a query of its own.',
	'step.enterBranch': 'Each query runs on its own first. This is query {n}.',
	'step.explainSubCte':
		'The CTE {name} is ready: {n} rows. From here on, the query can read {name} like a table.',
	'step.explainSubTable':
		'The subquery gives {n} rows. The outer query reads them like a table named {name}.',
	'step.explainSubTableNoName':
		'The subquery gives {n} rows. The outer query reads them like a table.',
	'step.explainSubScalar':
		'The subquery gives one value: {v}. The outer query uses it in place of the subquery.',
	'step.explainSubScalarNone': 'The subquery gives no row, so its value is NULL.',
	'step.explainSubScalarMany':
		'It gives {n} rows. SQLite quietly takes the first one; PostgreSQL and MySQL report an error.',
	'step.explainSubList':
		'The subquery gives a list of {n} values. IN checks each row against this list.',
	'step.explainSubExistsTrue': 'The subquery finds {n} rows, so EXISTS is TRUE.',
	'step.explainSubExistsFalse': 'The subquery finds no rows, so EXISTS is FALSE.',
	'step.explainCorrelated':
		'The subquery reads a column of the outer row, so it runs again for every row (a correlated subquery). The subquery column shows what it gave for each row.',
	'step.explainCorrelatedSelect':
		'The subquery reads a column of the outer row, so it runs again for every row (a correlated subquery).',
	'step.explainUnion':
		'UNION stacks the rows of both queries ({a} + {b}) and removes duplicates: {k} rows stay.',
	'step.explainUnionAll':
		'UNION ALL stacks the rows of both queries: {a} + {b} = {k} rows. Duplicates stay.',
	'step.explainIntersect':
		'INTERSECT keeps the rows of the left query that also appear in the right one: {k} rows. The right query’s rows are only compared against.',
	'step.explainExcept':
		'EXCEPT keeps the rows of the left query that don’t appear in the right one: {k} rows. The right query’s rows are only compared against.',
	'step.explainSetopAll':
		'With ALL, duplicates count: each row of the right query matches just one row of the left one.',
	'step.explainSetopNames': 'The column names come from the first query.',
	'table.source': 'Query',
	'table.subquery': 'subquery',
	'table.lookup': 'only compared',
	'step.window': 'OVER',
	'step.explainWindow':
		'The window functions run now: after WHERE, GROUP BY and HAVING, before SELECT. Unlike GROUP BY, every row stays; the new column holds the value for each row.',
	'step.explainWindowPartitions':
		'PARTITION BY splits the rows into {p} partitions (the Partition column). The function starts over in each one.',
	'step.explainWindowOrder':
		'ORDER BY inside OVER sorts the rows within each partition, and the table shows them in that order. The order of the final result is still up to the query’s own ORDER BY.',
	'step.explainWindowRunning':
		'With ORDER BY and no frame, an aggregate covers the rows from the start of the partition up to the current row, plus the rows tied with it: a running total.',
	'step.explainWindowFrame':
		'The frame (ROWS BETWEEN …) decides which rows around the current one the function sees.',
	'table.partition': 'Partition',
	'table.group': 'Group',
	'table.padded': 'filled with NULL',
	'table.from': 'from {table}',
	'table.verdict': 'Condition',
	'table.sortKey': 'sort key',
	'table.new': 'new',
	'table.read': 'read',
	'table.duplicateOf': 'same as row {n}',
	'table.dropped': 'removed',
	'table.target': 'set',
	'table.was': 'was',
	'table.added': 'new row',
	'table.changed': 'changed',
	'table.cascaded': 'deleted by ON DELETE CASCADE',
	'table.upsertInsert': 'key free → insert',
	'table.upsertUpdate': '{key} taken → update',
	'table.upsertSkip': '{key} taken → skip',
	'table.upsertKeep': '{key} taken, WHERE not TRUE → skip',
	'table.empty': 'No rows.',
	'table.rowNumber': 'Row',
	'controls.play': 'Play',
	'controls.pause': 'Pause',
	'controls.step': 'Step',
	'controls.reset': 'Reset',
	'controls.newSeed': 'New random run',
	'home.missions': '{n} small jobs at the bookshop. Your queries are checked against the goals.',
	'home.sandbox': 'The whole database to try anything you like, with history and reset.',
	'nav.practice': 'Practice',
	'nav.missions': 'Missions',
	'nav.sandbox': 'Sandbox',
	'missions.title': 'Missions',
	'missions.intro':
		'Small jobs at the bookshop. Each mission tells you what someone needs; you write the queries. The mission checks your results, so any query that gives the right rows counts.',
	'missions.chapterLink': 'Learn it first: chapter {n}, {chapter}',
	'missions.goalCount': '{n} goals',
	'missions.progress': '{done} of {n} goals reached',
	'missions.complete': 'Complete',
	'missions.forChapter': 'Missions for this chapter',
	'missions.goals': 'Goals',
	'missions.goalDone': 'reached',
	'missions.goalOpen': 'open',
	'missions.reached': 'Goal reached: {goal}',
	'missions.reachedMany': '{n} goals reached',
	'missions.success': 'Mission complete!',
	'missions.next': 'Next mission: {title}',
	'missions.allDone': 'Back to all missions',
	'missions.hints': 'Hints',
	'missions.hint': 'Show a hint ({shown}/{n})',
	'missions.anotherHint': 'Another hint ({shown}/{n})',
	'missions.solution': 'Show the solution',
	'missions.hideSolution': 'Hide the solution',
	'missions.useQuery': 'Put in the editor',
	'missions.restart': 'Restart mission',
	'missions.restartDone': 'The mission starts over: goals cleared, database reset.',
	'missions.changed':
		'You have changed the data, but the goals use the original data. “Restart mission” brings it back.',
	'missions.feedbackNoResult':
		'That query returned no table, so it can’t reach a goal. Goals need a SELECT.',
	'missions.feedbackColumns':
		'Closest goal: “{goal}”. It needs {expected} columns; your result has {actual}.',
	'missions.feedbackNames': 'Closest goal: “{goal}”. It needs the columns {names}.',
	'missions.feedbackRowCount':
		'Closest goal: “{goal}”. It needs {expected} rows; your result has {actual}.',
	'missions.feedbackOrder':
		'Closest goal: “{goal}”. The rows are right, but not in the order the goal asks for.',
	'missions.feedbackRows':
		'Closest goal: “{goal}”. The shape fits, but some values are different. Check your conditions.',
	'missions.feedbackState':
		'Your change doesn’t give the data that “{goal}” asks for yet. If a step went wrong, restart the mission and try again.',
	'missions.feedbackStateOpen':
		'Open goal: “{goal}”. It asks you to change the data, so a query alone won’t reach it.',
	'missions.uncommitted':
		'Your transaction is still open, so your changes aren’t saved yet. Goals that change data count once you COMMIT.',
	'missions.feedbackNone': 'This result doesn’t match an open goal.',
	'sandbox.title': 'Sandbox',
	'sandbox.intro':
		'The whole bookshop database, just for you. Try anything, including changing or deleting data: “Reset database” brings everything back. Your queries stay in the history below.',
	'sandbox.schema': 'Tables',
	'sandbox.schemaHint': 'Select a table to see its columns, or put a query for it in the editor.',
	'sandbox.diagram': 'Diagram of the bookshop tables',
	'sandbox.query': 'Query this table',
	'sandbox.rows': '{n} rows',
	'sandbox.history': 'History',
	'sandbox.historyEmpty': 'Queries you run appear here.',
	'sandbox.clearHistory': 'Clear history',
	'sandbox.failed': 'error',
	'notFound.title': 'Page not found',
	'notFound.back': 'Back to the start page'
};
