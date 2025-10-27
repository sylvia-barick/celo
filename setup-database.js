const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = "https://jiikgzoldiipvuhxcaks.supabase.co"
const supabaseServiceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppaWtnem9sZGlpcHZ1aHhjYWtzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTQ0OTEyNSwiZXhwIjoyMDc3MDI1MTI1fQ.faILZcAzYbvlkMUQGqLz1Lxt_TlWIhiAEIu-BuSv7Dc"

async function setupDatabase() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey)
  
  try {
    console.log('Testing Supabase connection...')
    
    // Test if we can connect and if the table exists
    const { data, error } = await supabase
      .from('savings_goals')
      .select('*')
      .limit(1)
    
    if (error) {
      if (error.code === 'PGRST116' || error.message.includes('does not exist')) {
        console.log('Table does not exist. You need to create it manually.')
        console.log('\nPlease go to your Supabase dashboard:')
        console.log('1. Open https://supabase.com/dashboard')
        console.log('2. Go to your project: jiikgzoldiipvuhxcaks')
        console.log('3. Click on "SQL Editor" in the left sidebar')
        console.log('4. Run this SQL command:')
        console.log('\n--- COPY AND PASTE THIS SQL ---')
        console.log(`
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
        `)
        console.log('--- END SQL ---\n')
        console.log('5. Click "Run" to execute the SQL')
        console.log('6. Refresh your CeloSave app')
      } else {
        console.error('Database connection error:', error)
      }
    } else {
      console.log('✅ Table exists and is working!')
      console.log('Current goals in database:', data.length)
    }
    
  } catch (err) {
    console.error('Error:', err)
  }
}

setupDatabase()