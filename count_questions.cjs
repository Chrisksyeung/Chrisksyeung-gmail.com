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
    const [total] = await connection.execute('SELECT COUNT(*) as count FROM interviewQuestions');
    console.log('Total questions:', total[0].count);
    
    const [byDifficulty] = await connection.execute(
      'SELECT difficulty, COUNT(*) as count FROM interviewQuestions GROUP BY difficulty'
    );
    console.log('\nBy difficulty:');
    console.log(byDifficulty);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await connection.end();
  }
}

checkDatabase();
