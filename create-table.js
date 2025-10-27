const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = "https://jiikgzoldiipvuhxcaks.supabase.co"
const supabaseServiceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppaWtnem9sZGlpcHZ1aHhjYWtzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTQ0OTEyNSwiZXhwIjoyMDc3MDI1MTI1fQ.faILZcAzYbvlkMUQGqLz1Lxt_TlWIhiAEIu-BuSv7Dc"

async function createTable() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey)
  
  try {
    console.log('Creating savings_goals table...')
    
    // First, let's check if the table exists
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_name', 'savings_goals')
    
    if (tablesError) {
      console.log('Could not check existing tables, proceeding with creation...')
    }
    
    // Create the table using a simple approach
    const { data, error } = await supabase.rpc('exec', {
      sql: `
        CREATE TABLE IF NOT EXISTS public.savings_goals (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_address TEXT NOT NULL,
          name TEXT NOT NULL,
          target_amount NUMERIC NOT NULL,
          current_amount NUMERIC DEFAULT 0,
          deadline BIGINT NOT NULL,
          created_at BIGINT NOT NULL,
          completed BOOLEAN DEFAULT false,
          created_at_timestamp TIMESTAMPTZ DEFAULT now()
        );
        
        ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
        
        DROP POLICY IF EXISTS "Enable read access for all users" ON public.savings_goals;
        DROP POLICY IF EXISTS "Enable insert access for all users" ON public.savings_goals;
        DROP POLICY IF EXISTS "Enable update access for all users" ON public.savings_goals;
        DROP POLICY IF EXISTS "Enable delete access for all users" ON public.savings_goals;
        
        CREATE POLICY "Enable read access for all users" ON public.savings_goals FOR SELECT USING (true);
        CREATE POLICY "Enable insert access for all users" ON public.savings_goals FOR INSERT WITH CHECK (true);
        CREATE POLICY "Enable update access for all users" ON public.savings_goals FOR UPDATE USING (true);
        CREATE POLICY "Enable delete access for all users" ON public.savings_goals FOR DELETE USING (true);
      `
    })
    
    if (error) {
      console.error('Failed to create table:', error)
    } else {
      console.log('Table created successfully!')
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
      console.log('Current goals:', testData)
    }
    
  } catch (err) {
    console.error('Error:', err)
  }
}

createTable()