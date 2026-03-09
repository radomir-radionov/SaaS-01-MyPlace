"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { Calendar, LayoutDashboard, Menu } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/shared/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

export function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // Mock logged in state
  const isLoggedIn = pathname.includes("/dashboard");

  return (
    <nav className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/">
          <div className="flex items-center gap-2 cursor-pointer group">
            <div className="size-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white group-hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200">
              <Calendar className="size-5" />
            </div>
            <span className="font-heading font-bold text-xl tracking-tight text-slate-900">
              BookEasy
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <div className="flex items-center gap-8">
          <Link href="/features">
            <span className="text-sm font-medium text-slate-500 hover:text-indigo-600 cursor-pointer transition-colors">
              Features
            </span>
          </Link>
          <Link href="/pricing">
            <span className="text-sm font-medium text-slate-500 hover:text-indigo-600 cursor-pointer transition-colors">
              Pricing
            </span>
          </Link>
          <Link href="/business/luxe-salon">
            <span className="text-sm font-medium text-slate-500 hover:text-indigo-600 cursor-pointer transition-colors">
              Demo Page
            </span>
          </Link>

          <div className="flex items-center gap-3 ml-4">
            {isLoggedIn ? (
              <Link href="/dashboard">
                <Button className="bg-indigo-600 hover:bg-indigo-700 text-white border-none shadow-sm shadow-indigo-200">
                  <LayoutDashboard className="mr-2 size-4" />
                  Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button
                      variant="ghost"
                      className="hover:text-indigo-600 hover:bg-indigo-50"
                    >
                      Log in
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Welcome Back</DialogTitle>
                      <DialogDescription>
                        Enter your email to sign in to your account.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" placeholder="name@example.com" />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="password">Password</Label>
                        <Input id="password" type="password" />
                      </div>
                    </div>
                    <Link href="/dashboard">
                      <Button className="w-full bg-indigo-600 hover:bg-indigo-700">
                        Sign In
                      </Button>
                    </Link>
                  </DialogContent>
                </Dialog>

                <Link href="/register">
                  <Button className="bg-slate-900 hover:bg-slate-800 text-white border-none shadow-sm">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Nav (disabled for now to always show full nav) */}
        <div className="hidden">
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[300px] sm:w-[400px]"
              aria-label="Main navigation menu"
            >
              <div className="flex flex-col gap-6 mt-8">
                <Link href="/">
                  <span
                    onClick={() => setIsOpen(false)}
                    className="text-lg font-medium cursor-pointer hover:text-primary"
                  >
                    Home
                  </span>
                </Link>
                <Link href="/features">
                  <span
                    onClick={() => setIsOpen(false)}
                    className="text-lg font-medium cursor-pointer hover:text-primary"
                  >
                    Features
                  </span>
                </Link>
                <Link href="/pricing">
                  <span
                    onClick={() => setIsOpen(false)}
                    className="text-lg font-medium cursor-pointer hover:text-primary"
                  >
                    Pricing
                  </span>
                </Link>
                <Link href="/business/luxe-salon">
                  <span
                    onClick={() => setIsOpen(false)}
                    className="text-lg font-medium cursor-pointer hover:text-primary"
                  >
                    Demo Page
                  </span>
                </Link>
                <div className="h-px bg-border my-2" />
                <Link href="/login">
                  <Button
                    onClick={() => setIsOpen(false)}
                    variant="ghost"
                    className="w-full justify-start"
                  >
                    Log in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button
                    onClick={() => setIsOpen(false)}
                    className="w-full bg-primary text-white hover:bg-primary/90"
                  >
                    Get Started
                  </Button>
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
}
