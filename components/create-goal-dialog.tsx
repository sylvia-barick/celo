"use client"

import React, { useState, useEffect } from "react"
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
import { useAccount, useSendTransaction, useWaitForTransactionReceipt } from "wagmi"
import { parseUnits, formatUnits } from "viem"
import { toast } from "sonner"

interface CreateGoalDialogProps {
  children: React.ReactNode
}

export function CreateGoalDialog({ children }: CreateGoalDialogProps) {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    targetAmount: "",
    deadline: "",
  })
  const [pendingGoalData, setPendingGoalData] = useState<{
    name: string
    targetAmount: bigint
    deadline: bigint
  } | null>(null)

  const { createGoal } = useCeloSaveContract()
  const { address, chain } = useAccount()
  
  // Blockchain transaction for goal creation fee
  const { sendTransaction, data: hash, isPending, error: sendError } = useSendTransaction()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })
  
  // Your savings wallet address where the creation fee will be sent
  const SAVINGS_WALLET_ADDRESS = "0x9653E506206A806381C0492a6C90878F2e605b42"
  const CREATION_FEE = parseUnits("0.002", 18) // 0.002 CELO fee

  // Handle transaction states
  useEffect(() => {
    if (sendError) {
      console.error("Transaction error:", sendError)
      toast.error("Transaction failed: " + sendError.message)
      setIsLoading(false)
      setPendingGoalData(null)
    }
  }, [sendError])

  useEffect(() => {
    if (isPending) {
      toast.info("⏳ Transaction pending... Please check MetaMask")
    }
  }, [isPending])

  useEffect(() => {
    if (isConfirming && hash) {
      toast.info("⏳ Transaction submitted! Waiting for confirmation...")
    }
  }, [isConfirming, hash])

  useEffect(() => {
    if (isSuccess && hash && pendingGoalData) {
      const createGoalAfterTransaction = async () => {
        try {
          toast.success("🎉 Transaction confirmed! Creating your goal...")
          
          // Now create the goal in the database
          await createGoal(pendingGoalData.name, pendingGoalData.targetAmount, pendingGoalData.deadline)
          
          // Reset form and close dialog
          setFormData({ name: "", targetAmount: "", deadline: "" })
          setPendingGoalData(null)
          setIsLoading(false)
          setOpen(false)
          
          toast.success("✅ Goal created successfully! Start saving now!")
        } catch (error) {
          console.error("Error creating goal after transaction:", error)
          toast.error("Transaction confirmed but failed to create goal. Please try again.")
          setIsLoading(false)
          setPendingGoalData(null)
        }
      }

      createGoalAfterTransaction()
    }
  }, [isSuccess, hash, pendingGoalData, createGoal])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!address) {
      toast.error("Please connect your wallet")
      return
    }

    if (chain?.id !== 44787) {
      toast.error("Please switch to Celo Alfajores Testnet")
      return
    }

    setIsLoading(true)

    try {
      const deadlineDate = new Date(formData.deadline)
      const deadlineTimestamp = BigInt(Math.floor(deadlineDate.getTime() / 1000))
      const targetAmount = parseCUSD(formData.targetAmount)

      // Store goal data for after transaction confirmation
      setPendingGoalData({
        name: formData.name,
        targetAmount,
        deadline: deadlineTimestamp
      })

      // Send 0.002 CELO transaction fee to create the goal
      toast.info("💰 Sending goal creation fee (0.002 CELO)...")
      
      sendTransaction({
        to: SAVINGS_WALLET_ADDRESS as `0x${string}`,
        value: CREATION_FEE,
      })

      toast.info("⏳ Please confirm the transaction in MetaMask...")
      
    } catch (error) {
      console.error("Error initiating goal creation:", error)
      toast.error("Failed to initiate goal creation. Please try again.")
      setIsLoading(false)
      setPendingGoalData(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-xl max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white border-2 border-black">
        <DialogHeader className="space-y-4 text-center pb-6">
          <div className="mx-auto w-16 h-16 bg-black rounded-full flex items-center justify-center text-2xl">
            🎯
          </div>
          <DialogTitle className="text-3xl font-bold text-black">
            Create Your Savings Goal
          </DialogTitle>
          <DialogDescription className="text-lg text-gray-700 max-w-md mx-auto">
            Set a clear target and deadline to turn your financial dreams into achievable milestones
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-8 pt-4">
          <div className="space-y-4">
            <div className="relative">
              <Label htmlFor="name" className="text-base font-semibold text-black flex items-center gap-3 mb-3">
                <span className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-lg text-white">📝</span>
                What's your goal?
              </Label>
              <Input
                id="name"
                placeholder="Emergency Fund, Dream Vacation, New Car..."
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="h-14 text-lg border-2 border-gray-300 focus:border-black rounded-xl bg-white"
                required
              />
              <p className="text-sm text-gray-600 mt-2 ml-11">Give your goal a name that motivates you</p>
            </div>

            <div className="relative">
              <Label htmlFor="amount" className="text-base font-semibold text-black flex items-center gap-3 mb-3">
                <span className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-lg text-white">💰</span>
                How much do you want to save?
              </Label>
              <div className="relative">
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="10.00"
                  value={formData.targetAmount}
                  onChange={(e) => setFormData({ ...formData, targetAmount: e.target.value })}
                  className="h-14 text-lg border-2 border-gray-300 focus:border-black rounded-xl bg-white pl-16"
                  required
                />
                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-lg font-semibold text-black">
                  CELO
                </span>
              </div>
              <p className="text-sm text-gray-600 mt-2 ml-11">Enter your target amount in CELO tokens</p>
            </div>

            <div className="relative">
              <Label htmlFor="deadline" className="text-base font-semibold text-black flex items-center gap-3 mb-3">
                <span className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-lg text-white">📅</span>
                When do you want to achieve this?
              </Label>
              <Input
                id="deadline"
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="h-14 text-lg border-2 border-gray-300 focus:border-black rounded-xl bg-white"
                required
              />
              <p className="text-sm text-gray-600 mt-2 ml-11">Set a realistic deadline to stay motivated</p>
            </div>
          </div>

          {/* Fee Information */}
          <div className="bg-gray-50 rounded-xl border-2 border-gray-300 p-4 mb-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-lg text-white">💳</span>
              <h3 className="font-semibold text-black">Goal Creation Fee</h3>
            </div>
            <div className="space-y-2 ml-11">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Creation Fee:</span>
                <span className="font-bold text-black text-lg">0.002 CELO</span>
              </div>
              <p className="text-sm text-gray-600">
                A small fee helps maintain the platform and ensures serious commitment to your goals.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-300">
            <Button
              type="submit"
              className="w-full h-16 text-xl font-bold bg-black hover:bg-gray-800 text-white shadow-2xl rounded-xl transform transition-all duration-200 hover:scale-105 disabled:hover:scale-100"
              disabled={isLoading || !address}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-6 w-6 mr-3 animate-spin" />
                  {isPending || isConfirming ? "Processing Transaction..." : "Creating Your Goal..."}
                </>
              ) : (
                <>
                  <span className="mr-3">🚀</span>
                  Create Goal (0.002 CELO fee)
                  <span className="ml-3">✨</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
