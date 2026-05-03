#!/usr/bin/env node

const mysql = require('mysql2/promise');
const fs = require('fs');

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('❌ DATABASE_URL not found');
  process.exit(1);
}

const url = new URL(dbUrl);
const config = {
  host: url.hostname,
  port: url.port || 3306,
  user: url.username,
  password: url.password,
  database: url.pathname.split('/')[1],
  ssl: { rejectUnauthorized: false },
};

async function migrate() {
  let connection;
  try {
    console.log('🔄 連接到數據庫...');
    connection = await mysql.createConnection(config);
    console.log('✅ 已連接\n');

    // Create tables
    console.log('📋 創建表...');
    
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS \`interviewQuestions\` (
        \`id\` varchar(50) NOT NULL PRIMARY KEY,
        \`subject\` enum('Chinese','English','Math','MockExam') NOT NULL,
        \`difficulty\` enum('Easy','Intermediate','Hard') NOT NULL,
        \`question\` text NOT NULL,
        \`optionA\` text NOT NULL,
        \`optionB\` text NOT NULL,
        \`optionC\` text NOT NULL,
        \`optionD\` text NOT NULL,
        \`correctAnswer\` enum('A','B','C','D') NOT NULL,
        \`schools\` text,
        \`category\` varchar(100),
        \`createdAt\` timestamp DEFAULT CURRENT_TIMESTAMP,
        \`updatedAt\` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ interviewQuestions 表已創建\n');

    // Read questions from JSON
    console.log('📖 讀取題目數據...');
    const questions = JSON.parse(fs.readFileSync('/home/ubuntu/100_questions.json', 'utf-8'));
    console.log(`✅ 已讀取 ${questions.length} 道題目\n`);

    // Insert questions in batches
    console.log('📝 開始導入題目...');
    let inserted = 0;
    const batchSize = 10;

    for (let i = 0; i < questions.length; i += batchSize) {
      const batch = questions.slice(i, i + batchSize);
      
      for (const q of batch) {
        try {
          const schools = q.schools.join(', ');
          await connection.execute(
            `INSERT IGNORE INTO interviewQuestions 
             (id, subject, difficulty, question, optionA, optionB, optionC, optionD, correctAnswer, schools, category)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              q.id,
              q.subject,
              q.difficulty,
              q.question,
              q.options.A,
              q.options.B,
              q.options.C,
              q.options.D,
              q.correctAnswer,
              schools,
              q.category || 'General'
            ]
          );
          inserted++;
        } catch (error) {
          console.error(`❌ 插入失敗 ${q.id}:`, error.message);
        }
      }
      
      console.log(`⏳ 已插入 ${inserted}/${questions.length} 道題目...`);
    }

    console.log(`\n✅ 導入完成！共插入 ${inserted} 道題目\n`);

    // Verify
    console.log('🔍 驗證數據...');
    const [results] = await connection.execute(`
      SELECT subject, difficulty, COUNT(*) as count
      FROM interviewQuestions
      GROUP BY subject, difficulty
      ORDER BY subject, difficulty
    `);

    console.log('📊 題目統計：');
    console.log('─'.repeat(50));
    
    let total = 0;
    for (const row of results) {
      console.log(`${row.subject.padEnd(12)} | ${row.difficulty.padEnd(12)} | ${row.count} 道`);
      total += row.count;
    }
    
    console.log('─'.repeat(50));
    console.log(`總計: ${total} 道題目\n`);

    if (total === 100) {
      console.log('✅ 完美！所有 100 道題目已成功導入！');
    }

  } catch (error) {
    console.error('❌ 錯誤:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

migrate();
