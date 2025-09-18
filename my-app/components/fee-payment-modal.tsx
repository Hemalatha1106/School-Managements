"use client"

import React, { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { QrCode, CreditCard, CheckCircle, AlertCircle, Copy, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { api, apiClient } from "@/lib/api"

interface FeePaymentModalProps {
  isOpen: boolean
  onClose: () => void
  fee: {
    id: number
    student: {
      user: { id: number; first_name: string; last_name: string }
      school_class: string
    }
    amount: string
    due_date: string
    status: "paid" | "unpaid" | "partial"
  } | null
  onPaymentSuccess?: () => void
}

interface SchoolSettings {
  google_upi_id?: string
  razorpay_id?: string
  name: string
}

export function FeePaymentModal({ isOpen, onClose, fee, onPaymentSuccess }: FeePaymentModalProps) {
  const { toast } = useToast()
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'manual'>('upi')
  const [transactionId, setTransactionId] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('')

  // Fetch school settings when modal opens
  useEffect(() => {
    if (isOpen) {
      const fetchSchoolSettings = async () => {
        try {
          const response = await apiClient.get('/school/')
          if (response.success && Array.isArray(response.data) && response.data.length > 0) {
            setSchoolSettings(response.data[0] as SchoolSettings)
          }
        } catch (error) {
          console.error('Error fetching school settings:', error)
        }
      }
      fetchSchoolSettings()
    }
  }, [isOpen])

  // Generate QR code when fee and school settings are available
  useEffect(() => {
    if (fee && schoolSettings?.google_upi_id) {
      generateUPIQR()
    }
  }, [fee, schoolSettings])

  const generateUPIQR = () => {
    if (!fee || !schoolSettings?.google_upi_id) return

    const amount = parseFloat(fee.amount)
    const upiId = schoolSettings.google_upi_id
    const schoolName = schoolSettings.name || 'School'

    // Generate UPI payment string
    const upiString = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(schoolName)}&am=${amount}&cu=INR&tn=Fee Payment`

    // For demo purposes, we'll use a placeholder QR code service
    // In production, you'd use a proper QR code generation service
    const qrCodeSize = 200
    const qrCodeData = encodeURIComponent(upiString)
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${qrCodeSize}x${qrCodeSize}&data=${qrCodeData}`

    setQrCodeUrl(qrCodeUrl)
  }

  const copyUPIId = () => {
    if (schoolSettings?.google_upi_id) {
      navigator.clipboard.writeText(schoolSettings.google_upi_id)
      toast({
        title: "Copied!",
        description: "UPI ID copied to clipboard",
      })
    }
  }

  const handlePaymentConfirmation = async () => {
    if (!fee) return

    if (paymentMethod === 'manual' && !transactionId.trim()) {
      toast({
        variant: "destructive",
        title: "Transaction ID Required",
        description: "Please enter the transaction ID for manual payment confirmation.",
      })
      return
    }

    setIsProcessing(true)

    try {
      // In a real implementation, you would verify the payment with the payment gateway
      // For now, we'll simulate payment verification

      // Update fee status to paid
      const updateResponse = await apiClient.patch(`/fees/${fee.id}/`, {
        status: 'paid'
      })

      if (updateResponse.success) {
        toast({
          title: "Payment Successful!",
          description: `Payment of ₹${fee.amount} has been confirmed.`,
        })

        onPaymentSuccess?.()
        onClose()
      } else {
        throw new Error("Failed to update payment status")
      }
    } catch (error: any) {
      console.error('Payment confirmation error:', error)
      toast({
        variant: "destructive",
        title: "Payment Failed",
        description: error.message || "Failed to confirm payment. Please try again.",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  if (!fee) return null

  const amount = parseFloat(fee.amount)

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Fee Payment
          </DialogTitle>
          <DialogDescription>
            Complete your fee payment securely
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Fee Details */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>
                      {fee.student.user.first_name?.[0]}{fee.student.user.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{fee.student.user.first_name} {fee.student.user.last_name}</p>
                    <p className="text-sm text-muted-foreground">Class {fee.student.school_class}</p>
                  </div>
                </div>
                <Badge variant={fee.status === 'paid' ? 'secondary' : 'outline'}>
                  {fee.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Amount Due:</span>
                  <span className="font-semibold text-lg">₹{amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Due Date:</span>
                  <span className="text-sm">{new Date(fee.due_date).toLocaleDateString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Method Selection */}
          <div className="space-y-4">
            <Label className="text-base font-medium">Payment Method</Label>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant={paymentMethod === 'upi' ? 'default' : 'outline'}
                onClick={() => setPaymentMethod('upi')}
                className="h-16 flex flex-col gap-1"
              >
                <QrCode className="h-5 w-5" />
                <span className="text-xs">UPI QR Code</span>
              </Button>
              <Button
                variant={paymentMethod === 'manual' ? 'default' : 'outline'}
                onClick={() => setPaymentMethod('manual')}
                className="h-16 flex flex-col gap-1"
              >
                <CreditCard className="h-5 w-5" />
                <span className="text-xs">Manual Entry</span>
              </Button>
            </div>
          </div>

          {/* UPI Payment Section */}
          {paymentMethod === 'upi' && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Scan QR Code to Pay</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {qrCodeUrl ? (
                  <div className="flex justify-center">
                    <img
                      src={qrCodeUrl}
                      alt="UPI Payment QR Code"
                      className="border rounded-lg"
                    />
                  </div>
                ) : (
                  <div className="flex justify-center items-center h-48 border-2 border-dashed border-gray-300 rounded-lg">
                    <div className="text-center">
                      <QrCode className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Generating QR Code...</p>
                    </div>
                  </div>
                )}

                {schoolSettings?.google_upi_id && (
                  <div className="space-y-2">
                    <Label className="text-sm">Or pay manually using UPI ID:</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        value={schoolSettings.google_upi_id}
                        readOnly
                        className="font-mono text-sm"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={copyUPIId}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-blue-800">Payment Instructions:</p>
                      <ul className="text-blue-700 mt-1 space-y-1">
                        <li>• Scan the QR code with any UPI app</li>
                        <li>• Verify the amount before paying</li>
                        <li>• Keep the transaction ID for reference</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Manual Payment Section */}
          {paymentMethod === 'manual' && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Manual Payment Confirmation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="transaction-id">Transaction ID *</Label>
                  <Input
                    id="transaction-id"
                    placeholder="Enter UPI transaction ID"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment-notes">Payment Notes (Optional)</Label>
                  <Textarea
                    id="payment-notes"
                    placeholder="Any additional payment details..."
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-yellow-800">Important:</p>
                      <p className="text-yellow-700 mt-1">
                        After making the payment, enter the transaction ID from your UPI app to confirm the payment.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handlePaymentConfirmation}
            disabled={isProcessing}
            className="bg-green-600 hover:bg-green-700"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Confirm Payment
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}