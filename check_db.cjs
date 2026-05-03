const mysql = require('mysql2/promise');

async function checkDB() {
  const connection = await mysql.createConnection({
    host: process.env.DATABASE_URL.split('@')[1].split('/')[0],
    user: process.env.DATABASE_URL.split('://')[1].split(':')[0],
    password: process.env.DATABASE_URL.split(':')[2].split('@')[0],
    database: process.env.DATABASE_URL.split('/').pop(),
    ssl: 'Amazon RDS',
  });

  const [rows] = await connection.execute(
    `SELECT subject, difficulty, COUNT(*) as count FROM interviewQuestions GROUP BY subject, difficulty ORDER BY subject, difficulty`
  );

  console.log('題目分布統計：');
  console.table(rows);

  connection.end();
}

checkDB().catch(console.error);
