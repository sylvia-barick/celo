"use client"

import type React from "react"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useCeloSaveContract } from "@/hooks/use-celosave-contract"
import { parseCUSD } from "@/lib/celo/contract-utils"
import { Loader2 } from "lucide-react"
import { useAccount, useBalance } from "wagmi"
import { formatUnits } from "viem"

interface SaveToGoalDialogProps {
  goalId: bigint
  goalName: string
  children: React.ReactNode
}

export function SaveToGoalDialog({ goalId, goalName, children }: SaveToGoalDialogProps) {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [amount, setAmount] = useState("")

  const { saveToGoal } = useCeloSaveContract()
  const { address, chain } = useAccount()
  
  // Check user's native CELO balance
  const { data: balance } = useBalance({
    address: address as `0x${string}`,
    query: {
      enabled: !!address,
    },
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      console.log("Attempting to save:", {
        goalId: goalId.toString(),
        amount: amount,
        parsedAmount: parseCUSD(amount).toString()
      })
      
      await saveToGoal(goalId, parseCUSD(amount))

      setAmount("")
      setOpen(false)
    } catch (error) {
      console.error("Error saving to goal:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-xl max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white border-2 border-black">
        <DialogHeader className="space-y-4 text-center pb-6">
          <div className="mx-auto w-16 h-16 bg-black rounded-full flex items-center justify-center text-2xl">
            💰
          </div>
          <DialogTitle className="text-3xl font-bold text-black">
            Save to {goalName}
          </DialogTitle>
          <DialogDescription className="text-lg text-gray-700 max-w-md mx-auto">
            Add funds to your savings goal and watch your progress grow! Every CELO counts towards your dream.
          </DialogDescription>
        </DialogHeader>

        {/* Wallet Info Card */}
        <div className="bg-gray-50 rounded-xl border-2 border-gray-300 p-4 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-lg text-white">🔗</span>
            <h3 className="font-semibold text-black">Wallet Status</h3>
          </div>
          <div className="space-y-2 ml-11">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Network:</span>
              <span className="font-medium text-black">{chain?.name || "Not connected"}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Your Balance:</span>
              <span className="font-bold text-black text-lg">
                {balance ? formatUnits(balance.value, 18) : "0"} CELO
              </span>
            </div>
          </div>
          
          {/* Warning messages */}
          {chain?.id !== 44787 && (
            <div className="mt-4 p-3 bg-gray-200 border border-gray-400 rounded-lg flex items-center gap-2">
              <span className="text-black">⚠️</span>
              <span className="text-black text-sm">Please switch to Celo Alfajores Testnet</span>
            </div>
          )}
          {balance && balance.value === BigInt(0) && (
            <div className="mt-4 p-3 bg-gray-200 border border-gray-400 rounded-lg flex items-center gap-2">
              <span className="text-black">⚠️</span>
              <span className="text-black text-sm">You need CELO tokens to save. Get them from the Celo faucet.</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <Label htmlFor="save-amount" className="text-base font-semibold text-black flex items-center gap-3 mb-3">
              <span className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-lg text-white">💸</span>
              How much do you want to save?
            </Label>
            <div className="relative">
              <Input
                id="save-amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="1.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-16 text-xl border-2 border-gray-300 focus:border-black rounded-xl bg-white pl-20 pr-4"
                required
              />
              <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-lg font-bold text-black">
                CELO
              </span>
              <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                Max: {balance ? parseFloat(formatUnits(balance.value, 18)).toFixed(3) : "0"}
              </div>
            </div>
            <p className="text-sm text-gray-600 ml-11">Enter the amount you want to add to your savings goal</p>
            
            {/* Quick amount buttons */}
            <div className="ml-11 flex gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setAmount("0.1")}
                className="px-3 py-1 text-sm bg-gray-200 hover:bg-gray-300 text-black rounded-full transition-colors border border-gray-400"
              >
                0.1 CELO
              </button>
              <button
                type="button"
                onClick={() => setAmount("0.5")}
                className="px-3 py-1 text-sm bg-gray-200 hover:bg-gray-300 text-black rounded-full transition-colors border border-gray-400"
              >
                0.5 CELO
              </button>
              <button
                type="button"
                onClick={() => setAmount("1.0")}
                className="px-3 py-1 text-sm bg-gray-200 hover:bg-gray-300 text-black rounded-full transition-colors border border-gray-400"
              >
                1.0 CELO
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-300">
            <Button
              type="submit"
              className="w-full h-16 text-xl font-bold bg-black hover:bg-gray-800 text-white shadow-2xl rounded-xl transform transition-all duration-200 hover:scale-105 disabled:hover:scale-100"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-6 w-6 mr-3 animate-spin" />
                  Processing Transaction...
                </>
              ) : (
                <>
                  <span className="mr-3">🚀</span>
                  Save {amount || "0"} CELO Now
                  <span className="ml-3">💎</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
