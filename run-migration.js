const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

// Read environment variables
require('dotenv').config({ path: '.env.local' })

const supabaseUrl = "https://jiikgzoldiipvuhxcaks.supabase.co"
const supabaseServiceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppaWtnem9sZGlpcHZ1aHhjYWtzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTQ0OTEyNSwiZXhwIjoyMDc3MDI1MTI1fQ.faILZcAzYbvlkMUQGqLz1Lxt_TlWIhiAEIu-BuSv7Dc"

async function runMigration() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey)
  
  try {
    // Read the SQL file
    const sqlContent = fs.readFileSync(path.join(__dirname, 'scripts', '001_create_savings_goals_table.sql'), 'utf8')
    
    console.log('Running database migration...')
    
    // Execute the SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql: sqlContent })
    
    if (error) {
      console.error('Migration failed:', error)
      // Try alternative approach - execute each statement separately
      const statements = sqlContent.split(';').filter(stmt => stmt.trim())
      
      for (const statement of statements) {
        if (statement.trim()) {
          console.log('Executing:', statement.trim().substring(0, 50) + '...')
          const { error: stmtError } = await supabase.rpc('exec_sql', { sql: statement.trim() })
          if (stmtError) {
            console.error('Statement failed:', stmtError)
          }
        }
      }
    } else {
      console.log('Migration completed successfully!')
    }
    
    // Test the table
    const { data: testData, error: testError } = await supabase
      .from('savings_goals')
      .select('*')
      .limit(1)
    
    if (testError) {
      console.error('Table test failed:', testError)
    } else {
      console.log('Table is working correctly!')
    }
    
  } catch (err) {
    console.error('Error:', err)
  }
}

runMigration()