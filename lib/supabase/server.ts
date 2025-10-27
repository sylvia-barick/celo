import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export async function createClient() {
  const cookieStore = await cookies()

  // Temporary hardcoded values - will fix env loading next
  const supabaseUrl = "https://jiikgzoldiipvuhxcaks.supabase.co"
  const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppaWtnem9sZGlpcHZ1aHhjYWtzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE0NDkxMjUsImV4cCI6MjA3NzAyNTEyNX0.EigCR3zUeEaoZAIU6OCN0nHsZahBEvdVRY2EBqV3dR0"

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // The "setAll" method was called from a Server Component.
          // This can be ignored if you have middleware refreshing
          // user sessions.
        }
      },
    },
  })
}
