"use client";

import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import type { Business, Service } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCreateBooking } from "@/lib/api";
import { toast } from "sonner";

type BookingModalProps = {
  isOpen: boolean;
  onClose: () => void;
  service: Service;
  business: Business;
};

const TIME_SLOTS = [
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "01:00 PM",
  "02:30 PM",
  "04:00 PM",
];

export function BookingModal({ isOpen, onClose, service, business }: BookingModalProps) {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [step, setStep] = useState(1);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const createBooking = useCreateBooking();

  const handleNext = async () => {
    if (step === 1 && (!date || !selectedTime)) return;
    if (step === 2) {
      const customerName = nameRef.current?.value?.trim() ?? "";
      const customerEmail = emailRef.current?.value?.trim() ?? "";
      const customerPhone = phoneRef.current?.value?.trim() ?? "";
      if (!customerName || !customerEmail || !customerPhone) {
        toast.error("Please fill in name, email, and phone.");
        return;
      }
      setIsSubmitting(true);
      try {
        await createBooking.mutateAsync({
          businessId: business.id,
          serviceId: service.id,
          customerName,
          customerEmail,
          customerPhone,
          date: date ? format(date, "yyyy-MM-dd") : "",
          time: selectedTime ?? "",
          status: "pending",
        });
        setStep(3);
        toast.success("Booking confirmed!");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Failed to create booking");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      setStep(step + 1);
    }
  };

  const handleClose = () => {
    setStep(1);
    setSelectedTime(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden gap-0">
        <div className="bg-primary/5 p-6 border-b">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-primary">
              Book Appointment
            </DialogTitle>
            <DialogDescription>
              {service.name} at {business.name}
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Clock className="size-4" />
              {service.duration} mins
            </div>
            <div className="font-semibold text-foreground">${service.price}</div>
          </div>
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label>Select Date</Label>
                    <div className="border rounded-md p-2 flex justify-center">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        disabled={(d) => d < new Date()}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Select Time</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {TIME_SLOTS.map((time) => (
                        <Button
                          key={time}
                          variant={selectedTime === time ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedTime(time)}
                          className="w-full"
                        >
                          {time}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="booking-name">Full Name</Label>
                    <Input
                      id="booking-name"
                      ref={nameRef}
                      placeholder="John Doe"
                      defaultValue=""
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="booking-email">Email</Label>
                    <Input
                      id="booking-email"
                      ref={emailRef}
                      type="email"
                      placeholder="john@example.com"
                      defaultValue=""
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="booking-phone">Phone Number</Label>
                    <Input
                      id="booking-phone"
                      ref={phoneRef}
                      type="tel"
                      placeholder="(555) 000-0000"
                      defaultValue=""
                    />
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg space-y-2 text-sm mt-4">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Service</span>
                      <span className="font-medium">{service.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Date</span>
                      <span className="font-medium">
                        {date ? format(date, "MMM dd, yyyy") : ""}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Time</span>
                      <span className="font-medium">{selectedTime}</span>
                    </div>
                    <div className="border-t pt-2 mt-2 flex justify-between">
                      <span className="font-bold">Total</span>
                      <span className="font-bold text-primary">${service.price}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-8 text-center space-y-4"
              >
                <div className="size-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
                  <CheckCircle2 className="size-8" />
                </div>
                <h3 className="text-2xl font-bold font-heading">Booking Confirmed!</h3>
                <p className="text-muted-foreground max-w-xs">
                  Your appointment for {service.name} has been scheduled for{" "}
                  {date ? format(date, "MMM dd") : ""} at {selectedTime}.
                </p>
                <p className="text-sm text-muted-foreground">
                  A confirmation email has been sent to you.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="p-6 pt-0 flex justify-end gap-2">
          {step < 3 && (
            <Button variant="ghost" onClick={handleClose}>
              Cancel
            </Button>
          )}
          {step === 1 && (
            <Button onClick={handleNext} disabled={!date || !selectedTime}>
              Next Details
            </Button>
          )}
          {step === 2 && (
            <Button onClick={handleNext} disabled={isSubmitting}>
              {isSubmitting ? "Booking..." : "Confirm Booking"}
            </Button>
          )}
          {step === 3 && (
            <Button onClick={handleClose} className="w-full">
              Done
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
