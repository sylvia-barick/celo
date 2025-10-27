import { createBrowserClient } from "@supabase/ssr"

export function createClient() {
  // Temporary hardcoded values - will fix env loading next
  const supabaseUrl = "https://jiikgzoldiipvuhxcaks.supabase.co"
  const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppaWtnem9sZGlpcHZ1aHhjYWtzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE0NDkxMjUsImV4cCI6MjA3NzAyNTEyNX0.EigCR3zUeEaoZAIU6OCN0nHsZahBEvdVRY2EBqV3dR0"

  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}
