#!/usr/bin/env node

const mysql = require('mysql2/promise');
const fs = require('fs');

// Parse DATABASE_URL
const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('❌ DATABASE_URL not found in environment variables');
  process.exit(1);
}

// Parse connection string: mysql://user:password@host:port/database?ssl=...
const url = new URL(dbUrl);
const config = {
  host: url.hostname,
  port: url.port || 3306,
  user: url.username,
  password: url.password,
  database: url.pathname.split('/')[1],
  ssl: {
    rejectUnauthorized: false
  },
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

console.log('🔄 正在連接到數據庫...');
console.log(`   主機: ${config.host}`);
console.log(`   端口: ${config.port}`);
console.log(`   數據庫: ${config.database}`);

async function executeMigration() {
  let connection;
  try {
    // Create connection
    connection = await mysql.createConnection(config);
    console.log('✅ 已連接到數據庫\n');

    // Read SQL file
    const sqlFile = '/home/ubuntu/complete_migration.sql';
    const sqlContent = fs.readFileSync(sqlFile, 'utf-8');
    
    // Split by semicolon and execute each statement
    const statements = sqlContent
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    console.log(`📝 準備執行 ${statements.length} 條 SQL 語句\n`);

    let executedCount = 0;
    for (const statement of statements) {
      try {
        if (executedCount % 10 === 0) {
          console.log(`⏳ 執行語句 ${executedCount + 1}/${statements.length}...`);
        }
        await connection.execute(statement);
        executedCount++;
      } catch (error) {
        // Ignore duplicate key errors for CREATE TABLE IF NOT EXISTS
        if (error.code === 'ER_TABLE_EXISTS_ERROR' || error.code === 'ER_DUP_ENTRY') {
          console.log(`   ⚠️  表已存在或數據已存在，跳過...`);
        } else {
          console.error(`   ❌ 執行失敗: ${error.message}`);
        }
      }
    }

    console.log(`\n✅ SQL 遷移完成！已執行 ${executedCount} 條語句\n`);

    // Verify the data
    console.log('🔍 驗證導入的數據...\n');
    
    const [results] = await connection.execute(`
      SELECT 
          subject,
          difficulty,
          COUNT(*) as count
      FROM interviewQuestions
      GROUP BY subject, difficulty
      ORDER BY subject, difficulty
    `);

    console.log('📊 題目統計：');
    console.log('─'.repeat(50));
    
    let totalCount = 0;
    for (const row of results) {
      console.log(`${row.subject.padEnd(12)} | ${row.difficulty.padEnd(12)} | ${row.count} 道`);
      totalCount += row.count;
    }
    
    console.log('─'.repeat(50));
    console.log(`總計: ${totalCount} 道題目\n`);

    if (totalCount === 100) {
      console.log('✅ 完美！所有 100 道題目已成功導入！');
    } else {
      console.log(`⚠️  警告：期望 100 道題目，但只導入了 ${totalCount} 道`);
    }

  } catch (error) {
    console.error('❌ 錯誤:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n✅ 數據庫連接已關閉');
    }
  }
}

executeMigration();
