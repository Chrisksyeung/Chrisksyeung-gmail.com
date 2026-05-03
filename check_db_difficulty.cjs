const mysql = require('mysql2/promise');

async function checkDatabase() {
  const connection = await mysql.createConnection({
    host: process.env.DATABASE_URL.split('@')[1].split(':')[0],
    user: process.env.DATABASE_URL.split('//')[1].split(':')[0],
    password: process.env.DATABASE_URL.split(':')[2].split('@')[0],
    database: process.env.DATABASE_URL.split('/').pop(),
    ssl: 'amazon',
  });

  try {
    const [rows] = await connection.execute(
      'SELECT DISTINCT difficulty FROM interviewQuestions'
    );
    console.log('Distinct difficulty values in database:');
    console.log(rows);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await connection.end();
  }
}

checkDatabase();
