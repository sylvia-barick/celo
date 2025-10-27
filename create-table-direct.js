const https = require('https');

const supabaseUrl = "https://jiikgzoldiipvuhxcaks.supabase.co";
const serviceRoleKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppaWtnem9sZGlpcHZ1aHhjYWtzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTQ0OTEyNSwiZXhwIjoyMDc3MDI1MTI1fQ.faILZcAzYbvlkMUQGqLz1Lxt_TlWIhiAEIu-BuSv7Dc";

// SQL to create the table
const createTableSQL = `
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
`;

function makeRequest(sql) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ query: sql });
    
    const options = {
      hostname: 'jiikgzoldiipvuhxcaks.supabase.co',
      port: 443,
      path: '/rest/v1/rpc/exec',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${serviceRoleKey}`,
        'apikey': serviceRoleKey,
        'Content-Length': data.length
      }
    };

    const req = https.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(responseData);
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${responseData}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(data);
    req.end();
  });
}

async function createTable() {
  try {
    console.log('Creating table via direct API call...');
    const result = await makeRequest(createTableSQL);
    console.log('Success:', result);
  } catch (error) {
    console.error('Failed:', error.message);
    
    console.log('\n=== MANUAL SETUP REQUIRED ===');
    console.log('Please create the table manually:');
    console.log('1. Go to https://supabase.com/dashboard');
    console.log('2. Select your project');
    console.log('3. Go to SQL Editor');
    console.log('4. Run this SQL:');
    console.log('\n' + createTableSQL);
    console.log('\n5. Then refresh your app');
  }
}

createTable();