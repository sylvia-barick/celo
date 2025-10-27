"use client"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { AlertCircle, ExternalLink } from "lucide-react"
import Link from "next/link"

interface ContractStatusBannerProps {
  isContractDeployed: boolean
  isSupabaseMode: boolean
}

export function ContractStatusBanner({ isContractDeployed, isSupabaseMode }: ContractStatusBannerProps) {
  if (isContractDeployed) return null


}
