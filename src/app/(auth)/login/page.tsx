"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-cityflo-navy via-cityflo-navy-light to-cityflo-navy-dark">
      <Card className="w-full max-w-md border-0 shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-cityflo-navy">Cityflo</CardTitle>
          <CardDescription>
            Unified Driver Operations Platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            className="w-full bg-cityflo-gold text-cityflo-navy hover:bg-cityflo-gold-dark font-semibold"
            onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
          >
            Sign in with Google
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
