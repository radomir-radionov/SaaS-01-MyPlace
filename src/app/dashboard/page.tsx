"use client";

import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Plus, Users, DollarSign, Clock, Settings, Upload } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/shared/ui/dialog";
import { Textarea } from "@/shared/ui/textarea";
import { useBusinessBySlug, useServicesByBusinessId } from "@/lib/api";
import Link from "next/link";

export default function DashboardPage() {
  const { data: business, isLoading: businessLoading } = useBusinessBySlug("luxe-salon");
  const { data: services = [] } = useServicesByBusinessId(business?.id);

  if (businessLoading || !business) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <p className="text-muted-foreground">
          {businessLoading ? "Loading..." : "Business not found. Create one or use the demo."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {business.name}. Here&apos;s what&apos;s happening.
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Settings className="mr-2 size-4" />
                  Edit Profile
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Edit Business Profile</DialogTitle>
                  <DialogDescription>
                    Update your business details and public appearance.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Business Name</Label>
                    <Input id="name" defaultValue={business.name} />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="desc">Description</Label>
                    <Textarea id="desc" defaultValue={business.description} />
                  </div>
                  <div className="grid gap-2">
                    <Label>Logo</Label>
                    <div className="flex items-center gap-4">
                      <div className="size-16 rounded-lg border bg-muted overflow-hidden">
                        {business.logo ? (
                          <img src={business.logo} alt="Logo" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                            No logo
                          </div>
                        )}
                      </div>
                      <Button variant="secondary" size="sm">
                        <Upload className="mr-2 size-4" />
                        Upload New
                      </Button>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit">Save changes</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Link href={`/business/${business.slug}`}>
              <Button className="shrink-0">
                <Plus className="mr-2 size-4" />
                View Page
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">$1,234.00</div>
              <p className="text-xs text-muted-foreground">+20.1% from last month</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Clients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">573</div>
              <p className="text-xs text-muted-foreground">+19 new this week</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Your Services</CardTitle>
                <CardDescription>Manage what you offer.</CardDescription>
              </div>
              <Button variant="outline" size="sm">
                Manage All
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {services.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No services yet.</p>
                ) : (
                  services.map((service) => (
                    <div
                      key={service.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div>
                        <div className="font-medium">{service.name}</div>
                        <div className="text-sm text-muted-foreground flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" /> {service.duration}m
                          </span>
                          <span className="font-semibold text-foreground">${service.price}</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
            <CardHeader>
              <CardTitle>Share Your Page</CardTitle>
              <CardDescription>Share your page to get more visitors.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  value={`/business/${business.slug}`}
                  readOnly
                  className="bg-background"
                />
                <Button variant="secondary">Copy</Button>
              </div>
              <div className="mt-4 pt-4 border-t border-primary/10">
                <p className="text-sm text-muted-foreground mb-3">Or embed on your site:</p>
                <code className="block bg-background p-2 rounded text-xs font-mono text-muted-foreground">
                  &lt;script src=&quot;bookeasy.com/widget.js&quot;&gt;&lt;/script&gt;
                </code>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
  );
}
