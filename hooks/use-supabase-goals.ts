"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import type { SavingsGoalRow } from "@/lib/supabase/types"
import type { SavingsGoal } from "@/lib/celo/types"
import { parseUnits, formatUnits } from "viem"
import { toast } from "sonner"
import { useAccount, useSendTransaction, useWaitForTransactionReceipt } from "wagmi"

export function useSupabaseGoals(userAddress: string | undefined) {
  const [goals, setGoals] = useState<SavingsGoal[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [pendingTransaction, setPendingTransaction] = useState<{
    goalId: bigint
    amount: bigint
    goalName: string
  } | null>(null)
  const supabase = createClient()
  
  // Blockchain functionality for CELO transfers
  const { chain } = useAccount()
  const { sendTransaction, data: hash, isPending, error: sendError } = useSendTransaction()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })
  
  // Your savings wallet address where all funds will be stored
  const SAVINGS_WALLET_ADDRESS = "0x9653E506206A806381C0492a6C90878F2e605b42"

  const uuidToBigInt = (uuid: string): bigint => {
    try {
      // Remove hyphens and take first 16 hex characters
      const hex = uuid.replace(/-/g, "").slice(0, 16)
      return BigInt("0x" + hex)
    } catch (error) {
      console.error("Error converting UUID to BigInt:", uuid, error)
      return BigInt(0)
    }
  }

  // Convert database row to SavingsGoal type
  const rowToGoal = (row: SavingsGoalRow): SavingsGoal => {
    try {
      return {
        id: uuidToBigInt(row.id),
        name: row.name,
        targetAmount: parseUnits(String(row.target_amount), 18),
        currentAmount: parseUnits(String(row.current_amount), 18),
        deadline: BigInt(row.deadline),
        owner: row.user_address as `0x${string}`,
        completed: row.completed,
        createdAt: BigInt(row.created_at),
        isActive: !row.completed, // Active if not completed
        streak: BigInt(0), // Not tracked in Supabase yet
      }
    } catch (error) {
      console.error("Error converting row to goal:", row, error)
      throw error
    }
  }

  // Convert SavingsGoal to database row
  const goalToRow = (
    goal: Partial<SavingsGoal> & { name: string; targetAmount: bigint; deadline: bigint },
    address: string,
  ) => {
    try {
      return {
        user_address: address,
        name: goal.name,
        target_amount: formatUnits(goal.targetAmount, 18),
        current_amount: goal.currentAmount ? formatUnits(goal.currentAmount, 18) : "0",
        deadline: goal.deadline.toString(),
        created_at: (goal.createdAt || BigInt(Math.floor(Date.now() / 1000))).toString(),
        completed: goal.completed || false,
      }
    } catch (error) {
      console.error("Error converting goal to row:", goal, error)
      throw error
    }
  }

  // Fetch goals from Supabase
  const fetchGoals = async () => {
    if (!userAddress) {
      setGoals([])
      setIsLoading(false)
      return
    }

    try {
      const { data, error } = await supabase
        .from("savings_goals")
        .select("*")
        .eq("user_address", userAddress)
        .order("created_at_timestamp", { ascending: false })

      if (error) throw error

      const mappedGoals = (data || []).map(rowToGoal)
      setGoals(mappedGoals)
    } catch (error) {
      console.error("Error fetching goals:", error)
      toast.error("Failed to load goals")
    } finally {
      setIsLoading(false)
    }
  }

  const createGoal = async (name: string, targetAmount: bigint, deadline: bigint) => {
    if (!userAddress) {
      toast.error("Please connect your wallet")
      return
    }

    try {
      const newGoalData = goalToRow(
        {
          name,
          targetAmount,
          deadline,
          currentAmount: BigInt(0),
          completed: false,
          createdAt: BigInt(Math.floor(Date.now() / 1000)),
        },
        userAddress,
      )

      const { data, error } = await supabase.from("savings_goals").insert(newGoalData).select().single()

      if (error) throw error

      await fetchGoals()

      toast.success("Goal created successfully!")
      return rowToGoal(data)
    } catch (error) {
      console.error("Error creating goal:", error)
      toast.error("Failed to create goal")
      throw error
    }
  }

  // Save to a goal with real CELO transfer
  const saveToGoal = async (goalId: bigint, amount: bigint) => {
    if (!userAddress) {
      toast.error("Please connect your wallet")
      return
    }

    console.log("Current chain:", chain)
    console.log("Chain ID:", chain?.id)
    console.log("Expected chain ID:", 44787)
    
    // Temporarily disable network check to test transaction
    // if (chain?.id !== 44787) {
    //   toast.error(`Please switch to Celo Alfajores Testnet. Current chain: ${chain?.name} (ID: ${chain?.id})`)
    //   return
    // }

    try {
      // First, get the goal from database
      const { data: allGoals, error: fetchError } = await supabase
        .from("savings_goals")
        .select("*")
        .eq("user_address", userAddress)

      if (fetchError) throw fetchError

      const dbGoal = allGoals?.find((g) => uuidToBigInt(g.id) === goalId)
      if (!dbGoal) {
        console.error("Goal not found. Looking for ID:", goalId.toString())
        console.error(
          "Available goals:",
          allGoals?.map((g) => ({ id: g.id, convertedId: uuidToBigInt(g.id).toString() })),
        )
        throw new Error("Goal not found in database")
      }

      const currentGoal = rowToGoal(dbGoal)
      
      // Store pending transaction details
      setPendingTransaction({
        goalId,
        amount,
        goalName: currentGoal.name
      })
      
      // Show transaction info
      toast.info(`💰 Preparing to transfer ${formatUnits(amount, 18)} CELO...`)
      console.log("Transfer details:", {
        from: userAddress,
        to: SAVINGS_WALLET_ADDRESS,
        amount: amount.toString(),
        network: chain?.name,
        chainId: chain?.id
      })
      
      // Transfer native CELO tokens
      sendTransaction({
        to: SAVINGS_WALLET_ADDRESS as `0x${string}`,
        value: amount, // This sends native CELO
      })

      // Don't update database yet - wait for transaction confirmation
      toast.info("⏳ Please confirm the CELO transfer in MetaMask...")
      
    } catch (error) {
      console.error("Error initiating transfer:", error)
      toast.error("Failed to initiate transfer. Please check your wallet and try again.")
      throw error
    }
  }

  // Withdraw from a goal
  const withdrawFromGoal = async (goalId: bigint, amount: bigint) => {
    if (!userAddress) {
      toast.error("Please connect your wallet")
      return
    }

    try {
      const { data: allGoals, error: fetchError } = await supabase
        .from("savings_goals")
        .select("*")
        .eq("user_address", userAddress)

      if (fetchError) throw fetchError

      const dbGoal = allGoals?.find((g) => uuidToBigInt(g.id) === goalId)
      if (!dbGoal) throw new Error("Goal not found in database")

      const currentGoal = rowToGoal(dbGoal)

      if (amount > currentGoal.currentAmount) {
        toast.error("Cannot withdraw more than current amount")
        return
      }

      const newAmount = currentGoal.currentAmount - amount

      // Unmark as completed if amount drops below target
      const completed = newAmount >= currentGoal.targetAmount

      const { error } = await supabase
        .from("savings_goals")
        .update({
          current_amount: formatUnits(newAmount, 18),
          completed,
        })
        .eq("id", dbGoal.id)

      if (error) throw error

      await fetchGoals()

      toast.success(`Withdrew ${formatUnits(amount, 18)} cUSD from ${currentGoal.name}!`)
    } catch (error) {
      console.error("Error withdrawing from goal:", error)
      toast.error("Failed to withdraw from goal")
      throw error
    }
  }

  // Delete a goal
  const deleteGoal = async (goalId: bigint) => {
    if (!userAddress) {
      toast.error("Please connect your wallet")
      return
    }

    try {
      const { data: allGoals, error: fetchError } = await supabase
        .from("savings_goals")
        .select("*")
        .eq("user_address", userAddress)

      if (fetchError) throw fetchError

      const dbGoal = allGoals?.find((g) => uuidToBigInt(g.id) === goalId)
      if (!dbGoal) throw new Error("Goal not found in database")

      const { error } = await supabase.from("savings_goals").delete().eq("id", dbGoal.id)

      if (error) throw error

      await fetchGoals()

      toast.success("Goal deleted successfully!")
    } catch (error) {
      console.error("Error deleting goal:", error)
      toast.error("Failed to delete goal")
      throw error
    }
  }

  // Handle transaction states
  useEffect(() => {
    if (sendError) {
      console.error("Transaction error:", sendError)
      toast.error("Transaction failed: " + sendError.message)
      // Clear pending transaction on error
      setPendingTransaction(null)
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
    if (isSuccess && hash && pendingTransaction) {
      const updateGoalProgress = async () => {
        try {
          // Get the current goal data
          const { data: allGoals, error: fetchError } = await supabase
            .from("savings_goals")
            .select("*")
            .eq("user_address", userAddress)

          if (fetchError) throw fetchError

          const dbGoal = allGoals?.find((g) => uuidToBigInt(g.id) === pendingTransaction.goalId)
          if (!dbGoal) {
            console.error("Goal not found for update")
            return
          }

          const currentGoal = rowToGoal(dbGoal)
          const newAmount = currentGoal.currentAmount + pendingTransaction.amount
          const completed = newAmount >= currentGoal.targetAmount

          // Update the database
          const { error } = await supabase
            .from("savings_goals")
            .update({
              current_amount: formatUnits(newAmount, 18),
              completed,
            })
            .eq("id", dbGoal.id)

          if (error) throw error

          // Refresh goals to show updated progress
          await fetchGoals()

          // Show success message
          if (completed) {
            toast.success(`🎉 Goal "${pendingTransaction.goalName}" completed! You reached your target!`)
          } else {
            toast.success(`✅ Saved ${formatUnits(pendingTransaction.amount, 18)} CELO to ${pendingTransaction.goalName}! Progress updated.`)
          }

          // Clear pending transaction
          setPendingTransaction(null)
        } catch (error) {
          console.error("Error updating goal progress:", error)
          toast.error("Transaction confirmed but failed to update progress. Please refresh the page.")
        }
      }

      updateGoalProgress()
    }
  }, [isSuccess, hash, pendingTransaction, userAddress, supabase])

  useEffect(() => {
    fetchGoals()
  }, [userAddress])

  return {
    goals,
    isLoading,
    createGoal,
    saveToGoal,
    withdrawFromGoal,
    deleteGoal,
    refetch: fetchGoals,
  }
}
