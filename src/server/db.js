import fs from 'node:fs'
import mysql from 'mysql2/promise'

function readSecretOrEnv(fileEnvKey, fallbackEnvKey, defaultValue = '') {
  const secretPath = process.env[fileEnvKey]
  if (secretPath && fs.existsSync(secretPath)) {
    return fs.readFileSync(secretPath, 'utf8').trim()
  }
  return process.env[fallbackEnvKey] ?? defaultValue
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'db',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'evenant_user',
  password: readSecretOrEnv('DB_PASSWORD_FILE', 'DB_PASSWORD', ''),
  database: process.env.DB_NAME || 'evenant_db',
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
})

export async function checkDbConnection() {
  const connection = await pool.getConnection()
  try {
    await connection.ping()
    return true
  } finally {
    connection.release()
  }
}

export default pool
